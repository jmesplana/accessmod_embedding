"""
Pydantic models for request/response validation
"""

from typing import Dict, List, Optional, Any
from pydantic import BaseModel, Field
from datetime import datetime


class HealthFacility(BaseModel):
    """Health facility data model"""
    id: int
    name: str
    type_code: Optional[int] = None
    type_name: str
    latitude: float
    longitude: float
    address: str = ""
    validated: bool = False
    health_facility_type: str = "Unknown"
    health_facility_code: Optional[int] = None
    facility_image_url: str = ""
    country_name: str = ""
    country_id: Optional[int] = None


class Country(BaseModel):
    """Country information model"""
    iso3: str
    name: str
    id: int


class AnalysisParameters(BaseModel):
    """Analysis input parameters for embedding-based analysis"""
    country_name: str
    max_time_minutes: int = Field(default=120, ge=30, le=300, description="Maximum travel time in minutes")
    base_resolution: int = Field(default=2000, ge=1000, le=8000, description="Base resolution in meters")
    include_population: bool = Field(default=False, description="Include population analysis")
    use_similarity_search: bool = Field(default=True, description="Enable embedding similarity search capabilities")
    embedding_year: int = Field(default=2023, ge=2017, le=2024, description="Satellite embedding dataset year (2017-2024)")


class AnalysisResults(BaseModel):
    """Enhanced analysis results model with embedding insights"""
    country: str
    analysis_date: str
    embedding_year: Optional[int] = None
    embedding_dataset: Optional[str] = None
    embedding_dimensions: Optional[int] = None
    analysis_type: Optional[str] = None
    analysis_features: Optional[List[str]] = None
    total_facilities: int
    mean_travel_time_minutes: float
    median_travel_time_minutes: float
    percentile_75th: float = Field(alias='75th_percentile')
    percentile_90th: float = Field(alias='90th_percentile')
    max_travel_time: float
    geographic_coverage_15min: float = Field(alias='geographic_coverage_15min_%')
    geographic_coverage_30min: float = Field(alias='geographic_coverage_30min_%')
    geographic_coverage_60min: float = Field(alias='geographic_coverage_60min_%')
    geographic_coverage_120min: float = Field(alias='geographic_coverage_120min_%')
    total_country_area_km2: float
    facility_density_per_1000km2: float
    avg_service_area_km2_per_facility: float
    resolution_used: int
    
    # Embedding-specific fields
    embedding_diversity_score: Optional[float] = None
    terrain_heterogeneity: Optional[str] = None
    similarity_analysis_available: Optional[bool] = None
    embedding_insights: Optional[str] = None
    
    class Config:
        allow_population_by_field_name = True


class AnalysisRequest(BaseModel):
    """Full analysis request"""
    parameters: AnalysisParameters
    use_demo_data: bool = False


class AnalysisResponse(BaseModel):
    """Analysis response wrapper"""
    success: bool
    results: Optional[AnalysisResults] = None
    error: Optional[str] = None
    analysis_id: Optional[str] = None


class ProgressUpdate(BaseModel):
    """Real-time progress update"""
    analysis_id: str
    progress: float = Field(ge=0, le=100)
    status: str
    message: str
    step: Optional[str] = None
    estimated_remaining: Optional[int] = None  # seconds


class CountriesResponse(BaseModel):
    """Countries API response"""
    countries: Dict[str, Country]
    count: int


class FacilitiesResponse(BaseModel):
    """Facilities API response"""
    facilities: List[HealthFacility]
    count: int
    country_iso3: str


class AIReportRequest(BaseModel):
    """AI report generation request"""
    analysis_results: AnalysisResults
    country_context: Optional[Dict[str, Any]] = None
    report_type: str = Field(default="summary", description="Type of report: summary, detailed, recommendations")


class AIReportResponse(BaseModel):
    """AI-generated report response"""
    report: str
    insights: List[str] = []
    recommendations: List[str] = []
    generated_at: datetime