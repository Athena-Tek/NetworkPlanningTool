import { forward, toPoint } from 'mgrs';

export function latLngToMGRS(lat: number, lng: number, precision: number = 5) {
  return forward([lng, lat], precision);
}

export function mgrsToLatLng(m: string) {
  const [lng, lat] = toPoint(m.trim().toUpperCase());
  return { lat, lng };
}