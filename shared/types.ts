// Shared TypeScript types between frontend and backend

export interface HealthFacility {
  id: number;
  name: string;
  type_code?: number;
  type_name: string;
  latitude: number;
  longitude: number;
  address: string;
  validated: boolean;
  health_facility_type: string;
  health_facility_code?: number;
  facility_image_url: string;
  country_name: string;
  country_id?: number;
}

export interface Country {
  iso3: string;
  name: string;
  id: number;
}

export interface AnalysisParameters {
  country_name: string;
  max_time_minutes: number;
  base_resolution: number;
  include_population: boolean;
  use_similarity_search: boolean;
  embedding_year: number;
}

export interface AnalysisResults {
  country: string;
  analysis_date: string;
  embedding_year?: number;
  embedding_dataset?: string;
  embedding_dimensions?: number;
  analysis_type?: string;
  analysis_features?: string[];
  total_facilities: number;
  mean_travel_time_minutes: number;
  median_travel_time_minutes: number;
  '75th_percentile': number;
  '90th_percentile': number;
  max_travel_time: number;
  'geographic_coverage_15min_%': number;
  'geographic_coverage_30min_%': number;
  'geographic_coverage_60min_%': number;
  'geographic_coverage_120min_%': number;
  total_country_area_km2: number;
  facility_density_per_1000km2: number;
  avg_service_area_km2_per_facility: number;
  resolution_used: number;
  
  // Embedding-specific fields
  embedding_diversity_score?: number;
  terrain_heterogeneity?: string;
  similarity_analysis_available?: boolean;
  embedding_insights?: string;
  
  // Population analysis (optional)
  total_population?: number;
  population_within_30min?: number;
  population_within_60min?: number;
}

export interface AnalysisRequest {
  parameters: AnalysisParameters;
  use_demo_data: boolean;
}

export interface AnalysisResponse {
  success: boolean;
  results?: AnalysisResults;
  error?: string;
  analysis_id?: string;
}

export interface ProgressUpdate {
  analysis_id: string;
  progress: number;
  status: string;
  message: string;
  step?: string;
  estimated_remaining?: number;
}

export interface CountriesResponse {
  countries: Record<string, Country>;
  count: number;
}

export interface FacilitiesResponse {
  facilities: HealthFacility[];
  count: number;
  country_iso3: string;
}

export interface AIReportRequest {
  analysis_results: AnalysisResults;
  country_context?: Record<string, any>;
  report_type: 'summary' | 'detailed' | 'recommendations';
}

export interface AIReportResponse {
  report: string;
  insights: string[];
  recommendations: string[];
  generated_at: string;
}

// UI-specific types
export type AnalysisStep = 'country' | 'facilities' | 'friction' | 'accessibility' | 'results';

export interface AnalysisState {
  currentStep: AnalysisStep;
  progress: number;
  status: 'idle' | 'running' | 'completed' | 'failed';
  message: string;
  results?: AnalysisResults;
  error?: string;
  analysis_id?: string;
}