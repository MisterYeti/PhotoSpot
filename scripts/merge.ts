import type { BoothOrigin, PhotoBooth } from '../src/domain/booth';
import { distanceKm } from '../src/services/geo';

/** Curated data is hand-checked, so it wins over OSM when both describe the same booth. */
const PRIORITY: Record<BoothOrigin, number> = { curated: 0, osm: 1, user: 2 };

const STOP_WORDS = new Set(['cabine', 'photo', 'photos', 'photomaton', 'booth', 'le', 'la', 'les', 'de', 'du', 'des']);

function tokens(b: PhotoBooth): Set<string> {
  return new Set(
    [b.name, b.operator]
      .join(' ')
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .toLowerCase()
      .replace(/tabobine/g, 'ta bobine')
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length > 1 && !STOP_WORDS.has(w)),
  );
}

/**
 * Same physical booth if very close AND names overlap. Several different booths can sit in
 * the same mall a few metres apart, so proximity alone is not enough — except at < 8 m
 * where two OSM nodes are almost certainly a duplicate.
 */
export function sameBooth(a: PhotoBooth, b: PhotoBooth): boolean {
  const meters = distanceKm(a.location, b.location) * 1000;
  if (meters < 8) return true;
  if (meters > 150) return false;
  const ta = tokens(a);
  return [...tokens(b)].some((t) => ta.has(t));
}

/** Fills the gaps of the winner with fields from the duplicate, and keeps every source. */
function absorb(winner: PhotoBooth, dup: PhotoBooth): PhotoBooth {
  const merged = { ...winner } as Record<string, unknown>;
  for (const [k, v] of Object.entries(dup)) if (merged[k] == null && v != null) merged[k] = v;
  const out = merged as unknown as PhotoBooth;
  out.sourceUrls = [...new Set([...winner.sourceUrls, ...dup.sourceUrls])];
  return out;
}

export function mergeBooths(lists: PhotoBooth[][]): PhotoBooth[] {
  const all = lists.flat().sort((a, b) => PRIORITY[a.origin] - PRIORITY[b.origin]);
  const result: PhotoBooth[] = [];
  for (const b of all) {
    // Curated entries are authoritative: two of them are never merged (e.g. 2 booths in the same venue).
    const i = result.findIndex((r) => !(r.origin === 'curated' && b.origin === 'curated') && sameBooth(r, b));
    if (i === -1) result.push(b);
    else result[i] = absorb(result[i], b);
  }
  return result;
}
