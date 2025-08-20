import { create } from 'zustand';
import { 
  AnalysisParameters, 
  AnalysisResults, 
  HealthFacility,
  Country,
  AnalysisState
} from '../../shared/types';

interface AnalysisStore extends AnalysisState {
  // Data
  countries: Record<string, Country>;
  facilities: HealthFacility[];
  selectedCountry: string | null;
  
  // Parameters
  parameters: AnalysisParameters;
  useDemoData: boolean;
  
  // Actions
  setCountries: (countries: Record<string, Country>) => void;
  setSelectedCountry: (country: string | null) => void;
  setFacilities: (facilities: HealthFacility[]) => void;
  setParameters: (params: Partial<AnalysisParameters>) => void;
  setUseDemoData: (useDemo: boolean) => void;
  
  // Analysis state actions
  setAnalysisState: (state: Partial<AnalysisState>) => void;
  updateProgress: (progress: number, message: string) => void;
  setResults: (results: AnalysisResults) => void;
  setError: (error: string) => void;
  resetAnalysis: () => void;
}

export const useAnalysisStore = create<AnalysisStore>((set, get) => ({
  // Initial state
  currentStep: 'country',
  progress: 0,
  status: 'idle',
  message: 'Select a country to begin analysis',
  results: undefined,
  error: undefined,
  analysis_id: undefined,
  
  // Data
  countries: {},
  facilities: [],
  selectedCountry: null,
  
  // Parameters with sensible defaults for embedding analysis
  parameters: {
    country_name: '',
    max_time_minutes: 120,
    base_resolution: 2000,
    include_population: false,
    use_similarity_search: true,  // Enable AI similarity search by default
    embedding_year: 2023,        // Default to 2023
  },
  useDemoData: true, // Start with demo data
  
  // Actions
  setCountries: (countries) => set({ countries }),
  
  setSelectedCountry: (country) => {
    set({ 
      selectedCountry: country,
      parameters: { 
        ...get().parameters, 
        country_name: country || '' 
      }
    });
  },
  
  setFacilities: (facilities) => set({ facilities }),
  
  setParameters: (params) => set((state) => ({
    parameters: { ...state.parameters, ...params }
  })),
  
  setUseDemoData: (useDemo) => set({ useDemoData: useDemo }),
  
  // Analysis state actions
  setAnalysisState: (state) => set((current) => ({ ...current, ...state })),
  
  updateProgress: (progress, message) => set({ progress, message }),
  
  setResults: (results) => set({ 
    results, 
    status: 'completed',
    progress: 100,
    message: 'Analysis completed successfully!'
  }),
  
  setError: (error) => set({ 
    error, 
    status: 'failed',
    message: `Analysis failed: ${error}`
  }),
  
  resetAnalysis: () => set({
    currentStep: 'country',
    progress: 0,
    status: 'idle',
    message: 'Select a country to begin analysis',
    results: undefined,
    error: undefined,
    analysis_id: undefined,
  }),
}));