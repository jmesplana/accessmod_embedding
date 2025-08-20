import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, GeoJSON, LayersControl } from 'react-leaflet';
import { Icon, LatLngBounds } from 'leaflet';
import { MapPin, Navigation, Building2, Car, Clock, Users, Layers } from 'lucide-react';

import { useAnalysisStore } from '../../stores/useAnalysisStore';
import { HealthFacility } from '../../../shared/types';

// Inject CSS for IFRC facility icons and clusters
const facilityIconStyles = `
  .facility-ifrc-icon {
    filter: drop-shadow(0 2px 4px rgba(0,0,0,0.3));
  }
  
  .facility-custom-icon {
    border-radius: 4px;
    border: 2px solid #ffffff;
    box-shadow: 0 2px 8px rgba(0,0,0,0.3);
    background-color: #ffffff;
    padding: 2px;
  }
  
  /* IFRC Red cluster styling */
  .marker-cluster-ifrc {
    background: rgba(220, 38, 38, 0.9) !important;
    border: 2px solid #ffffff !important;
    box-shadow: 0 4px 12px rgba(220, 38, 38, 0.4) !important;
    border-radius: 20px !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
  }
  
  .marker-cluster-ifrc div {
    background: transparent !important;
    border-radius: 50% !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    width: 100% !important;
    height: 100% !important;
  }
`;

// AccessMod5-style travel time color scheme
const TRAVEL_TIME_COLORS = {
  '0-15': '#00ff00',    // Green: Excellent access (0-15 min)
  '15-30': '#7fff00',   // Yellow-green: Good access (15-30 min)
  '30-60': '#ffff00',   // Yellow: Moderate access (30-60 min)
  '60-90': '#ffa500',   // Orange: Poor access (60-90 min)
  '90-120': '#ff6600',  // Red-orange: Very poor access (90-120 min)
  '120+': '#ff0000',    // Red: No practical access (120+ min)
  'unreachable': '#800080' // Purple: Unreachable areas
};

// Population density color scheme (WorldPop style)
const POPULATION_COLORS = {
  'very-low': 'rgba(255, 255, 178, 0.3)',    // Very light yellow
  'low': 'rgba(254, 217, 118, 0.5)',         // Light orange
  'medium': 'rgba(254, 178, 76, 0.6)',       // Orange
  'high': 'rgba(253, 141, 60, 0.7)',         // Dark orange
  'very-high': 'rgba(227, 26, 28, 0.8)',     // Red
  'extreme': 'rgba(177, 0, 38, 0.9)'         // Dark red
};

// Add styles to document head if not already added
if (typeof document !== 'undefined' && !document.getElementById('facility-icon-styles')) {
  const styleSheet = document.createElement('style');
  styleSheet.type = 'text/css';
  styleSheet.id = 'facility-icon-styles';
  styleSheet.innerText = facilityIconStyles;
  document.head.appendChild(styleSheet);
}

// Fix for default markers in React Leaflet
delete (Icon.Default.prototype as any)._getIconUrl;
Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Function to create facility icon based on facility data
const createFacilityIcon = (facility: HealthFacility): Icon => {
  // IFRC Red color markers for all facilities
  const iconUrl = 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png';

  return new Icon({
    iconUrl: iconUrl,
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41],
    className: 'facility-ifrc-icon'
  });
};

// Country coordinates for initial map positioning
const COUNTRY_COORDINATES: Record<string, [number, number]> = {
  'Honduras': [14.0, -87.0],
  'Japan': [36.0, 138.0],
  'Mexico': [23.0, -102.0],
  'France': [46.0, 2.0],
  'Rwanda': [-2.0, 30.0],
  'Afghanistan': [33.0, 65.0],
  'Bangladesh': [24.0, 90.0],
  'Somalia': [5.0, 46.0],
  'Philippines': [13.0, 122.0],
  'Kenya': [-1.0, 38.0],
};

// Function to get travel time color based on minutes
const getTravelTimeColor = (minutes: number): string => {
  if (minutes <= 15) return TRAVEL_TIME_COLORS['0-15'];
  if (minutes <= 30) return TRAVEL_TIME_COLORS['15-30'];
  if (minutes <= 60) return TRAVEL_TIME_COLORS['30-60'];
  if (minutes <= 90) return TRAVEL_TIME_COLORS['60-90'];
  if (minutes <= 120) return TRAVEL_TIME_COLORS['90-120'];
  return TRAVEL_TIME_COLORS['120+'];
};

