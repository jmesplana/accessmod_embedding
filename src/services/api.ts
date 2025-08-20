import axios from 'axios';
import {
  CountriesResponse,
  FacilitiesResponse,
  AnalysisRequest,
  AnalysisResponse,
  AIReportRequest,
  AIReportResponse
} from '../../shared/types';

const api = axios.create({
  baseURL: '/api/v1',
  timeout: 300000, // 5 minutes for long analyses
});

export const accessmodAPI = {
  // Health check
  healthCheck: async () => {
    const response = await api.get('/health');
    return response.data;
  },

  // Countries
  getCountries: async (): Promise<CountriesResponse> => {
    const response = await api.get<CountriesResponse>('/countries');
    return response.data;
  },

  // Facilities
  getFacilities: async (countryIso3: string): Promise<FacilitiesResponse> => {
    const response = await api.get<FacilitiesResponse>(`/facilities/${countryIso3}`);
    return response.data;
  },

  // Analysis
  startAnalysis: async (request: AnalysisRequest): Promise<AnalysisResponse> => {
    const response = await api.post<AnalysisResponse>('/analyze', request);
    return response.data;
  },

  getAnalysisStatus: async (analysisId: string) => {
    const response = await api.get(`/analysis/${analysisId}/status`);
    return response.data;
  },

  getAnalysisResults: async (analysisId: string): Promise<AnalysisResponse> => {
    const response = await api.get<AnalysisResponse>(`/analysis/${analysisId}/results`);
    return response.data;
  },

  // AI Reports
  generateAIReport: async (request: AIReportRequest): Promise<AIReportResponse> => {
    const response = await api.post<AIReportResponse>('/ai/report', request);
    return response.data;
  }
};

// WebSocket connection for real-time progress
export class AnalysisProgressSocket {
  private ws: WebSocket | null = null;
  private analysisId: string;
  private onUpdate: (update: any) => void;

  constructor(analysisId: string, onUpdate: (update: any) => void) {
    this.analysisId = analysisId;
    this.onUpdate = onUpdate;
  }

  connect() {
    const wsUrl = `ws://127.0.0.1:8000/api/v1/analysis/${this.analysisId}/progress`;
    this.ws = new WebSocket(wsUrl);

    this.ws.onopen = () => {
      console.log('WebSocket connected');
    };

    this.ws.onmessage = (event) => {
      try {
        const update = JSON.parse(event.data);
        this.onUpdate(update);
      } catch (error) {
        console.error('Failed to parse WebSocket message:', error);
      }
    };

    this.ws.onclose = () => {
      console.log('WebSocket disconnected');
    };

    this.ws.onerror = (error) => {
      console.error('WebSocket error:', error);
    };
  }

  disconnect() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }
}