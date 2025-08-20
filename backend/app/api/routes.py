"""
FastAPI routes for AccessMod React backend
"""

import asyncio
import uuid
from typing import Dict, Any
from datetime import datetime

from fastapi import APIRouter, HTTPException, WebSocket, WebSocketDisconnect, BackgroundTasks
from fastapi.responses import JSONResponse

from ..models.schemas import (
    AnalysisParameters,
    AnalysisRequest,
    AnalysisResponse,
    CountriesResponse,
    FacilitiesResponse,
    ProgressUpdate,
    AIReportRequest,
    AIReportResponse
)
from ..core.ifrc_api import IFRCDataAPI
from ..core.analyzer import EmbeddingAccessibilityAnalyzer
from ..services.ai_service import AIService

# Router instance
router = APIRouter()

# Global instances
ifrc_api = IFRCDataAPI()
analyzer = EmbeddingAccessibilityAnalyzer()
ai_service = AIService()

# In-memory storage for active analyses (in production, use Redis)
active_analyses: Dict[str, Dict[str, Any]] = {}
websocket_connections: Dict[str, WebSocket] = {}


@router.get("/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "healthy", "timestamp": datetime.now()}


@router.get("/countries", response_model=CountriesResponse)
async def get_countries():
    """Get all countries with IFRC facilities"""
    try:
        countries = await ifrc_api.get_countries_with_facilities()
        return CountriesResponse(
            countries=countries,
            count=len(countries)
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch countries: {str(e)}")


@router.get("/facilities/{country_iso3}", response_model=FacilitiesResponse)
async def get_facilities(country_iso3: str):
    """Get facilities for a specific country"""
    try:
        facilities = await ifrc_api.get_local_units_by_country(country_iso3, health_only=True)
        return FacilitiesResponse(
            facilities=facilities,
            count=len(facilities),
            country_iso3=country_iso3
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch facilities: {str(e)}")


@router.post("/analyze", response_model=AnalysisResponse)
async def start_analysis(request: AnalysisRequest, background_tasks: BackgroundTasks):
    """Start accessibility analysis"""
    analysis_id = str(uuid.uuid4())
    
    # Store analysis request
    active_analyses[analysis_id] = {
        "id": analysis_id,
        "status": "queued",
        "progress": 0,
        "message": "Analysis queued",
        "parameters": request.parameters.dict(),
        "use_demo_data": request.use_demo_data,
        "started_at": datetime.now(),
        "results": None,
        "error": None
    }
    
    if request.use_demo_data:
        # Handle demo data immediately
        demo_results = generate_demo_results(request.parameters)
        active_analyses[analysis_id].update({
            "status": "completed",
            "progress": 100,
            "message": "Demo analysis completed",
            "results": demo_results,
            "completed_at": datetime.now()
        })
        
        return AnalysisResponse(
            success=True,
            results=demo_results,
            analysis_id=analysis_id
        )
    else:
        # Queue real analysis as background task
        background_tasks.add_task(run_analysis, analysis_id, request.parameters)
        
        return AnalysisResponse(
            success=True,
            analysis_id=analysis_id
        )


@router.get("/analysis/{analysis_id}/status")
async def get_analysis_status(analysis_id: str):
    """Get analysis status"""
    if analysis_id not in active_analyses:
        raise HTTPException(status_code=404, detail="Analysis not found")
    
    analysis = active_analyses[analysis_id]
    return {
        "analysis_id": analysis_id,
        "status": analysis["status"],
        "progress": analysis["progress"],
        "message": analysis["message"],
        "results": analysis.get("results"),
        "error": analysis.get("error")
    }


@router.get("/analysis/{analysis_id}/results", response_model=AnalysisResponse)
async def get_analysis_results(analysis_id: str):
    """Get analysis results"""
    if analysis_id not in active_analyses:
        raise HTTPException(status_code=404, detail="Analysis not found")
    
    analysis = active_analyses[analysis_id]
    
    if analysis["status"] == "completed":
        return AnalysisResponse(
            success=True,
            results=analysis["results"],
            analysis_id=analysis_id
        )
    elif analysis["status"] == "failed":
        return AnalysisResponse(
            success=False,
            error=analysis["error"],
            analysis_id=analysis_id
        )
    else:
        return AnalysisResponse(
            success=False,
            error="Analysis not completed yet",
            analysis_id=analysis_id
        )


@router.websocket("/analysis/{analysis_id}/progress")
async def analysis_progress_websocket(websocket: WebSocket, analysis_id: str):
    """WebSocket endpoint for real-time progress updates"""
    await websocket.accept()
    websocket_connections[analysis_id] = websocket
    
    try:
        # Send initial status
        if analysis_id in active_analyses:
            analysis = active_analyses[analysis_id]
            update = ProgressUpdate(
                analysis_id=analysis_id,
                progress=analysis["progress"],
                status=analysis["status"],
                message=analysis["message"]
            )
            await websocket.send_text(update.json())
        
        # Keep connection alive and send updates
        while True:
            if analysis_id in active_analyses:
                analysis = active_analyses[analysis_id]
                
                update = ProgressUpdate(
                    analysis_id=analysis_id,
                    progress=analysis["progress"],
                    status=analysis["status"],
                    message=analysis["message"]
                )
                await websocket.send_text(update.json())
                
                # Close connection if analysis is complete
                if analysis["status"] in ["completed", "failed"]:
                    break
            
            await asyncio.sleep(1)  # Update every second
            
    except WebSocketDisconnect:
        if analysis_id in websocket_connections:
            del websocket_connections[analysis_id]


@router.post("/ai/report", response_model=AIReportResponse)
async def generate_ai_report(request: AIReportRequest):
    """Generate AI-powered analysis report"""
    try:
        report_data = await ai_service.generate_report(
            analysis_results=request.analysis_results.dict(),
            country_context=request.country_context,
            report_type=request.report_type
        )
        
        return AIReportResponse(
            report=report_data["report"],
            insights=report_data.get("insights", []),
            recommendations=report_data.get("recommendations", []),
            generated_at=datetime.now()
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate AI report: {str(e)}")


# Background task functions
async def run_analysis(analysis_id: str, parameters: AnalysisParameters):
    """Run actual analysis as background task"""
    try:
        analysis = active_analyses[analysis_id]
        analysis.update({
            "status": "running",
            "message": "Starting analysis..."
        })
        
        async def progress_callback(message: str, progress: float):
            """Progress callback for analysis"""
            analysis.update({
                "progress": progress,
                "message": message
            })
            
            # Send WebSocket update if connection exists
            if analysis_id in websocket_connections:
                websocket = websocket_connections[analysis_id]
                update = ProgressUpdate(
                    analysis_id=analysis_id,
                    progress=progress,
                    status="running",
                    message=message
                )
                try:
                    await websocket.send_text(update.json())
                except:
                    # Remove failed connection
                    del websocket_connections[analysis_id]
        
        # Run the actual analysis with embeddings
        result = await analyzer.analyze_country(
            country_name=parameters.country_name,
            max_time_minutes=parameters.max_time_minutes,
            base_resolution=parameters.base_resolution,
            include_population=parameters.include_population,
            use_similarity_search=getattr(parameters, 'use_similarity_search', True),
            embedding_year=getattr(parameters, 'embedding_year', 2023),
            progress_callback=progress_callback
        )
        
        if result["success"]:
            analysis.update({
                "status": "completed",
                "progress": 100,
                "message": "Analysis completed successfully",
                "results": result["results"],
                "completed_at": datetime.now()
            })
        else:
            analysis.update({
                "status": "failed",
                "progress": 0,
                "message": "Analysis failed",
                "error": result["error"],
                "failed_at": datetime.now()
            })
            
    except Exception as e:
        analysis.update({
            "status": "failed",
            "progress": 0,
            "message": "Analysis failed",
            "error": str(e),
            "failed_at": datetime.now()
        })


def generate_demo_results(parameters: AnalysisParameters) -> Dict[str, Any]:
    """Generate demo results similar to Streamlit version"""
    import random
    
    # Demo data similar to your Streamlit app
    demo_countries = {
        'Honduras': {'facilities': 45, 'mean_time': 32.5},
        'Japan': {'facilities': 78, 'mean_time': 28.1},
        'Mexico': {'facilities': 156, 'mean_time': 38.4}
    }
    
    country_data = demo_countries.get(parameters.country_name, {
        'facilities': random.randint(20, 80),
        'mean_time': random.uniform(25, 45)
    })
    
    return {
        'country': parameters.country_name,
        'analysis_date': datetime.now().strftime('%Y-%m-%d'),
        'total_facilities': country_data['facilities'],
        'mean_travel_time_minutes': country_data['mean_time'],
        'median_travel_time_minutes': country_data['mean_time'] * 0.85,
        '75th_percentile': country_data['mean_time'] * 1.4,
        '90th_percentile': country_data['mean_time'] * 2.1,
        'max_travel_time': 120.0,
        'geographic_coverage_15min_%': random.uniform(20, 35),
        'geographic_coverage_30min_%': random.uniform(45, 65),
        'geographic_coverage_60min_%': random.uniform(70, 90),
        'geographic_coverage_120min_%': random.uniform(85, 98),
        'total_country_area_km2': 112492,  # Default Honduras size
        'facility_density_per_1000km2': random.uniform(0.1, 1.2),
        'avg_service_area_km2_per_facility': random.uniform(1000, 5000),
        'resolution_used': parameters.base_resolution
    }