// Function to get population density color based on density value
const getPopulationColor = (density: number): string => {
  if (density <= 10) return POPULATION_COLORS['very-low'];
  if (density <= 50) return POPULATION_COLORS['low'];
  if (density <= 100) return POPULATION_COLORS['medium'];
  if (density <= 300) return POPULATION_COLORS['high'];
  if (density <= 1000) return POPULATION_COLORS['very-high'];
  return POPULATION_COLORS['extreme'];
};

// Transportation speed constants (km/h)
const TRANSPORTATION_SPEEDS = {
  car: {
    motorway: 80,
    trunk: 70,
    primary: 60,
    secondary: 50,
    tertiary: 40,
    residential: 30,
    unclassified: 25
  },
  bicycle: {
    motorway: 0,   // No bicycles on motorways
    trunk: 0,      // No bicycles on trunks
    primary: 20,
    secondary: 18,
    tertiary: 15,
    residential: 12,
    unclassified: 10,
    cycleway: 25
  },
  walking: {
    motorway: 0,   // No walking on motorways
    trunk: 0,      // No walking on trunks  
    primary: 4,
    secondary: 4,
    tertiary: 4,
    residential: 4,
    unclassified: 4,
    footway: 5,
    path: 3
  }
};

// Create isochrone circles around facilities
const createIsochrones = (facilities: any[], timeIntervals: number[], transportMode: string) => {
  const features: any[] = [];
  
  facilities.forEach(facility => {
    timeIntervals.forEach(timeMinutes => {
      // Rough distance calculation based on transportation mode
      let avgSpeed = 0;
      switch (transportMode) {
        case 'car': avgSpeed = 50; break;      // 50 km/h average for car
        case 'bicycle': avgSpeed = 15; break;  // 15 km/h average for bicycle  
        case 'walking': avgSpeed = 4; break;   // 4 km/h average for walking
      }
      
      const distanceKm = (timeMinutes / 60) * avgSpeed;
      const radiusDegrees = distanceKm / 111; // Rough conversion: 1 degree ≈ 111 km
      
      // Create circle polygon (simplified)
      const numPoints = 32;
      const coordinates = [];
      for (let i = 0; i <= numPoints; i++) {
        const angle = (i * 2 * Math.PI) / numPoints;
        const lat = facility.latitude + Math.sin(angle) * radiusDegrees;
        const lng = facility.longitude + Math.cos(angle) * radiusDegrees * Math.cos(facility.latitude * Math.PI / 180);
        coordinates.push([lng, lat]);
      }
      
      features.push({
        type: 'Feature',
        properties: {
          facility_id: facility.id,
          facility_name: facility.name,
          travel_time: timeMinutes,
          transport_mode: transportMode,
          color: getTravelTimeColor(timeMinutes),
          description: `${timeMinutes}-min ${transportMode} access from ${facility.name}`
        },
        geometry: {
          type: 'Polygon',
          coordinates: [coordinates]
        }
      });
    });
  });
  
  return {
    type: 'FeatureCollection',
    features: features
  };
};

// Fetch real road network from Overpass API (OpenStreetMap)
const fetchRoadNetwork = async (bounds: [number, number, number, number]) => {
  const [south, west, north, east] = bounds;
  
  // Overpass API query for roads
  const query = `
    [out:json][timeout:25];
    (
      way["highway"~"^(motorway|trunk|primary|secondary|tertiary|residential|unclassified)$"](${south},${west},${north},${east});
    );
    out geom;
  `;
  
  try {
    const response = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      body: query,
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    });
    
    const data = await response.json();
    
    // Convert Overpass data to GeoJSON
    const features = data.elements
      .filter((element: any) => element.type === 'way' && element.geometry)
      .map((way: any) => ({
        type: 'Feature',
        properties: {
          highway: way.tags?.highway || 'unclassified',
          name: way.tags?.name || 'Unnamed road',
          way_id: way.id
        },
        geometry: {
          type: 'LineString',
          coordinates: way.geometry.map((node: any) => [node.lon, node.lat])
        }
      }));
    
    return {
      type: 'FeatureCollection',
      features: features
    };
  } catch (error) {
    console.error('Error fetching road network:', error);
    return null;
  }
};

