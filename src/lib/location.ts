/**
 * Location utilities for distance calculation and supplier matching
 */

export interface Location {
  latitude: number
  longitude: number
}

export interface SupplierWithDistance {
  id: string
  companyName: string
  brandId: string | null
  latitude: number | null
  longitude: number | null
  distance: number // in kilometers
}

/**
 * Calculate distance between two coordinates using Haversine formula
 * @param lat1 Latitude of point 1
 * @param lon1 Longitude of point 1
 * @param lat2 Latitude of point 2
 * @param lon2 Longitude of point 2
 * @returns Distance in kilometers
 */
export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371 // Radius of the Earth in kilometers
  const dLat = toRadians(lat2 - lat1)
  const dLon = toRadians(lon2 - lon1)
  
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2)
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  const distance = R * c
  
  return Math.round(distance * 10) / 10 // Round to 1 decimal place
}

function toRadians(degrees: number): number {
  return degrees * (Math.PI / 180)
}

/**
 * Calculate delivery fee based on distance
 * @param distance Distance in kilometers
 * @param orderTotal Total order amount in FCFA
 * @returns Delivery fee in FCFA
 */
export function calculateDeliveryFee(distance: number, orderTotal: number): number {
  // Free delivery for orders over 50,000 FCFA
  if (orderTotal >= 50000) {
    return 0
  }
  
  // Base fee
  let fee = 2500
  
  // Distance-based pricing
  if (distance > 10) {
    fee += Math.ceil((distance - 10) / 5) * 1000 // +1000 FCFA per 5km after 10km
  }
  
  // Cap at 10,000 FCFA
  return Math.min(fee, 10000)
}

/**
 * Get city coordinates for major Cameroon cities
 */
export const CITY_COORDINATES: Record<string, Location> = {
  'Douala': { latitude: 4.0511, longitude: 9.7679 },
  'Yaoundé': { latitude: 3.8480, longitude: 11.5021 },
  'Bamenda': { latitude: 5.9631, longitude: 10.1591 },
  'Garoua': { latitude: 9.3012, longitude: 13.3964 },
  'Bafoussam': { latitude: 5.4781, longitude: 10.4178 },
  'Limbe': { latitude: 4.0167, longitude: 9.2000 },
  'Kribi': { latitude: 2.9333, longitude: 9.9167 }
}

/**
 * Get coordinates for a city
 * @param city City name
 * @returns Location or null if city not found
 */
export function getCityCoordinates(city: string): Location | null {
  return CITY_COORDINATES[city] || null
}

/**
 * Rank suppliers by distance from client location
 * @param clientLocation Client's location
 * @param suppliers List of suppliers with their locations
 * @returns Suppliers sorted by distance (nearest first)
 */
export function rankSuppliersByDistance(
  clientLocation: Location,
  suppliers: Array<{
    id: string
    companyName: string
    brandId: string | null
    latitude: number | null
    longitude: number | null
  }>
): SupplierWithDistance[] {
  return suppliers
    .filter(s => s.latitude !== null && s.longitude !== null)
    .map(supplier => ({
      ...supplier,
      distance: calculateDistance(
        clientLocation.latitude,
        clientLocation.longitude,
        supplier.latitude!,
        supplier.longitude!
      )
    }))
    .sort((a, b) => a.distance - b.distance)
}

/**
 * Find nearest supplier with product in stock
 * @param clientLocation Client's location
 * @param suppliers List of suppliers with stock info
 * @returns Nearest supplier or null
 */
export function findNearestSupplierWithStock(
  clientLocation: Location,
  suppliers: Array<{
    id: string
    companyName: string
    brandId: string | null
    latitude: number | null
    longitude: number | null
    hasStock: boolean
  }>
): SupplierWithDistance | null {
  const suppliersWithStock = suppliers.filter(s => s.hasStock)
  const ranked = rankSuppliersByDistance(clientLocation, suppliersWithStock)
  return ranked[0] || null
}

/**
 * Estimate delivery time based on distance
 * @param distance Distance in kilometers
 * @returns Estimated delivery time in minutes
 */
export function estimateDeliveryTime(distance: number): number {
  // Base time: 30 minutes
  // Additional time: 5 minutes per km
  const baseTime = 30
  const additionalTime = distance * 5
  return Math.ceil(baseTime + additionalTime)
}

/**
 * Format distance for display
 * @param distance Distance in kilometers
 * @returns Formatted string
 */
export function formatDistance(distance: number): string {
  if (distance < 1) {
    return `${Math.round(distance * 1000)}m`
  }
  return `${distance.toFixed(1)}km`
}

/**
 * Format delivery time for display
 * @param minutes Time in minutes
 * @returns Formatted string
 */
export function formatDeliveryTime(minutes: number): string {
  if (minutes < 60) {
    return `${minutes} minutes`
  }
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60
  return mins > 0 ? `${hours}h ${mins}min` : `${hours}h`
}
