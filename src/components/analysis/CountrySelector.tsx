import React, { useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Globe, CheckCircle, Clock } from 'lucide-react';

import { accessmodAPI } from '../../services/api';
import { useAnalysisStore } from '../../stores/useAnalysisStore';

const CountrySelector: React.FC = () => {
  const {
    countries,
    selectedCountry,
    useDemoData,
    setCountries,
    setSelectedCountry,
    setFacilities,
    setUseDemoData,
    resetAnalysis
  } = useAnalysisStore();

  // Demo countries - memoized to prevent re-renders
  const demoCountries = useMemo(() => ({
    'Honduras': { iso3: 'HND', name: 'Honduras', id: 1 },
    'Japan': { iso3: 'JPN', name: 'Japan', id: 2 },
    'Mexico': { iso3: 'MEX', name: 'Mexico', id: 3 },
    'France': { iso3: 'FRA', name: 'France', id: 4 },
    'Rwanda': { iso3: 'RWA', name: 'Rwanda', id: 5 },
  }), []);

  // Fetch real countries from API
  const { data: countriesData, isLoading, error } = useQuery({
    queryKey: ['countries'],
    queryFn: accessmodAPI.getCountries,
    enabled: !useDemoData,
    staleTime: 10 * 60 * 1000, // 10 minutes
  });

  // Fetch facilities for selected country (when not using demo data)
  const { data: facilitiesData, isLoading: facilitiesLoading } = useQuery({
    queryKey: ['facilities', selectedCountry],
    queryFn: () => {
      if (!selectedCountry || !countries[selectedCountry]) return Promise.resolve({ facilities: [], count: 0, country_iso3: '' });
      return accessmodAPI.getFacilities(countries[selectedCountry].iso3);
    },
    enabled: !useDemoData && !!selectedCountry && !!countries[selectedCountry],
    staleTime: 10 * 60 * 1000, // 10 minutes
  });

  useEffect(() => {
    if (useDemoData) {
      setCountries(demoCountries);
    } else if (countriesData) {
      setCountries(countriesData.countries);
    }
  }, [useDemoData, countriesData, setCountries, demoCountries]);

  // Update facilities in store when facilitiesData changes
  useEffect(() => {
    if (facilitiesData && !useDemoData) {
      setFacilities(facilitiesData.facilities);
    } else if (useDemoData) {
      setFacilities([]); // Demo facilities are handled in the map component
    }
  }, [facilitiesData, useDemoData, setFacilities]);

  const handleCountryChange = (country: string) => {
    setSelectedCountry(country);
    resetAnalysis(); // Reset analysis when country changes
  };

  const handleDemoToggle = (useDemo: boolean) => {
    setUseDemoData(useDemo);
    setSelectedCountry(null);
    resetAnalysis();
  };

  const displayCountries = useDemoData ? demoCountries : countries;
  const countryNames = Object.keys(displayCountries).sort();

  return (
    <div className="space-y-4">
      {/* Demo Data Toggle */}
      <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
        <div className="flex items-center space-x-2">
          <Clock className="w-4 h-4 text-gray-600" />
          <span className="text-sm font-medium text-gray-700">Demo Mode</span>
        </div>
        <label className="relative inline-flex items-center cursor-pointer">
          <input
            type="checkbox"
            className="sr-only"
            checked={useDemoData}
            onChange={(e) => handleDemoToggle(e.target.checked)}
          />
          <div className={`w-11 h-6 rounded-full transition-colors ${
            useDemoData ? 'bg-primary-600' : 'bg-gray-300'
          }`}>
            <div className={`w-4 h-4 bg-white rounded-full shadow-md transition-transform transform ${
              useDemoData ? 'translate-x-6' : 'translate-x-1'
            } mt-1`} />
          </div>
        </label>
      </div>

      {/* Country Selection */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Select Country {useDemoData && '(Demo)'}
        </label>
        
        {!useDemoData && isLoading && (
          <div className="flex items-center justify-center py-4">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-600"></div>
            <span className="ml-2 text-sm text-gray-600">Loading countries...</span>
          </div>
        )}
        
        {!useDemoData && error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm text-red-600">Failed to load countries. Using demo mode.</p>
            <button
              onClick={() => handleDemoToggle(true)}
              className="mt-2 text-sm text-red-800 underline hover:no-underline"
            >
              Switch to Demo Mode
            </button>
          </div>
        )}
        
        <select
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
          value={selectedCountry || ''}
          onChange={(e) => handleCountryChange(e.target.value)}
          disabled={(!useDemoData && isLoading) || (!useDemoData && !!error)}
        >
          <option value="">Choose a country...</option>
          {countryNames.map((countryName) => (
            <option key={countryName} value={countryName}>
              {countryName} {useDemoData && '(Demo)'}
            </option>
          ))}
        </select>
      </div>

      {/* Selected Country Info */}
      {selectedCountry && displayCountries && displayCountries[selectedCountry] && (
        <div className="p-3 bg-primary-50 border border-primary-200 rounded-lg">
          <div className="flex items-start space-x-3">
            <Globe className="w-5 h-5 text-primary-600 mt-0.5" />
            <div className="flex-1">
              <h4 className="font-medium text-primary-900">{selectedCountry}</h4>
              <p className="text-sm text-primary-700">
                ISO3: {displayCountries[selectedCountry]?.iso3}
              </p>
              {useDemoData ? (
                <div className="flex items-center space-x-1 mt-1">
                  <CheckCircle className="w-3 h-3 text-green-500" />
                  <span className="text-xs text-green-600">Demo data available</span>
                </div>
              ) : facilitiesLoading ? (
                <div className="flex items-center space-x-1 mt-1">
                  <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-blue-500"></div>
                  <span className="text-xs text-blue-600">Loading facilities...</span>
                </div>
              ) : (
                <div className="flex items-center space-x-1 mt-1">
                  <CheckCircle className="w-3 h-3 text-green-500" />
                  <span className="text-xs text-green-600">Facilities loaded</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Info about data sources */}
      <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
        <div className="text-sm text-blue-800">
          <p className="font-medium mb-1">Data Sources:</p>
          <ul className="text-xs space-y-1">
            <li>• Health facilities: IFRC GO Platform</li>
            <li>• Geographic data: Google Earth Engine</li>
            <li>• Demo mode: Simulated data for testing</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default CountrySelector;