// Calculate travel time and color roads based on distance to nearest facility
const colorRoadsByAccessibility = (roadNetwork: any, facilities: any[], transportMode: string) => {
  if (!roadNetwork || !facilities.length) return roadNetwork;
  
  const coloredFeatures = roadNetwork.features.map((road: any) => {
    // Get road midpoint
    const coords = road.geometry.coordinates;
    const midIndex = Math.floor(coords.length / 2);
    const [roadLon, roadLat] = coords[midIndex];
    
    // Find nearest facility
    let minDistance = Infinity;
    let nearestFacility: HealthFacility | null = null;
    
    facilities.forEach(facility => {
      const distance = Math.sqrt(
        Math.pow((roadLat - facility.latitude) * 111, 2) + 
        Math.pow((roadLon - facility.longitude) * 111 * Math.cos(roadLat * Math.PI / 180), 2)
      );
      if (distance < minDistance) {
        minDistance = distance;
        nearestFacility = facility;
      }
    });
    
    // Calculate travel time based on road type and distance
    const roadType = road.properties.highway;
    const speeds = TRANSPORTATION_SPEEDS[transportMode as keyof typeof TRANSPORTATION_SPEEDS];
    const speed = (speeds as any)[roadType] || (speeds as any).unclassified || 25;
    
    // If speed is 0 (not allowed on this road type), mark as inaccessible
    if (speed === 0) {
      return {
        ...road,
        properties: {
          ...road.properties,
          travel_time: 999,
          color: '#888888', // Gray for inaccessible roads
          nearest_facility: null,
          accessible: false
        }
      };
    }
    
    const travelTimeMinutes = (minDistance / speed) * 60;
    
    return {
      ...road,
      properties: {
        ...road.properties,
        travel_time: travelTimeMinutes,
        color: getTravelTimeColor(travelTimeMinutes),
        nearest_facility: (nearestFacility as HealthFacility | null)?.name || 'Unknown',
        distance_km: minDistance,
        accessible: true
      }
    };
  });
  
  return {
    type: 'FeatureCollection',
    features: coloredFeatures
  };
};


// Component to handle map updates
const MapUpdater: React.FC<{ facilities: HealthFacility[], selectedCountry: string | null }> = ({ 
  facilities, 
  selectedCountry 
}) => {
  const map = useMap();
  
  useEffect(() => {
    if (facilities.length > 0) {
      // Auto-fit to facilities
      const bounds = new LatLngBounds(
        facilities.map(f => [f.latitude, f.longitude])
      );
      map.fitBounds(bounds, { padding: [20, 20] });
    } else if (selectedCountry && COUNTRY_COORDINATES[selectedCountry]) {
      // Center on country
      const coords = COUNTRY_COORDINATES[selectedCountry];
      map.setView(coords, 7);
    }
  }, [facilities, selectedCountry, map]);
  
  return null;
};

