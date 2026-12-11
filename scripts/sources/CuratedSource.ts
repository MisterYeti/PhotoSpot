import { readFileSync } from 'node:fs';
import { BOOTH_KINDS, type BoothKind, type Confidence, type PhotoBooth } from '../../src/domain/booth';
import type { BoothSource } from './BoothSource';

/** Shape of data/curated.json — hand-verified entries (web research, operator sites, field visits). */
export interface CuratedEntry {
  name: string;
  kind: BoothKind;
  operator?: string | null;
  address: string;
  city: string;
  postcode?: string | null;
  lat: number;
  lon: number;
  venue?: string | null;
  price?: string | null;
  format?: string | null;
  payment?: string | null;
  opening_hours?: string | null;
  website?: string | null;
  sources: string[];
  confidence: Confidence;
  notes?: string | null;
}

export const slug = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** "Levrette Café - Bordeaux" → "Levrette Café": the city is shown separately. */
export function cleanName(name: string, city: string): string {
  const escaped = city.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const stripped = name.replace(new RegExp(`\\s+[-–—]\\s+${escaped}$`, 'i'), '').trim();
  return stripped || name;
}

const orUndef = <T>(v: T | null | undefined): T | undefined => v ?? undefined;

export class CuratedSource implements BoothSource {
  readonly name = 'Liste vérifiée';
  readonly attribution: string[] = [];

  private readonly path: string;

  constructor(path: string) {
    this.path = path;
  }

  async load(): Promise<PhotoBooth[]> {
    const entries = JSON.parse(readFileSync(this.path, 'utf8')) as CuratedEntry[];
    const seen = new Set<string>();
    return entries.map((e, i) => {
      validate(e, i);
      let id = `cur:${slug(`${e.name}-${e.city}`)}`;
      for (let n = 2; seen.has(id); n++) id = `cur:${slug(`${e.name}-${e.city}`)}-${n}`;
      seen.add(id);
      return {
        id,
        name: cleanName(e.name, e.city),
        kind: e.kind,
        location: { lat: e.lat, lon: e.lon },
        operator: orUndef(e.operator),
        address: e.address,
        city: e.city,
        postcode: orUndef(e.postcode),
        venue: orUndef(e.venue),
        price: orUndef(e.price),
        format: orUndef(e.format),
        payment: orUndef(e.payment),
        openingHours: orUndef(e.opening_hours),
        website: orUndef(e.website),
        notes: orUndef(e.notes),
        origin: 'curated',
        confidence: e.confidence,
        sourceUrls: e.sources,
      };
    });
  }
}

function validate(e: CuratedEntry, i: number): void {
  const where = `curated.json[${i}] (${e?.name})`;
  if (!e.name || !e.city) throw new Error(`${where}: name and city are required`);
  if (!BOOTH_KINDS.includes(e.kind)) throw new Error(`${where}: invalid kind "${e.kind}"`);
  // Metropolitan France + overseas territories, roughly.
  if (!(e.lat > -22 && e.lat < 52 && e.lon > -64 && e.lon < 56)) throw new Error(`${where}: suspicious coordinates`);
  if (!e.sources?.length) throw new Error(`${where}: at least one source URL is required`);
}
