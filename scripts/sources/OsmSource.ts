import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import type { PhotoBooth } from '../../src/domain/booth';
import type { BoothSource } from './BoothSource';
import { classifyOsm, type OsmTags } from './osmClassifier';

interface OsmElement {
  type: 'node' | 'way' | 'relation';
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: OsmTags;
}

const QUERY = `[out:json][timeout:170];
area["ISO3166-1"="FR"][admin_level=2]->.fr;
nwr["amenity"="photo_booth"](area.fr);
out center tags;`;

const ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** OpenStreetMap via Overpass. Raw response is cached on disk to allow offline rebuilds. */
export class OsmSource implements BoothSource {
  readonly name = 'OpenStreetMap';
  readonly attribution = ['Données cartographiques © contributeurs OpenStreetMap (ODbL)'];

  private readonly cachePath: string;
  private readonly offline: boolean;

  constructor(cachePath: string, offline = false) {
    this.cachePath = cachePath;
    this.offline = offline;
  }

  async load(): Promise<PhotoBooth[]> {
    const elements = await this.fetchElements();
    return elements.flatMap((e) => {
      const booth = toBooth(e);
      return booth ? [booth] : [];
    });
  }

  private async fetchElements(): Promise<OsmElement[]> {
    if (this.offline) {
      if (!existsSync(this.cachePath)) throw new Error(`--offline: no cache at ${this.cachePath}`);
      return JSON.parse(readFileSync(this.cachePath, 'utf8')).elements;
    }
    let lastError: unknown;
    // Public Overpass instances are often saturated: rotate endpoints with backoff.
    for (let attempt = 0; attempt < 6; attempt++) {
      const url = ENDPOINTS[attempt % ENDPOINTS.length];
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'PhotoSpot-dataset-builder/1.0' },
          body: new URLSearchParams({ data: QUERY }),
          signal: AbortSignal.timeout(200_000),
        });
        const text = await res.text();
        if (!res.ok) throw new Error(`${url} → HTTP ${res.status}`);
        const json = JSON.parse(text) as { elements?: OsmElement[] };
        if (!json.elements?.length) throw new Error(`${url} → empty/invalid response`);
        mkdirSync(dirname(this.cachePath), { recursive: true });
        writeFileSync(this.cachePath, text);
        return json.elements;
      } catch (e) {
        lastError = e;
        const wait = 10_000 * 2 ** attempt;
        console.warn(`  Overpass attempt ${attempt + 1} failed (${(e as Error).message}); retry in ${wait / 1000}s`);
        await sleep(wait);
      }
    }
    if (existsSync(this.cachePath)) {
      console.warn('  Overpass unreachable — falling back to cached response');
      return JSON.parse(readFileSync(this.cachePath, 'utf8')).elements;
    }
    throw lastError;
  }
}

function toBooth(e: OsmElement): PhotoBooth | null {
  const t = e.tags ?? {};
  const kind = classifyOsm(t);
  const lat = e.lat ?? e.center?.lat;
  const lon = e.lon ?? e.center?.lon;
  if (!kind || lat == null || lon == null) return null;

  const street = [t['addr:housenumber'] ?? t['contact:housenumber'], t['addr:street'] ?? t['contact:street']]
    .filter(Boolean)
    .join(' ');
  const payment = Object.entries(t)
    .filter(([k, v]) => k.startsWith('payment:') && v === 'yes')
    .map(([k]) => PAYMENT_LABELS[k.slice(8)] ?? k.slice(8))
    .join(', ');

  return {
    id: `osm:${e.type}/${e.id}`,
    name: t.name ?? t.operator ?? t.brand ?? fallbackName(t),
    kind,
    location: { lat, lon },
    operator: t.operator ?? t.brand,
    address: street || undefined,
    city: t['addr:city'] ?? t['contact:city'],
    postcode: t['addr:postcode'] ?? t['contact:postcode'],
    price: t.charge,
    payment: payment || undefined,
    openingHours: t.opening_hours,
    website: t.website ?? t['contact:website'],
    notes: t.description,
    origin: 'osm',
    confidence: 'medium',
    sourceUrls: [`https://www.openstreetmap.org/${e.type}/${e.id}`],
  };
}

function fallbackName(t: OsmTags): string {
  if (t.video === 'yes') return 'Vidéo-selfie panoramique';
  if (t.photo_booth === 'souvenir') return 'Cabine photo souvenir';
  return 'Cabine photo';
}

const PAYMENT_LABELS: Record<string, string> = {
  cash: 'espèces',
  coins: 'pièces',
  credit_cards: 'CB',
  debit_cards: 'CB',
  contactless: 'sans contact',
  visa: 'Visa',
};