const InteractiveMap: React.FC = () => {
  const { 
    selectedCountry, 
    facilities, 
    useDemoData,
    parameters,
    results
  } = useAnalysisStore();
  
  const [displayFacilities, setDisplayFacilities] = useState<HealthFacility[]>([]);
  const [analysisLayers, setAnalysisLayers] = useState<any>(null);
  
  // Generate demo facilities for selected country
  useEffect(() => {
    if (useDemoData && selectedCountry) {
      const coords = COUNTRY_COORDINATES[selectedCountry];
      if (coords) {
        const demoFacilities: HealthFacility[] = [
          {
            id: 1,
            name: `Hospital Central - ${selectedCountry}`,
            type_name: 'Health Care',
            latitude: coords[0] + 0.1,
            longitude: coords[1] + 0.2,
            address: `Main Hospital District, ${selectedCountry}`,
            validated: true,
            health_facility_type: 'Primary Health Care Center',
            facility_image_url: '',
            country_name: selectedCountry,
          },
          {
            id: 2,
            name: `Health Center North - ${selectedCountry}`,
            type_name: 'Health Care',
            latitude: coords[0],
            longitude: coords[1] + 0.1,
            address: `Northern District, ${selectedCountry}`,
            validated: true,
            health_facility_type: 'Primary Health Care Center',
            facility_image_url: '',
            country_name: selectedCountry,
          },
          {
            id: 3,
            name: `Emergency Station - ${selectedCountry}`,
            type_name: 'Health Care',
            latitude: coords[0] - 0.1,
            longitude: coords[1],
            address: `Emergency District, ${selectedCountry}`,
            validated: true,
            health_facility_type: 'Ambulance Station',
            facility_image_url: '',
            country_name: selectedCountry,
          },
        ];
        setDisplayFacilities(demoFacilities);
      }
    } else {
      setDisplayFacilities(facilities);
    }
  }, [useDemoData, selectedCountry, facilities]);
  
  // Generate analysis layers when show_map_layers is enabled
  useEffect(() => {
    let cancelled = false;
    
    const generateLayers = async () => {
      // Simplified for embedding app - disable complex map layers for now
      // Focus on facility markers and basic country display
      if (!cancelled) setAnalysisLayers(null);
    };
    
    generateLayers();
    
    return () => {
      cancelled = true;
    };
  }, [
    selectedCountry, 
    parameters.max_time_minutes, 
    displayFacilities,
    results
  ]);
  
  // Default center
  const defaultCenter: [number, number] = selectedCountry && COUNTRY_COORDINATES[selectedCountry] 
    ? COUNTRY_COORDINATES[selectedCountry]
    : [14.0, -87.0]; // Honduras default
  
  if (!selectedCountry) {
    return (
      <div className="h-96 flex items-center justify-center bg-gray-100 rounded-lg">
        <div className="text-center">
          <MapPin className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Select a Country</h3>
          <p className="text-gray-600">Choose a country from the sidebar to view the interactive map</p>
        </div>
      </div>
    );
  }
  
  return (
    <div className="h-96 relative">
      <MapContainer
        center={defaultCenter}
        zoom={7}
        className="h-full w-full rounded-b-lg"
      >
        <LayersControl position="topright">
          <LayersControl.BaseLayer checked name="OpenStreetMap">
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
          </LayersControl.BaseLayer>
          
          <LayersControl.BaseLayer name="Satellite">
            <TileLayer
              attribution='&copy; <a href="https://www.esri.com/">Esri</a>'
              url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
            />
          </LayersControl.BaseLayer>
          
          {/* Analysis Layers */}
          {analysisLayers && (
            <>
              <LayersControl.Overlay checked name="🚑 Health Facilities">
                <>
                  {displayFacilities.map((facility) => (
                    <Marker
                      key={facility.id}
                      position={[facility.latitude, facility.longitude]}
                      icon={createFacilityIcon(facility)}
                    >
                      <Popup>
                        <div className="p-3 max-w-sm">
                          <div className="flex items-start space-x-3 mb-2">
                            {facility.facility_image_url && (
                              <img 
                                src={facility.facility_image_url} 
                                alt={facility.health_facility_type}
                                className="w-8 h-8 rounded border"
                                onError={(e) => {
                                  (e.target as HTMLImageElement).style.display = 'none';
                                }}
                              />
                            )}
                            <div className="flex-1">
                              <h3 className="font-semibold text-gray-900 mb-1">{facility.name}</h3>
                              <div className="space-y-1 text-sm text-gray-600">
                                <p><span className="font-medium">Type:</span> {facility.health_facility_type}</p>
                                <p><span className="font-medium">Address:</span> {facility.address}</p>
                                <p><span className="font-medium">Coordinates:</span> {facility.latitude.toFixed(4)}, {facility.longitude.toFixed(4)}</p>
                                {facility.validated && (
                                  <div className="flex items-center space-x-1 mt-2">
                                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                                    <span className="text-xs text-green-600">Validated by IFRC</span>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </Popup>
                    </Marker>
                  ))}
                </>
              </LayersControl.Overlay>
              
              {analysisLayers.accessibility_zones && (
                <LayersControl.Overlay checked name="🕐 Travel Time Zones">
                  <GeoJSON
                    data={analysisLayers.accessibility_zones}
                    style={(feature) => ({
                      fillColor: feature?.properties.color,
                      weight: 2,
                      opacity: 1,
                      color: 'white',
                      dashArray: '3',
                      fillOpacity: 0.4
                    })}
                    onEachFeature={(feature, layer) => {
                      if (feature.properties && feature.properties.description) {
                        layer.bindPopup(`
                          <div class="p-2">
                            <div class="flex items-center space-x-2 mb-2">
                              <div class="w-4 h-4 rounded" style="background-color: ${feature.properties.color}"></div>
                              <strong>${feature.properties.description}</strong>
                            </div>
                            <p class="text-sm text-gray-600">Travel time: ${feature.properties.travel_time} minutes</p>
                          </div>
                        `);
                      }
                    }}
                  />
                </LayersControl.Overlay>
              )}
              
              {analysisLayers.road_network && (
                <LayersControl.Overlay name="🛣️ Road Network">
                  <GeoJSON
                    data={analysisLayers.road_network}
                    style={(feature) => {
                      const props = feature?.properties;
                      return {
                        color: props?.accessible ? props.color : '#888888',
                        weight: props?.highway === 'motorway' || props?.highway === 'trunk' ? 6 : 
                               props?.highway === 'primary' ? 5 : 
                               props?.highway === 'secondary' ? 4 : 3,
                        opacity: props?.accessible ? 0.8 : 0.4,
                        dashArray: props?.accessible ? undefined : '5, 5'
                      };
                    }}
                    onEachFeature={(feature, layer) => {
                      if (feature.properties) {
                        const props = feature.properties;
                        const accessible = props.accessible ? 'Yes' : 'No';
                        const transportIcon = '🚶'; // Default to walking for embedding analysis
                        
                        layer.bindPopup(`
                          <div class="p-3 max-w-sm">
                            <div class="flex items-center space-x-2 mb-2">
                              <strong>${props.name || 'Unnamed road'}</strong>
                            </div>
                            <div class="space-y-1 text-sm">
                              <div class="flex justify-between">
                                <span>Road type:</span>
                                <span class="font-medium">${props.highway}</span>
                              </div>
                              <div class="flex justify-between">
                                <span>Accessible by walking:</span>
                                <span class="font-medium ${props.accessible ? 'text-green-600' : 'text-red-600'}">${accessible}</span>
                              </div>
                              ${props.accessible ? `
                                <div class="flex justify-between">
                                  <span>Travel time to nearest facility:</span>
                                  <span class="font-medium">${Math.round(props.travel_time)} min</span>
                                </div>
                                <div class="flex justify-between">
                                  <span>Nearest facility:</span>
                                  <span class="font-medium">${props.nearest_facility}</span>
                                </div>
                                <div class="flex justify-between">
                                  <span>Distance:</span>
                                  <span class="font-medium">${props.distance_km?.toFixed(1)} km</span>
                                </div>
                              ` : ''}
                            </div>
                            <div class="flex items-center space-x-2 mt-2 pt-2 border-t border-gray-200">
                              <span>${transportIcon}</span>
                              <div class="w-4 h-4 rounded" style="background-color: ${props.color}"></div>
                              <span class="text-xs text-gray-600">
                                ${props.accessible ? 'Access level indicator' : 'Not accessible'}
                              </span>
                            </div>
                          </div>
                        `);
                      }
                    }}
                  />
                </LayersControl.Overlay>
              )}
              
              {analysisLayers.population_density && (
                <LayersControl.Overlay name="👥 Population Density">
                  <GeoJSON
                    data={analysisLayers.population_density}
                    style={(feature) => ({
                      fillColor: feature?.properties.color,
                      weight: 1,
                      opacity: 1,
                      color: '#666',
                      fillOpacity: 0.7
                    })}
                    onEachFeature={(feature, layer) => {
                      if (feature.properties) {
                        layer.bindPopup(`
                          <div class="p-2">
                            <div class="flex items-center space-x-2 mb-2">
                              <Users class="w-4 h-4" />
                              <strong>${feature.properties.description}</strong>
                            </div>
                            <p class="text-sm text-gray-600">~${feature.properties.density} people per km²</p>
                          </div>
                        `);
                      }
                    }}
                  />
                </LayersControl.Overlay>
              )}
            </>
          )}
          
          {/* Default facility markers when layers are disabled */}
          {!analysisLayers && displayFacilities.map((facility) => (
            <Marker
              key={facility.id}
              position={[facility.latitude, facility.longitude]}
              icon={createFacilityIcon(facility)}
            >
              <Popup>
                <div className="p-3 max-w-sm">
                  <div className="flex items-start space-x-3 mb-2">
                    {facility.facility_image_url && (
                      <img 
                        src={facility.facility_image_url} 
                        alt={facility.health_facility_type}
                        className="w-8 h-8 rounded border"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = 'none';
                        }}
                      />
                    )}
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900 mb-1">{facility.name}</h3>
                      <div className="space-y-1 text-sm text-gray-600">
                        <p><span className="font-medium">Type:</span> {facility.health_facility_type}</p>
                        <p><span className="font-medium">Address:</span> {facility.address}</p>
                        <p><span className="font-medium">Coordinates:</span> {facility.latitude.toFixed(4)}, {facility.longitude.toFixed(4)}</p>
                        {facility.validated && (
                          <div className="flex items-center space-x-1 mt-2">
                            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                            <span className="text-xs text-green-600">Validated by IFRC</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </Popup>
            </Marker>
          ))}
        </LayersControl>
        
        {/* Map updater */}
        <MapUpdater facilities={displayFacilities} selectedCountry={selectedCountry} />
      </MapContainer>
      
      {/* Map info overlay */}
      <div className="absolute top-4 right-4 bg-white bg-opacity-90 rounded-lg p-3 shadow-lg">
        <div className="flex items-center space-x-2 text-sm">
          <Navigation className="w-4 h-4 text-primary-600" />
          <div>
            <p className="font-medium text-gray-900">{selectedCountry}</p>
            <p className="text-gray-600">{displayFacilities.length} facilities</p>
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="absolute bottom-4 left-4 bg-white bg-opacity-95 rounded-lg p-4 shadow-lg max-w-sm">
        <h4 className="text-sm font-semibold text-gray-800 mb-3 flex items-center">
          {analysisLayers ? (
            <>
              <Layers className="w-4 h-4 text-blue-600 mr-2" />
              AccessMod Analysis Legend
            </>
          ) : (
            <>
              <MapPin className="w-4 h-4 text-red-600 mr-2" />
              Health Facilities Legend
            </>
          )}
        </h4>
        
        {analysisLayers ? (
          <div className="space-y-3">
            {/* Travel Time Zones Legend */}
            <div>
              <div className="text-xs font-medium text-gray-700 mb-2 flex items-center">
                <Clock className="w-3 h-3 mr-1" />
                Travel Time Zones
              </div>
              <div className="grid grid-cols-2 gap-1 text-xs">
                <div className="flex items-center space-x-1">
                  <div className="w-3 h-3 rounded" style={{backgroundColor: TRAVEL_TIME_COLORS['0-15']}}></div>
                  <span>0-15 min</span>
                </div>
                <div className="flex items-center space-x-1">
                  <div className="w-3 h-3 rounded" style={{backgroundColor: TRAVEL_TIME_COLORS['15-30']}}></div>
                  <span>15-30 min</span>
                </div>
                <div className="flex items-center space-x-1">
                  <div className="w-3 h-3 rounded" style={{backgroundColor: TRAVEL_TIME_COLORS['30-60']}}></div>
                  <span>30-60 min</span>
                </div>
                <div className="flex items-center space-x-1">
                  <div className="w-3 h-3 rounded" style={{backgroundColor: TRAVEL_TIME_COLORS['120+']}}></div>
                  <span>60+ min</span>
                </div>
              </div>
            </div>
            
            {/* Population Density Legend */}
            <div>
              <div className="text-xs font-medium text-gray-700 mb-2 flex items-center">
                <Users className="w-3 h-3 mr-1" />
                Population Density
              </div>
              <div className="flex space-x-1">
                <div className="w-3 h-3 rounded" style={{backgroundColor: POPULATION_COLORS['low']}}></div>
                <div className="w-3 h-3 rounded" style={{backgroundColor: POPULATION_COLORS['medium']}}></div>
                <div className="w-3 h-3 rounded" style={{backgroundColor: POPULATION_COLORS['high']}}></div>
                <div className="w-3 h-3 rounded" style={{backgroundColor: POPULATION_COLORS['very-high']}}></div>
                <span className="text-xs text-gray-600 ml-1">Low → High</span>
              </div>
            </div>
            
            {/* Facilities */}
            <div className="pt-2 border-t border-gray-200">
              <div className="flex items-center space-x-2 text-xs">
                <div className="w-3 h-3 bg-red-600 rounded-full border border-white shadow-sm"></div>
                <span className="text-gray-700">Health Facilities</span>
                <div className="w-2 h-2 bg-green-500 rounded-full ml-2"></div>
                <span className="text-gray-500">IFRC Validated</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="space-y-2 text-xs">
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-red-600 rounded-full border border-white shadow-sm"></div>
                <span className="text-gray-700">Health Care Centers</span>
              </div>
              <div className="flex items-center space-x-2">
                <Building2 className="w-3 h-3 text-red-600" />
                <span className="text-gray-700">Hospitals & Clinics</span>
              </div>
              <div className="flex items-center space-x-2">
                <Car className="w-3 h-3 text-red-600" />
                <span className="text-gray-700">Emergency Services</span>
              </div>
            </div>
            <div className="pt-2 border-t border-gray-200">
              <div className="flex items-center space-x-1 text-xs text-gray-500">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span>IFRC Validated</span>
              </div>
            </div>
          </div>
        )}
        
        {!analysisLayers && (
          <div className="mt-3 pt-2 border-t border-gray-200 text-xs text-gray-500">
            💡 Run analysis to see embedding-based insights
          </div>
        )}
      </div>
    </div>
  );
};

export default InteractiveMap;