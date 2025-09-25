const axios = require('axios');

class LocationService {
  constructor() {
    this.nominatimBaseUrl = 'https://nominatim.openstreetmap.org';
    this.requestDelay = 1000; // 1 second delay between requests to respect rate limits
    this.lastRequestTime = 0;
  }

  // Add delay to respect Nominatim rate limits
  async respectRateLimit() {
    const now = Date.now();
    const timeSinceLastRequest = now - this.lastRequestTime;
    if (timeSinceLastRequest < this.requestDelay) {
      await new Promise(resolve => setTimeout(resolve, this.requestDelay - timeSinceLastRequest));
    }
    this.lastRequestTime = Date.now();
  }

  /**
   * Geocode an address to get latitude and longitude
   * @param {string} address - The address to geocode
   * @param {string} countryCode - Optional country code (e.g., 'CM' for Cameroon)
   * @returns {Promise<Object>} - Object with lat, lon, and display_name
   */
  async geocodeAddress(address, countryCode = 'CM') {
    try {
      await this.respectRateLimit();

      const params = {
        q: address,
        format: 'json',
        limit: 1,
        countrycodes: countryCode,
        addressdetails: 1
      };

      const response = await axios.get(`${this.nominatimBaseUrl}/search`, {
        params,
        headers: {
          'User-Agent': 'MboaGasBottleSpace/1.0'
        }
      });

      if (response.data && response.data.length > 0) {
        const result = response.data[0];
        return {
          latitude: parseFloat(result.lat),
          longitude: parseFloat(result.lon),
          displayName: result.display_name,
          address: result.address || {},
          boundingBox: result.boundingbox
        };
      }

      throw new Error('Address not found');
    } catch (error) {
      console.error('Geocoding error:', error.message);
      throw new Error(`Failed to geocode address: ${error.message}`);
    }
  }

  /**
   * Reverse geocode coordinates to get address
   * @param {number} latitude - Latitude coordinate
   * @param {number} longitude - Longitude coordinate
   * @returns {Promise<Object>} - Object with address information
   */
  async reverseGeocode(latitude, longitude) {
    try {
      await this.respectRateLimit();

      const params = {
        lat: latitude,
        lon: longitude,
        format: 'json',
        addressdetails: 1
      };

      const response = await axios.get(`${this.nominatimBaseUrl}/reverse`, {
        params,
        headers: {
          'User-Agent': 'MboaGasBottleSpace/1.0'
        }
      });

      if (response.data) {
        return {
          displayName: response.data.display_name,
          address: response.data.address || {},
          latitude: parseFloat(response.data.lat),
          longitude: parseFloat(response.data.lon)
        };
      }

      throw new Error('Location not found');
    } catch (error) {
      console.error('Reverse geocoding error:', error.message);
      throw new Error(`Failed to reverse geocode coordinates: ${error.message}`);
    }
  }

  /**
   * Calculate distance between two points using Haversine formula
   * @param {number} lat1 - First point latitude
   * @param {number} lon1 - First point longitude
   * @param {number} lat2 - Second point latitude
   * @param {number} lon2 - Second point longitude
   * @returns {number} - Distance in kilometers
   */
  calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // Earth's radius in kilometers
    const dLat = this.toRadians(lat2 - lat1);
    const dLon = this.toRadians(lon2 - lon1);
    
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(this.toRadians(lat1)) * Math.cos(this.toRadians(lat2)) *
              Math.sin(dLon / 2) * Math.sin(dLon / 2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  /**
   * Convert degrees to radians
   * @param {number} degrees - Degrees to convert
   * @returns {number} - Radians
   */
  toRadians(degrees) {
    return degrees * (Math.PI / 180);
  }

  /**
   * Get route between two points (simplified - returns straight line)
   * For production, you might want to integrate with OSRM or similar routing service
   * @param {number} startLat - Start latitude
   * @param {number} startLon - Start longitude
   * @param {number} endLat - End latitude
   * @param {number} endLon - End longitude
   * @returns {Object} - Route information
   */
  async getRoute(startLat, startLon, endLat, endLon) {
    try {
      // For now, return a simple straight line route
      // In production, you might want to use OSRM or similar service
      const distance = this.calculateDistance(startLat, startLon, endLat, endLon);
      
      return {
        distance: distance,
        duration: Math.round(distance * 3), // Rough estimate: 3 minutes per km
        coordinates: [
          { latitude: startLat, longitude: startLon },
          { latitude: endLat, longitude: endLon }
        ],
        instructions: [
          `Head towards destination (${distance.toFixed(2)} km)`
        ]
      };
    } catch (error) {
      console.error('Route calculation error:', error.message);
      throw new Error(`Failed to calculate route: ${error.message}`);
    }
  }

  /**
   * Validate coordinates
   * @param {number} latitude - Latitude to validate
   * @param {number} longitude - Longitude to validate
   * @returns {boolean} - True if coordinates are valid
   */
  validateCoordinates(latitude, longitude) {
    return (
      typeof latitude === 'number' &&
      typeof longitude === 'number' &&
      latitude >= -90 && latitude <= 90 &&
      longitude >= -180 && longitude <= 180
    );
  }

  /**
   * Get nearby delivery agents within specified radius
   * @param {number} latitude - Center latitude
   * @param {number} longitude - Center longitude
   * @param {number} radiusKm - Search radius in kilometers
   * @param {Array} agentLocations - Array of agent locations with {id, latitude, longitude}
   * @returns {Array} - Array of nearby agents with distance
   */
  getNearbyAgents(latitude, longitude, radiusKm, agentLocations) {
    return agentLocations
      .map(agent => ({
        ...agent,
        distance: this.calculateDistance(latitude, longitude, agent.latitude, agent.longitude)
      }))
      .filter(agent => agent.distance <= radiusKm)
      .sort((a, b) => a.distance - b.distance);
  }
}

module.exports = new LocationService();
