"""
IFRC Data API Interface - Adapted for FastAPI backend
"""

import httpx
from typing import Dict, List, Optional
from loguru import logger


class IFRCDataAPI:
    """Interface for IFRC GO Platform API with async support"""
    
    def __init__(self):
        self.base_url = "https://goadmin.ifrc.org/api/v2"
        self._countries_cache = None
        self.headers = {
            'User-Agent': 'AccessMod-React/1.0'
        }
        
    async def get_countries_with_facilities(self) -> Dict:
        """Get list of countries that have local units/facilities (async)"""
        if self._countries_cache is not None:
            return self._countries_cache
            
        try:
            async with httpx.AsyncClient() as client:
                response = await client.get(
                    f"{self.base_url}/public-local-units/",
                    params={'limit': 5000},
                    headers=self.headers,
                    timeout=30.0
                )
                
                if response.status_code == 200:
                    data = response.json()
                    countries = {}
                    
                    for unit in data.get('results', []):
                        country_details = unit.get('country_details', {})
                        
                        if country_details:
                            country_name = country_details.get('name')
                            country_iso3 = country_details.get('iso3')
                            country_id = country_details.get('id')
                            
                            if country_name and country_iso3 and country_id:
                                countries[country_name] = {
                                    'iso3': country_iso3,
                                    'name': country_name,
                                    'id': country_id
                                }
                    
                    self._countries_cache = countries
                    logger.info(f"Found {len(countries)} countries with IFRC facilities")
                    return countries
                else:
                    logger.error(f"Failed to fetch countries: {response.status_code}")
                    return {}
                    
        except Exception as e:
            logger.error(f"Error fetching countries: {e}")
            return {}

    async def get_local_units_by_country(self, country_iso3: str, health_only: bool = True) -> List[Dict]:
        """Get facilities efficiently with smart pagination (async)"""
        try:
            logger.info(f"Fetching facilities for {country_iso3}...")
            
            url = f"{self.base_url}/public-local-units/"
            all_units = []
            offset = 0
            limit = 1000
            max_pages = 100
            
            async with httpx.AsyncClient() as client:
                for page in range(max_pages):
                    params = {'limit': limit, 'offset': offset}
                    if health_only:
                        params['type'] = 2
                    
                    response = await client.get(
                        url, 
                        params=params, 
                        headers=self.headers,
                        timeout=45.0
                    )
                    
                    if response.status_code == 200:
                        data = response.json()
                        results = data.get('results', [])
                        
                        if not results:
                            break
                        
                        country_facilities = []
                        for unit in results:
                            try:
                                unit_country_details = unit.get('country_details', {})
                                unit_country_iso3 = unit_country_details.get('iso3')
                                
                                if unit_country_iso3 != country_iso3:
                                    continue
                                
                                location_geojson = unit.get('location_geojson')
                                if not location_geojson or 'coordinates' not in location_geojson:
                                    continue
                                    
                                coords = location_geojson['coordinates']
                                if len(coords) != 2:
                                    continue
                                    
                                longitude, latitude = coords
                                
                                if (latitude is None or longitude is None or 
                                    abs(latitude) > 90 or abs(longitude) > 180):
                                    continue
                                
                                type_details = unit.get('type_details', {})
                                type_code = type_details.get('code')
                
                                if health_only and type_code != 2:
                                    continue
                                
                                # Extract health facility details
                                health_details = unit.get('health_details', {})
                                facility_type_details = health_details.get('health_facility_type_details', {})
                                    
                                unit_data = {
                                    'id': unit.get('id'),
                                    'name': unit.get('local_branch_name') or unit.get('english_branch_name', 'Unknown'),
                                    'type_code': type_code,
                                    'type_name': self._get_unit_type(type_code),
                                    'latitude': float(latitude),
                                    'longitude': float(longitude),
                                    'address': unit.get('address_en') or unit.get('address_loc', ''),
                                    'validated': unit.get('validated', False),
                                    # Additional facility details
                                    'health_facility_type': facility_type_details.get('name', 'Unknown'),
                                    'health_facility_code': facility_type_details.get('code'),
                                    'facility_image_url': facility_type_details.get('image_url', ''),
                                    'country_name': unit_country_details.get('name', ''),
                                    'country_id': unit_country_details.get('id')
                                }
                                
                                country_facilities.append(unit_data)
                                
                            except Exception:
                                continue
                        
                        all_units.extend(country_facilities)
                        
                        if len(country_facilities) == 0:
                            break
                        
                        offset += limit
                    else:
                        logger.error(f"API error: {response.status_code}")
                        break
                
                logger.info(f"Found total of {len(all_units)} facilities in {country_iso3}")
                return all_units
                
        except Exception as e:
            logger.error(f"Error fetching units for {country_iso3}: {e}")
            return []
    
    def _get_unit_type(self, type_code) -> str:
        """Convert type code to human readable format"""
        if type_code is None:
            return "Unknown"
            
        type_mapping = {
            1: "Administrative", 2: "Health Care", 3: "Emergency Response",
            5: "Training and Education", 6: "Other"
        }
        return type_mapping.get(int(type_code), f"Type {type_code}")