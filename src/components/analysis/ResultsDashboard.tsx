import React, { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Building, Clock, MapPin, TrendingUp, Download, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';

import { useAnalysisStore } from '../../stores/useAnalysisStore';
import AIReportDrawer from './AIReportDrawer';

const ResultsDashboard: React.FC = () => {
  const { results } = useAnalysisStore();
  const [isExporting, setIsExporting] = useState(false);
  const [isAIDrawerOpen, setIsAIDrawerOpen] = useState(false);

  if (!results) {
    return null;
  }

  const handleExportResults = async () => {
    setIsExporting(true);
    try {
      // Create downloadable JSON file
      const dataStr = JSON.stringify(results, null, 2);
      const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
      
      const exportFileDefaultName = `accessmod-results-${results.country}-${results.analysis_date}.json`;
      
      const linkElement = document.createElement('a');
      linkElement.setAttribute('href', dataUri);
      linkElement.setAttribute('download', exportFileDefaultName);
      linkElement.click();
      
      toast.success('Results exported successfully!');
    } catch (error) {
      toast.error('Failed to export results');
      console.error('Export error:', error);
    } finally {
      setIsExporting(false);
    }
  };

  const handleOpenAIReport = () => {
    setIsAIDrawerOpen(true);
  };

  // Prepare coverage data for charts
  const coverageData = [
    { timeThreshold: '15 min', coverage: results['geographic_coverage_15min_%'], description: 'Emergency care access' },
    { timeThreshold: '30 min', coverage: results['geographic_coverage_30min_%'], description: 'Primary care standard' },
    { timeThreshold: '60 min', coverage: results['geographic_coverage_60min_%'], description: 'WHO recommended max' },
    { timeThreshold: '120 min', coverage: results['geographic_coverage_120min_%'], description: 'Extended access area' },
  ];

  // Travel time statistics with better scaling
  const maxTravelTime = Math.max(
    results.mean_travel_time_minutes,
    results.median_travel_time_minutes,
    results['75th_percentile'],
    results['90th_percentile']
  );
  
  const travelTimeStats = [
    { 
      metric: 'Mean', 
      minutes: results.mean_travel_time_minutes,
      description: 'Average travel time across all locations'
    },
    { 
      metric: 'Median', 
      minutes: results.median_travel_time_minutes,
      description: 'Half of locations are within this time'
    },
    { 
      metric: '75th %ile', 
      minutes: results['75th_percentile'],
      description: '75% of locations are within this time'
    },
    { 
      metric: '90th %ile', 
      minutes: results['90th_percentile'],
      description: '90% of locations are within this time'
    },
  ];

  // Smart Y-axis scaling for coverage chart
  const maxCoverage = Math.max(...coverageData.map(d => d.coverage));
  const coverageYAxisMax = maxCoverage < 20 ? 25 : (maxCoverage < 50 ? 60 : 100);
  
  // Smart X-axis scaling for travel time chart
  const travelTimeXAxisMax = maxTravelTime < 30 ? 40 : (maxTravelTime < 60 ? 80 : Math.ceil(maxTravelTime * 1.2));
  
  // Helper function for chart explanations
  const renderChartHelper = (title: string, explanation: string) => (
    <div className="bg-gray-50 border-l-4 border-blue-500 p-3 mb-4">
      <div className="flex items-start">
        <div className="flex-shrink-0">
          <svg className="w-5 h-5 text-blue-500" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
          </svg>
        </div>
        <div className="ml-3">
          <h4 className="text-sm font-medium text-gray-900">{title}</h4>
          <p className="text-xs text-gray-600 mt-1">{explanation}</p>
        </div>
      </div>
    </div>
  );

  // Colors for charts
  const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444'];

  return (
    <div className="space-y-8">
      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-lg border border-blue-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-blue-800">Total Facilities</p>
              <p className="text-2xl font-bold text-blue-900">{results.total_facilities.toLocaleString()}</p>
            </div>
            <Building className="w-8 h-8 text-blue-600" />
          </div>
          <p className="text-xs text-blue-600 mt-1">Healthcare facilities found</p>
        </div>

        <div className="bg-gradient-to-br from-green-50 to-green-100 p-4 rounded-lg border border-green-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-green-800">Mean Travel Time</p>
              <p className="text-2xl font-bold text-green-900">{results.mean_travel_time_minutes.toFixed(1)} min</p>
            </div>
            <Clock className="w-8 h-8 text-green-600" />
          </div>
          <p className="text-xs text-green-600 mt-1">Average to nearest facility</p>
        </div>

        <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 p-4 rounded-lg border border-yellow-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-yellow-800">60-min Coverage</p>
              <p className="text-2xl font-bold text-yellow-900">{results['geographic_coverage_60min_%'].toFixed(1)}%</p>
            </div>
            <MapPin className="w-8 h-8 text-yellow-600" />
          </div>
          <p className="text-xs text-yellow-600 mt-1">Area within 60 minutes</p>
        </div>

        <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-4 rounded-lg border border-purple-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-purple-800">Resolution Used</p>
              <p className="text-2xl font-bold text-purple-900">{results.resolution_used}m</p>
            </div>
            <TrendingUp className="w-8 h-8 text-purple-600" />
          </div>
          <p className="text-xs text-purple-600 mt-1">Spatial analysis resolution</p>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Coverage Chart */}
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Geographic Coverage by Travel Time</h3>
          
          {renderChartHelper(
            "How to Read This Chart:",
            "Shows what percentage of the country's area is within each travel time threshold. Higher bars = better accessibility."
          )}
          
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={coverageData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
              <XAxis 
                dataKey="timeThreshold" 
                tick={{ fontSize: 12 }}
                axisLine={{ stroke: '#d1d5db' }}
              />
              <YAxis 
                domain={[0, coverageYAxisMax]} 
                tickFormatter={(value) => `${value}%`}
                tick={{ fontSize: 12 }}
                axisLine={{ stroke: '#d1d5db' }}
              />
              <Tooltip 
                formatter={(value: number, name: string, props: any) => [
                  `${value.toFixed(1)}%`, 
                  'Coverage'
                ]}
                labelFormatter={(label: string) => {
                  const item = coverageData.find(d => d.timeThreshold === label);
                  return `${label} (${item?.description})`;
                }}
                contentStyle={{ 
                  backgroundColor: '#f9fafb', 
                  border: '1px solid #d1d5db',
                  borderRadius: '6px',
                  fontSize: '12px'
                }}
              />
              <Bar 
                dataKey="coverage" 
                fill="#3B82F6" 
                radius={[4, 4, 0, 0]}
                stroke="#2563eb"
                strokeWidth={1}
              />
            </BarChart>
          </ResponsiveContainer>
          
          {maxCoverage < 10 && (
            <div className="mt-2 p-2 bg-yellow-50 border border-yellow-200 rounded text-xs text-yellow-800">
              ⚠️ Low coverage values detected. This may indicate sparse facility distribution or challenging terrain.
            </div>
          )}
        </div>

        {/* Travel Time Statistics */}
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Travel Time Statistics</h3>
          
          {renderChartHelper(
            "Understanding Travel Time Statistics:",
            "Shows distribution of travel times across the country. Lower values = better accessibility. Median is often more reliable than mean."
          )}
          
          {maxTravelTime > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={travelTimeStats} layout="horizontal">
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                <XAxis 
                  type="number" 
                  domain={[0, travelTimeXAxisMax]}
                  tickFormatter={(value) => `${value}min`}
                  tick={{ fontSize: 12 }}
                  axisLine={{ stroke: '#d1d5db' }}
                />
                <YAxis 
                  dataKey="metric" 
                  type="category" 
                  width={70}
                  tick={{ fontSize: 12 }}
                  axisLine={{ stroke: '#d1d5db' }}
                />
                <Tooltip 
                  formatter={(value: number, name: string, props: any) => [
                    `${value.toFixed(1)} minutes`, 
                    'Travel Time'
                  ]}
                  labelFormatter={(label: string) => {
                    const item = travelTimeStats.find(d => d.metric === label);
                    return `${label}: ${item?.description}`;
                  }}
                  contentStyle={{ 
                    backgroundColor: '#f0fdf4', 
                    border: '1px solid #bbf7d0',
                    borderRadius: '6px',
                    fontSize: '12px'
                  }}
                />
                <Bar 
                  dataKey="minutes" 
                  fill="#10B981" 
                  radius={[0, 4, 4, 0]}
                  stroke="#059669"
                  strokeWidth={1}
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-64 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
              <div className="text-center">
                <Clock className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h4 className="text-lg font-medium text-gray-900 mb-2">No Travel Time Data Available</h4>
                <p className="text-gray-600 text-sm max-w-md">
                  Travel time statistics could not be calculated. This might be due to:
                  <br />• No accessible areas found within the time limits
                  <br />• Data processing errors
                  <br />• Insufficient facility coverage
                </p>
                <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-md">
                  <p className="text-xs text-blue-800">
                    💡 Try increasing the maximum travel time or check if facilities are correctly positioned.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Detailed Statistics */}
      <div className="bg-white p-6 rounded-lg border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Facility & Coverage Details</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Facility Metrics */}
          <div className="space-y-3">
            <h4 className="text-sm font-medium text-gray-700 uppercase tracking-wide">Facility Metrics</h4>
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Total Facilities:</span>
                <span className="font-semibold text-gray-900">{results.total_facilities.toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Density (per 1000km²):</span>
                <span className="font-semibold text-gray-900">{results.facility_density_per_1000km2.toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Avg Service Area:</span>
                <span className="font-semibold text-gray-900">{results.avg_service_area_km2_per_facility.toLocaleString()} km²</span>
              </div>
            </div>
          </div>

          {/* Geographic Metrics */}
          <div className="space-y-3">
            <h4 className="text-sm font-medium text-gray-700 uppercase tracking-wide">Geographic Coverage</h4>
            <div className="space-y-2">
              {coverageData.map((item, index) => (
                <div key={item.timeThreshold} className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">{item.timeThreshold}:</span>
                  <div className="flex items-center space-x-2">
                    <div className="w-12 bg-gray-200 rounded-full h-1.5">
                      <div 
                        className="h-1.5 rounded-full"
                        style={{ 
                          width: `${item.coverage}%`,
                          backgroundColor: COLORS[index % COLORS.length]
                        }}
                      />
                    </div>
                    <span className="font-semibold text-gray-900 text-sm">
                      {item.coverage.toFixed(1)}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Analysis Details */}
          <div className="space-y-3">
            <h4 className="text-sm font-medium text-gray-700 uppercase tracking-wide">Analysis Details</h4>
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Country:</span>
                <span className="font-semibold text-gray-900">{results.country}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Total Area:</span>
                <span className="font-semibold text-gray-900">{results.total_country_area_km2.toLocaleString()} km²</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Analysis Date:</span>
                <span className="font-semibold text-gray-900">{results.analysis_date}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Resolution:</span>
                <span className="font-semibold text-gray-900">{results.resolution_used}m</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Export and AI Actions */}
      <div className="flex flex-col sm:flex-row gap-4">
        <button 
          onClick={handleExportResults}
          disabled={isExporting}
          className="flex items-center justify-center space-x-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <Download className="w-4 h-4" />
          <span>{isExporting ? 'Exporting...' : 'Export Results'}</span>
        </button>
        
        <button 
          onClick={handleOpenAIReport}
          className="flex items-center justify-center space-x-2 px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg hover:from-purple-700 hover:to-pink-700 transition-all"
        >
          <Sparkles className="w-4 h-4" />
          <span>View AI Report</span>
        </button>
      </div>

      {/* Enhanced Analysis Features */}
      <div className="bg-gradient-to-r from-blue-50 to-green-50 border border-blue-200 rounded-lg p-4">
        <div className="flex items-start space-x-3">
          <TrendingUp className="w-5 h-5 text-blue-600 mt-0.5" />
          <div>
            <h4 className="text-sm font-medium text-blue-900 mb-2">
              {results.analysis_type === 'satellite_embeddings' ? '🤖 AI-Enhanced Analysis with Satellite Embeddings' : '📊 Standard Analysis'}
            </h4>
            
            {results.analysis_features && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mb-3">
                {results.analysis_features.map((feature, index) => (
                  <div key={index} className="flex items-center space-x-2">
                    <div className="w-2 h-2 bg-green-500 rounded-full flex-shrink-0"></div>
                    <span className="text-xs text-blue-800">{feature}</span>
                  </div>
                ))}
              </div>
            )}
            
            <div className="bg-white bg-opacity-70 rounded-md p-2 mt-2">
              <h5 className="text-xs font-medium text-blue-900 mb-1">Performance Optimizations:</h5>
              <ul className="text-xs text-blue-800 space-y-1">
                <li>• {results.resolution_used}m resolution for optimal processing</li>
                <li>• Multi-layered friction surface with road network data</li>
                <li>• Real-time progress tracking with WebSocket connections</li>
                <li>• Fallback mechanisms ensure robust analysis completion</li>
              </ul>
            </div>
            
            {results.analysis_type === 'satellite_embeddings' && (
              <div className="mt-2 p-2 bg-purple-100 border border-purple-300 rounded text-xs">
                <strong>🤖 AI-Enhanced Analysis:</strong> This analysis uses Google's Satellite Embedding dataset 
                with 64-dimensional AI-learned representations from multi-source satellite data for superior terrain understanding.
              </div>
            )}
            
            {results.embedding_insights && (
              <div className="mt-2 p-2 bg-blue-100 border border-blue-300 rounded text-xs">
                <strong>🛰️ Embedding Insights:</strong> {results.embedding_insights}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* AI Report Drawer */}
      <AIReportDrawer 
        isOpen={isAIDrawerOpen}
        onClose={() => setIsAIDrawerOpen(false)}
        results={results}
      />
    </div>
  );
};

export default ResultsDashboard;