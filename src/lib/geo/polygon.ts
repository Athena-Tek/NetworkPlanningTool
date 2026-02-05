import type { LatLng } from '../../state/scenario';

const DEG_TO_RAD = Math.PI / 180;
const EARTH_RADIUS_M = 6_371_000;

/**
 * Haversine distance between two lat/lng points in meters.
 */
export function haversineDistance_m(a: LatLng, b: LatLng): number {
  const dLat = (b.lat - a.lat) * DEG_TO_RAD;
  const dLng = (b.lng - a.lng) * DEG_TO_RAD;
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(a.lat * DEG_TO_RAD) * Math.cos(b.lat * DEG_TO_RAD) * sinLng * sinLng;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h));
}

/**
 * Approximate polygon area in km² using the Shoelace formula
 * with lat/lng → metric conversion via cos(midLat) scaling.
 */
export function polygonArea_km2(coords: LatLng[]): number {
  if (coords.length < 3) return 0;

  const midLat = coords.reduce((s, c) => s + c.lat, 0) / coords.length;
  const lngScale = Math.cos(midLat * DEG_TO_RAD);

  // Convert to approximate km coordinates
  const KM_PER_DEG_LAT = 111.32;
  const points = coords.map((c) => ({
    x: c.lng * lngScale * KM_PER_DEG_LAT,
    y: c.lat * KM_PER_DEG_LAT,
  }));

  // Shoelace formula
  let area = 0;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    area += (points[j].x + points[i].x) * (points[j].y - points[i].y);
  }
  return Math.abs(area / 2);
}

/**
 * Ray-casting point-in-polygon test.
 * Works for convex and concave polygons.
 */
export function pointInPolygon(point: LatLng, polygon: LatLng[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].lng, yi = polygon[i].lat;
    const xj = polygon[j].lng, yj = polygon[j].lat;

    const intersect =
      yi > point.lat !== yj > point.lat &&
      point.lng < ((xj - xi) * (point.lat - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Compute AO bounding box dimensions.
 */
export function aoDimensions(coords: LatLng[]): {
  area_km2: number;
  width_km: number;
  height_km: number;
  diagonal_km: number;
  center: LatLng;
} {
  if (coords.length < 3) {
    return { area_km2: 0, width_km: 0, height_km: 0, diagonal_km: 0, center: { lat: 0, lng: 0 } };
  }

  const lats = coords.map((c) => c.lat);
  const lngs = coords.map((c) => c.lng);
  const north = Math.max(...lats);
  const south = Math.min(...lats);
  const east = Math.max(...lngs);
  const west = Math.min(...lngs);

  const centerLat = (north + south) / 2;
  const centerLng = (east + west) / 2;

  const height_km =
    haversineDistance_m({ lat: south, lng: centerLng }, { lat: north, lng: centerLng }) / 1000;
  const width_km =
    haversineDistance_m({ lat: centerLat, lng: west }, { lat: centerLat, lng: east }) / 1000;
  const diagonal_km = Math.sqrt(width_km * width_km + height_km * height_km);

  const area_km2 = polygonArea_km2(coords);

  return {
    area_km2,
    width_km,
    height_km,
    diagonal_km,
    center: { lat: centerLat, lng: centerLng },
  };
}
