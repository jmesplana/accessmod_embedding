import React from 'react';
import { Activity, Map, BarChart3, Settings } from 'lucide-react';

import Header from './common/Header';
import CountrySelector from './analysis/CountrySelector';
import ParameterPanel from './analysis/ParameterPanel';
import InteractiveMap from './maps/InteractiveMap';
import ProgressTracker from './analysis/ProgressTracker';
import ResultsDashboard from './analysis/ResultsDashboard';
import { useAnalysisStore } from '../stores/useAnalysisStore';

const Dashboard: React.FC = () => {
  const { status, results } = useAnalysisStore();
  
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Header />
      
      <div className="container mx-auto px-4 py-6 flex-1">
        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          
          {/* Left Sidebar - Controls */}
          <div className="lg:col-span-1 space-y-6">
            {/* Country Selection */}
            <div className="bg-white rounded-lg shadow-sm border">
              <div className="p-4 border-b border-gray-200">
                <div className="flex items-center space-x-2">
                  <Map className="w-5 h-5 text-primary-600" />
                  <h2 className="text-lg font-semibold text-gray-900">Country Selection</h2>
                </div>
              </div>
              <div className="p-4">
                <CountrySelector />
              </div>
            </div>
            
            {/* Analysis Parameters */}
            <div className="bg-white rounded-lg shadow-sm border">
              <div className="p-4 border-b border-gray-200">
                <div className="flex items-center space-x-2">
                  <Settings className="w-5 h-5 text-primary-600" />
                  <h2 className="text-lg font-semibold text-gray-900">Parameters</h2>
                </div>
              </div>
              <div className="p-4">
                <ParameterPanel />
              </div>
            </div>
            
            {/* Progress Tracker */}
            {status !== 'idle' && (
              <div className="bg-white rounded-lg shadow-sm border">
                <div className="p-4 border-b border-gray-200">
                  <div className="flex items-center space-x-2">
                    <Activity className="w-5 h-5 text-primary-600" />
                    <h2 className="text-lg font-semibold text-gray-900">Analysis Progress</h2>
                  </div>
                </div>
                <div className="p-4">
                  <ProgressTracker />
                </div>
              </div>
            )}
          </div>
          
          {/* Main Content Area */}
          <div className="lg:col-span-3 space-y-6">
            
            {/* Map Section */}
            <div className="bg-white rounded-lg shadow-sm border">
              <div className="p-4 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Map className="w-5 h-5 text-primary-600" />
                    <h2 className="text-lg font-semibold text-gray-900">Interactive Map</h2>
                  </div>
                </div>
              </div>
              <div className="relative">
                <InteractiveMap />
              </div>
            </div>
            
            {/* Results Section */}
            {results && (
              <div className="bg-white rounded-lg shadow-sm border">
                <div className="p-4 border-b border-gray-200">
                  <div className="flex items-center space-x-2">
                    <BarChart3 className="w-5 h-5 text-primary-600" />
                    <h2 className="text-lg font-semibold text-gray-900">Analysis Results</h2>
                  </div>
                </div>
                <div className="p-6">
                  <ResultsDashboard />
                </div>
              </div>
            )}
            
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;