"""
AI Service for generating insights and reports using OpenAI
"""

import os
from typing import Dict, List, Any, Optional
from openai import AsyncOpenAI
from loguru import logger


class AIService:
    """Service for AI-powered features using OpenAI"""
    
    def __init__(self):
        self.client = None
        self.initialize_client()
    
    def initialize_client(self):
        """Initialize OpenAI client if API key is available"""
        api_key = os.getenv('OPENAI_API_KEY')
        if api_key:
            self.client = AsyncOpenAI(api_key=api_key)
            logger.info("OpenAI client initialized")
        else:
            logger.warning("OpenAI API key not found. AI features will be disabled.")
    
    async def generate_report(
        self, 
        analysis_results: Dict[str, Any], 
        country_context: Optional[Dict[str, Any]] = None,
        report_type: str = "summary"
    ) -> Dict[str, Any]:
        """Generate AI-powered analysis report"""
        
        if not self.client:
            return {
                "report": "AI report generation is not available. Please set OPENAI_API_KEY environment variable.",
                "insights": [],
                "recommendations": []
            }
        
        try:
            # Prepare context for AI
            context = self._prepare_analysis_context(analysis_results, country_context)
            
            # Generate different types of reports
            if report_type == "summary":
                prompt = self._create_summary_prompt(context)
            elif report_type == "detailed":
                prompt = self._create_detailed_prompt(context)
            elif report_type == "recommendations":
                prompt = self._create_recommendations_prompt(context)
            else:
                prompt = self._create_summary_prompt(context)
            
            response = await self.client.chat.completions.create(
                model="gpt-4",
                messages=[
                    {
                        "role": "system", 
                        "content": "You are an expert in healthcare accessibility analysis and public health policy. Provide clear, actionable insights based on geospatial analysis data."
                    },
                    {"role": "user", "content": prompt}
                ],
                max_tokens=1500,
                temperature=0.7
            )
            
            report_content = response.choices[0].message.content
            
            # Extract insights and recommendations from the report
            insights = await self._extract_insights(analysis_results)
            recommendations = await self._extract_recommendations(analysis_results, country_context)
            
            return {
                "report": report_content,
                "insights": insights,
                "recommendations": recommendations
            }
            
        except Exception as e:
            logger.error(f"AI report generation failed: {e}")
            return {
                "report": f"Failed to generate AI report: {str(e)}",
                "insights": [],
                "recommendations": []
            }
    
    def _prepare_analysis_context(self, results: Dict[str, Any], country_context: Optional[Dict[str, Any]]) -> str:
        """Prepare analysis context for AI"""
        context = f"""
Healthcare Accessibility Analysis Results for {results.get('country', 'Unknown')}:

ANALYSIS METHODOLOGY:
- Road network integration: {'✓ Enhanced with OpenStreetMap roads, urban infrastructure, and connectivity data' if results.get('road_network_integrated', False) else '✗ Land cover-based analysis only'}
- Population weighting: {'✓ WorldPop demographic analysis included' if results.get('population_weighted', False) else '✗ Geographic coverage only'}
- Analysis features: {', '.join(results.get('analysis_features', []))}

FACILITY INFORMATION:
- Total health facilities: {results.get('total_facilities', 0)}
- Facility density: {results.get('facility_density_per_1000km2', 0):.2f} per 1,000 km²
- Average service area: {results.get('avg_service_area_km2_per_facility', 0):.0f} km² per facility

ACCESSIBILITY METRICS:
- Mean travel time to nearest facility: {results.get('mean_travel_time_minutes', 0):.1f} minutes
- Median travel time: {results.get('median_travel_time_minutes', 0):.1f} minutes
- 75th percentile: {results.get('75th_percentile', 0):.1f} minutes
- 90th percentile: {results.get('90th_percentile', 0):.1f} minutes

GEOGRAPHIC COVERAGE:
- Area within 15 minutes: {results.get('geographic_coverage_15min_%', 0):.1f}%
- Area within 30 minutes: {results.get('geographic_coverage_30min_%', 0):.1f}%
- Area within 60 minutes: {results.get('geographic_coverage_60min_%', 0):.1f}%
- Area within 120 minutes: {results.get('geographic_coverage_120min_%', 0):.1f}%"""
        
        # Add population metrics if available
        if results.get('population_weighted', False):
            context += f"""

POPULATION-WEIGHTED ACCESSIBILITY:
- Total population: {results.get('total_population', 0):,.0f} people
- Population within 30 minutes: {results.get('population_within_30min', 0):,.0f} people ({results.get('population_coverage_30min_%', 0):.1f}%)
- Population within 60 minutes: {results.get('population_within_60min', 0):,.0f} people ({results.get('population_coverage_60min_%', 0):.1f}%)"""
        
        # Add technical details
        context += f"""

TECHNICAL DETAILS:
- Country area: {results.get('total_country_area_km2', 0):,.0f} km²
- Analysis resolution: {results.get('resolution_used', 0)}m
- Analysis date: {results.get('analysis_date', 'Unknown')}"""
        
        if country_context:
            context += f"\n\nADDITIONAL CONTEXT:\n{country_context}"
        
        return context
    
    def _create_summary_prompt(self, context: str) -> str:
        """Create prompt for summary report"""
        return f"""
Based on the following healthcare accessibility analysis, provide a concise summary report:

{context}

Please provide:
1. A brief overview of the healthcare accessibility situation
2. Key findings (both strengths and challenges)
3. Most important metrics to highlight
4. General assessment of accessibility levels

Keep the report clear, data-driven, and suitable for healthcare planners and policymakers.
        """.strip()
    
    def _create_detailed_prompt(self, context: str) -> str:
        """Create prompt for detailed report"""
        return f"""
Based on the following healthcare accessibility analysis, provide a detailed technical report:

{context}

Please provide:
1. Comprehensive analysis of accessibility patterns
2. Detailed interpretation of each metric
3. Comparison with typical accessibility standards
4. Geographic and demographic implications
5. Technical considerations and limitations

Make this suitable for technical audiences including GIS analysts and public health researchers.
        """.strip()
    
    def _create_recommendations_prompt(self, context: str) -> str:
        """Create prompt for recommendations report"""
        return f"""
Based on the following healthcare accessibility analysis, provide actionable recommendations:

{context}

Please provide:
1. Priority areas for intervention
2. Specific recommendations for improving accessibility
3. Infrastructure development suggestions
4. Policy recommendations
5. Implementation priorities

Focus on practical, evidence-based recommendations for healthcare planners and government officials.
        """.strip()
    
    async def _extract_insights(self, results: Dict[str, Any]) -> List[str]:
        """Extract key insights from analysis results"""
        insights = []
        
        # Analysis methodology insights
        if results.get('road_network_integrated', False):
            insights.append("🛣️ Enhanced analysis: Road networks and transportation infrastructure integrated for realistic travel times")
        else:
            insights.append("📍 Basic analysis: Geographic distances only - consider enabling road network integration for more accurate results")
        
        # Coverage insights
        coverage_60min = results.get('geographic_coverage_60min_%', 0)
        if coverage_60min < 50:
            insights.append(f"⚠️ Low accessibility: Only {coverage_60min:.1f}% of the area is within 60 minutes of a health facility")
        elif coverage_60min > 80:
            insights.append(f"✅ Good accessibility: {coverage_60min:.1f}% of the area is within 60 minutes of a health facility")
        
        # Population-weighted insights (if available)
        if results.get('population_weighted', False):
            pop_coverage_60 = results.get('population_coverage_60min_%', 0)
            if pop_coverage_60 < 70:
                insights.append(f"👥 Population access concern: Only {pop_coverage_60:.1f}% of people are within 60 minutes of healthcare")
            elif pop_coverage_60 > 90:
                insights.append(f"👥 Excellent population coverage: {pop_coverage_60:.1f}% of people have access within 60 minutes")
        
        # Travel time insights
        mean_time = results.get('mean_travel_time_minutes', 0)
        if mean_time > 60:
            insights.append(f"🚗 High travel burden: Average travel time is {mean_time:.1f} minutes")
        elif mean_time < 30:
            insights.append(f"🚗 Efficient access: Average travel time is only {mean_time:.1f} minutes")
        
        # Facility density insights
        density = results.get('facility_density_per_1000km2', 0)
        if density < 0.5:
            insights.append(f"🏥 Sparse facility network: Only {density:.2f} facilities per 1,000 km²")
        elif density > 2.0:
            insights.append(f"🏥 Dense facility network: {density:.2f} facilities per 1,000 km²")
        
        return insights
    
    async def _extract_recommendations(self, results: Dict[str, Any], country_context: Optional[Dict[str, Any]]) -> List[str]:
        """Extract recommendations based on analysis"""
        recommendations = []
        
        # Analysis methodology recommendations
        if not results.get('road_network_integrated', False):
            recommendations.append("🛣️ Enable road network integration in future analyses for more accurate accessibility modeling")
        
        if not results.get('population_weighted', False):
            recommendations.append("👥 Include population analysis to understand demographic accessibility patterns")
        
        # Coverage-based recommendations
        coverage_60min = results.get('geographic_coverage_60min_%', 0)
        if coverage_60min < 60:
            if results.get('road_network_integrated', False):
                recommendations.append("🏥 Establish new health facilities in areas with poor road connectivity identified by the analysis")
            else:
                recommendations.append("🏥 Consider establishing additional health facilities in underserved areas")
        
        # Population-weighted recommendations
        if results.get('population_weighted', False):
            pop_coverage_30 = results.get('population_coverage_30min_%', 0)
            pop_coverage_60 = results.get('population_coverage_60min_%', 0)
            
            if pop_coverage_30 < 50:
                recommendations.append("📍 Prioritize facility placement in high-population density areas with poor access")
            
            if pop_coverage_60 - pop_coverage_30 > 30:
                recommendations.append("🚗 Focus on transportation improvements to convert 30-60 minute zones to <30 minutes")
        
        # Travel time recommendations
        mean_time = results.get('mean_travel_time_minutes', 0)
        if mean_time > 45:
            if results.get('road_network_integrated', False):
                recommendations.append("🛣️ Improve road infrastructure in areas with the longest travel times")
                recommendations.append("🚐 Deploy mobile health services to areas with poor road connectivity")
            else:
                recommendations.append("🚗 Improve transportation infrastructure or establish mobile health services")
        
        # Facility distribution recommendations
        coverage_15min = results.get('geographic_coverage_15min_%', 0)
        coverage_30min = results.get('geographic_coverage_30min_%', 0)
        
        if coverage_30min - coverage_15min > 30:
            recommendations.append("⚡ Focus on emergency care access improvements in the 15-30 minute travel zone")
        
        # Road network specific recommendations
        if results.get('road_network_integrated', False):
            if mean_time > 60:
                recommendations.append("🏗️ Consider road infrastructure investments in remote areas with longest travel times")
        
        return recommendations