import type { GeoPoint } from '../domain/booth';

const EARTH_RADIUS_KM = 6371;
const toRad = (deg: number) => (deg * Math.PI) / 180;

/** Great-circle distance (haversine), in km. */
export function distanceKm(a: GeoPoint, b: GeoPoint): number {
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

export function formatDistance(km: number): string {
  if (km < 1) return `${Math.round(km * 1000 / 10) * 10} m`;
  if (km < 10) return `${km.toFixed(1).replace('.', ',')} km`;
  return `${Math.round(km)} km`;
}

/** Opens Apple Plans on iOS (falls back to Google Maps in browsers elsewhere). */
export function directionsUrl(to: GeoPoint, label?: string): string {
  const isApple = /iPhone|iPad|Macintosh/.test(navigator.userAgent);
  const dest = `${to.lat},${to.lon}`;
  if (isApple) {
    const q = label ? `&q=${encodeURIComponent(label)}` : '';
    return `https://maps.apple.com/?daddr=${dest}${q}`;
  }
  return `https://www.google.com/maps/dir/?api=1&destination=${dest}`;
}

/** Default map center when location is unknown: Bordeaux. */
export const BORDEAUX: GeoPoint = { lat: 44.8378, lon: -0.5792 };
