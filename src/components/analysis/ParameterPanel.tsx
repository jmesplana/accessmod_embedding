import React from 'react';
import { Clock, Grid, Users, Play, MapPin, Satellite, Calendar, Layers } from 'lucide-react';
import toast from 'react-hot-toast';

import { useAnalysisStore } from '../../stores/useAnalysisStore';
import { accessmodAPI, AnalysisProgressSocket } from '../../services/api';

const ParameterPanel: React.FC = () => {
  const {
    parameters,
    selectedCountry,
    useDemoData,
    status,
    setParameters,
    setAnalysisState,
    updateProgress,
    setResults,
    setError
  } = useAnalysisStore();

  const handleParameterChange = (key: keyof typeof parameters, value: any) => {
    setParameters({ [key]: value });
  };

  const handleStartAnalysis = async () => {
    if (!selectedCountry) {
      toast.error('Please select a country first');
      return;
    }

    if (status === 'running') {
      toast.error('Analysis is already running');
      return;
    }

    try {
      setAnalysisState({ status: 'running', progress: 0, message: 'Starting analysis...' });
      
      const analysisRequest = {
        parameters: {
          ...parameters,
          country_name: selectedCountry
        },
        use_demo_data: useDemoData
      };

      const response = await accessmodAPI.startAnalysis(analysisRequest);

      if (response.success) {
        if (useDemoData && response.results) {
          // Demo analysis completed immediately
          setResults(response.results);
          toast.success('Demo analysis completed!');
        } else if (response.analysis_id) {
          // Real analysis - set up WebSocket for progress updates
          setAnalysisState({ 
            analysis_id: response.analysis_id,
            message: 'Analysis started, connecting to progress updates...' 
          });

          const progressSocket = new AnalysisProgressSocket(
            response.analysis_id,
            (update) => {
              updateProgress(update.progress, update.message);
              
              if (update.status === 'completed') {
                // Fetch final results
                accessmodAPI.getAnalysisResults(response.analysis_id!)
                  .then(result => {
                    if (result.success && result.results) {
                      setResults(result.results);
                      toast.success('Analysis completed successfully!');
                    }
                  })
                  .catch(error => {
                    setError(error.message);
                    toast.error('Failed to fetch results');
                  })
                  .finally(() => {
                    progressSocket.disconnect();
                  });
              } else if (update.status === 'failed') {
                setError(update.message);
                toast.error('Analysis failed');
                progressSocket.disconnect();
              }
            }
          );

          progressSocket.connect();
        }
      } else {
        setError(response.error || 'Unknown error occurred');
        toast.error('Failed to start analysis');
      }
    } catch (error: any) {
      setError(error.message || 'Failed to start analysis');
      toast.error('Failed to start analysis');
    }
  };

  const isAnalysisDisabled = !selectedCountry || status === 'running';

  return (
    <div className="space-y-6">
      {/* Travel Time Parameter */}
      <div>
        <label className="flex items-center space-x-2 text-sm font-medium text-gray-700 mb-2">
          <Clock className="w-4 h-4" />
          <span>Maximum Travel Time</span>
        </label>
        <div className="space-y-2">
          <input
            type="range"
            min="30"
            max="300"
            step="15"
            value={parameters.max_time_minutes}
            onChange={(e) => handleParameterChange('max_time_minutes', parseInt(e.target.value))}
            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer slider"
          />
          <div className="flex justify-between items-center">
            <span className="text-sm text-gray-500">30 min</span>
            <span className="text-lg font-semibold text-primary-600">
              {parameters.max_time_minutes} minutes
            </span>
            <span className="text-sm text-gray-500">300 min</span>
          </div>
        </div>
        <p className="text-xs text-gray-500 mt-1">
          Maximum travel time for accessibility calculation
        </p>
      </div>

      {/* Resolution Parameter */}
      <div>
        <label className="flex items-center space-x-2 text-sm font-medium text-gray-700 mb-2">
          <Grid className="w-4 h-4" />
          <span>Base Resolution</span>
        </label>
        <select
          value={parameters.base_resolution}
          onChange={(e) => handleParameterChange('base_resolution', parseInt(e.target.value))}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
        >
          <option value={1000}>1,000m (High detail)</option>
          <option value={2000}>2,000m (Balanced)</option>
          <option value={3000}>3,000m (Fast processing)</option>
        </select>
        <p className="text-xs text-gray-500 mt-1">
          Resolution will be auto-optimized for large countries
        </p>
      </div>

      {/* Embedding Year Parameter */}
      <div>
        <label className="flex items-center space-x-2 text-sm font-medium text-gray-700 mb-2">
          <Calendar className="w-4 h-4" />
          <span>Satellite Embedding Year</span>
        </label>
        <select
          value={parameters.embedding_year}
          onChange={(e) => handleParameterChange('embedding_year', parseInt(e.target.value))}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
        >
          <option value={2024}>2024 (Latest)</option>
          <option value={2023}>2023 (Default)</option>
          <option value={2022}>2022</option>
          <option value={2021}>2021</option>
          <option value={2020}>2020</option>
          <option value={2019}>2019</option>
          <option value={2018}>2018</option>
          <option value={2017}>2017 (First available)</option>
        </select>
        <p className="text-xs text-gray-500 mt-1">
          🛰️ Year of satellite embedding data to use for terrain analysis
        </p>
      </div>

      {/* Similarity Search Parameter */}
      <div>
        <label className="flex items-center space-x-3">
          <input
            type="checkbox"
            checked={parameters.use_similarity_search}
            onChange={(e) => handleParameterChange('use_similarity_search', e.target.checked)}
            className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
          />
          <div className="flex items-center space-x-2">
            <Layers className="w-4 h-4 text-gray-600" />
            <span className="text-sm font-medium text-gray-700">Enable Similarity Search</span>
          </div>
        </label>
        <p className="text-xs text-gray-500 mt-1 ml-7">
          🔍 Use AI embeddings to find similar terrain patterns globally
        </p>
      </div>

      {/* Population Analysis Parameter */}
      <div>
        <label className="flex items-center space-x-3">
          <input
            type="checkbox"
            checked={parameters.include_population}
            onChange={(e) => handleParameterChange('include_population', e.target.checked)}
            className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
          />
          <div className="flex items-center space-x-2">
            <Users className="w-4 h-4 text-gray-600" />
            <span className="text-sm font-medium text-gray-700">Include Population Analysis</span>
          </div>
        </label>
        <p className="text-xs text-gray-500 mt-1 ml-7">
          👥 Uses WorldPop data for population-weighted accessibility metrics
        </p>
      </div>


      {/* Start Analysis Button */}
      <div className="pt-4 border-t border-gray-200">
        <button
          onClick={handleStartAnalysis}
          disabled={isAnalysisDisabled}
          className={`w-full flex items-center justify-center space-x-2 py-3 px-4 rounded-lg font-medium transition-colors ${
            isAnalysisDisabled
              ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
              : 'bg-primary-600 text-white hover:bg-primary-700'
          }`}
        >
          {status === 'running' ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
              <span>Running Analysis...</span>
            </>
          ) : (
            <>
              <Play className="w-4 h-4" />
              <span>Run Analysis</span>
            </>
          )}
        </button>
        
        {!selectedCountry && (
          <p className="text-xs text-gray-500 text-center mt-2">
            Select a country to enable analysis
          </p>
        )}
      </div>

      {/* Analysis Info */}
      <div className="p-3 bg-gradient-to-r from-purple-50 to-blue-50 border border-purple-200 rounded-lg">
        <div className="text-sm text-purple-800">
          <p className="font-medium mb-2">🚀 AI-Enhanced Analysis Capabilities:</p>
          <div className="grid grid-cols-1 gap-2">
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span className="text-xs">Google Satellite Embedding dataset (64-dimensional)</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className={`w-2 h-2 rounded-full ${parameters.use_similarity_search ? 'bg-green-500' : 'bg-gray-300'}`}></div>
              <span className="text-xs">Global similarity search & terrain clustering</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className={`w-2 h-2 rounded-full ${parameters.include_population ? 'bg-green-500' : 'bg-gray-300'}`}></div>
              <span className="text-xs">Population-weighted accessibility metrics</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span className="text-xs">Multi-source data fusion (optical, radar, climate)</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span className="text-xs">Temporal trajectory integration</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ParameterPanel;