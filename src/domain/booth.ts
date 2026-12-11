/**
 * Domain model — pure types, no framework or I/O dependency.
 * Shared by the app and by the dataset build script (scripts/).
 */

export const BOOTH_KINDS = ['analog', 'retro_digital', 'self_studio', 'sticker', 'other'] as const;
export type BoothKind = (typeof BOOTH_KINDS)[number];

export const BOOTH_KIND_LABELS: Record<BoothKind, string> = {
  analog: 'Argentique',
  retro_digital: 'Rétro numérique',
  self_studio: 'Studio self-photo',
  sticker: 'Stickers',
  other: 'Insolite',
};

export type BoothOrigin = 'osm' | 'curated' | 'user';
export type Confidence = 'high' | 'medium' | 'low';

export interface GeoPoint {
  lat: number;
  lon: number;
}

export interface PhotoBooth {
  /** Stable id, prefixed by origin: `osm:node/123`, `cur:<slug>`, `usr:<uuid>`. */
  id: string;
  name: string;
  kind: BoothKind;
  location: GeoPoint;
  operator?: string;
  address?: string;
  city?: string;
  postcode?: string;
  venue?: string;
  price?: string;
  format?: string;
  payment?: string;
  openingHours?: string;
  website?: string;
  notes?: string;
  origin: BoothOrigin;
  confidence: Confidence;
  sourceUrls: string[];
}

/** File format of public/data/booths.json, produced by scripts/build-dataset.ts. */
export interface BoothDataset {
  version: 1;
  generatedAt: string;
  attribution: string[];
  booths: PhotoBooth[];
}
