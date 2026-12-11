import type { GeoPoint } from '../domain/booth';

export interface GeocodeResult {
  label: string;
  street?: string;
  city?: string;
  postcode?: string;
  location: GeoPoint;
}

/** Address search abstraction — swap the provider without touching the UI. */
export interface Geocoder {
  search(query: string, near?: GeoPoint): Promise<GeocodeResult[]>;
  reverse(point: GeoPoint): Promise<GeocodeResult | undefined>;
}

interface BanFeature {
  geometry: { coordinates: [number, number] };
  properties: { label: string; name?: string; city?: string; postcode?: string };
}

/**
 * Base Adresse Nationale (api-adresse.data.gouv.fr): free, no key, France only.
 * Good fit since the dataset is France-wide.
 */
export class BanGeocoder implements Geocoder {
  private readonly base = 'https://api-adresse.data.gouv.fr';

  async search(query: string, near?: GeoPoint): Promise<GeocodeResult[]> {
    const q = query.trim();
    if (q.length < 3) return [];
    const params = new URLSearchParams({ q, limit: '5' });
    if (near) {
      params.set('lat', String(near.lat));
      params.set('lon', String(near.lon));
    }
    return this.fetchFeatures(`${this.base}/search/?${params}`);
  }

  async reverse(point: GeoPoint): Promise<GeocodeResult | undefined> {
    const params = new URLSearchParams({ lat: String(point.lat), lon: String(point.lon) });
    const [first] = await this.fetchFeatures(`${this.base}/reverse/?${params}`);
    return first;
  }

  private async fetchFeatures(url: string): Promise<GeocodeResult[]> {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Géocodage indisponible (${res.status})`);
    const json = (await res.json()) as { features: BanFeature[] };
    return json.features.map((f) => ({
      label: f.properties.label,
      street: f.properties.name,
      city: f.properties.city,
      postcode: f.properties.postcode,
      location: { lon: f.geometry.coordinates[0], lat: f.geometry.coordinates[1] },
    }));
  }
}
