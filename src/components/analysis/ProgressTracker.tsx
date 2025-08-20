import React from 'react';
import { CheckCircle, Clock, AlertCircle, Loader } from 'lucide-react';

import { useAnalysisStore } from '../../stores/useAnalysisStore';

const ProgressTracker: React.FC = () => {
  const { progress, status, message } = useAnalysisStore();

  const steps = [
    { 
      key: 'country', 
      icon: '🏛️', 
      title: 'Country Boundary',
      description: 'Loading country data'
    },
    { 
      key: 'facilities', 
      icon: '🏥', 
      title: 'Health Facilities',
      description: 'Fetching facility locations'
    },
    { 
      key: 'friction', 
      icon: '🗺️', 
      title: 'Friction Surface',
      description: 'Creating travel cost surface'
    },
    { 
      key: 'accessibility', 
      icon: '🧮', 
      title: 'Accessibility',
      description: 'Computing travel times'
    },
    { 
      key: 'results', 
      icon: '📈', 
      title: 'Results',
      description: 'Generating final analysis'
    },
  ];

  const getStepStatus = (index: number) => {
    const progressPercent = progress;
    const stepProgress = (index + 1) * 20; // Each step is 20%
    
    if (status === 'failed') {
      return progressPercent >= stepProgress ? 'failed' : 'pending';
    }
    
    if (progressPercent >= stepProgress) {
      return 'completed';
    } else if (progressPercent > (index * 20)) {
      return 'in-progress';
    } else {
      return 'pending';
    }
  };

  const getStepIcon = (stepStatus: string) => {
    switch (stepStatus) {
      case 'completed':
        return <CheckCircle className="w-5 h-5 text-green-600" />;
      case 'in-progress':
        return <Loader className="w-5 h-5 text-blue-600 animate-spin" />;
      case 'failed':
        return <AlertCircle className="w-5 h-5 text-red-600" />;
      default:
        return <Clock className="w-5 h-5 text-gray-400" />;
    }
  };

  const getStepColor = (stepStatus: string) => {
    switch (stepStatus) {
      case 'completed':
        return 'bg-green-100 border-green-200 text-green-800';
      case 'in-progress':
        return 'bg-blue-100 border-blue-200 text-blue-800';
      case 'failed':
        return 'bg-red-100 border-red-200 text-red-800';
      default:
        return 'bg-gray-50 border-gray-200 text-gray-600';
    }
  };

  return (
    <div className="space-y-4">
      {/* Progress Bar */}
      <div className="space-y-2">
        <div className="flex justify-between items-center">
          <span className="text-sm font-medium text-gray-700">
            Overall Progress
          </span>
          <span className="text-sm text-gray-500">
            {Math.round(progress)}%
          </span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div 
            className={`h-2 rounded-full transition-all duration-500 ${
              status === 'failed' ? 'bg-red-500' : 
              status === 'completed' ? 'bg-green-500' : 'bg-blue-500'
            }`}
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Current Status Message */}
      <div className={`p-3 rounded-lg border ${
        status === 'failed' ? 'bg-red-50 border-red-200' :
        status === 'completed' ? 'bg-green-50 border-green-200' :
        'bg-blue-50 border-blue-200'
      }`}>
        <p className={`text-sm font-medium ${
          status === 'failed' ? 'text-red-800' :
          status === 'completed' ? 'text-green-800' :
          'text-blue-800'
        }`}>
          {message}
        </p>
      </div>

      {/* Step Progress */}
      <div className="space-y-2">
        <h4 className="text-sm font-medium text-gray-700">Analysis Steps</h4>
        <div className="space-y-2">
          {steps.map((step, index) => {
            const stepStatus = getStepStatus(index);
            return (
              <div
                key={step.key}
                className={`flex items-center space-x-3 p-3 rounded-lg border transition-all duration-300 ${getStepColor(stepStatus)}`}
              >
                <div className="flex-shrink-0">
                  {getStepIcon(stepStatus)}
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium">{step.title}</p>
                    <span className="text-xs opacity-75">
                      {stepStatus === 'completed' && '✓'}
                      {stepStatus === 'in-progress' && '...'}
                      {stepStatus === 'failed' && '✗'}
                    </span>
                  </div>
                  <p className="text-xs opacity-75 mt-1">{step.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Analysis Details */}
      {status === 'running' && (
        <div className="p-3 bg-gray-50 rounded-lg">
          <div className="text-xs text-gray-600">
            <p className="font-medium mb-1">Processing Details:</p>
            <ul className="space-y-1">
              <li>• Using Google Earth Engine for geospatial analysis</li>
              <li>• Processing land cover and elevation data</li>
              <li>• Calculating optimal travel routes</li>
              <li>• May take 2-5 minutes for large countries</li>
            </ul>
          </div>
        </div>
      )}

      {/* Completion Status */}
      {status === 'completed' && (
        <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
          <div className="flex items-center space-x-2">
            <CheckCircle className="w-5 h-5 text-green-600" />
            <p className="text-sm font-medium text-green-800">
              Analysis completed successfully!
            </p>
          </div>
          <p className="text-xs text-green-600 mt-1">
            View results in the dashboard below
          </p>
        </div>
      )}

      {status === 'failed' && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-5 h-5 text-red-600" />
            <p className="text-sm font-medium text-red-800">
              Analysis failed
            </p>
          </div>
          <p className="text-xs text-red-600 mt-1">
            Try using demo mode or check your connection
          </p>
        </div>
      )}
    </div>
  );
};

export default ProgressTracker;