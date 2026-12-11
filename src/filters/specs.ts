import type { BoothKind, PhotoBooth } from '../domain/booth';
import { isDone, isFavorite, type BoothUserState } from '../domain/userData';

/** A booth enriched with what the UI needs to filter / sort / render. */
export interface BoothView {
  booth: PhotoBooth;
  state?: BoothUserState;
  /** Undefined while the user's position is unknown. */
  distanceKm?: number;
}

/**
 * Specification pattern: each filter is a small predicate, combined with `allOf`.
 * Adding a filter = adding one function, without touching the others.
 */
export type Spec = (v: BoothView) => boolean;

export const allOf =
  (...specs: Spec[]): Spec =>
  (v) =>
    specs.every((s) => s(v));

export const kindIn = (kinds: ReadonlySet<BoothKind>): Spec =>
  kinds.size === 0 ? () => true : (v) => kinds.has(v.booth.kind);

export type VisitStatus = 'all' | 'todo' | 'done';
export const visitStatus = (status: VisitStatus): Spec => {
  switch (status) {
    case 'todo':
      return (v) => !isDone(v.state);
    case 'done':
      return (v) => isDone(v.state);
    default:
      return () => true;
  }
};

export const favoritesOnly = (enabled: boolean): Spec => (enabled ? (v) => isFavorite(v.state) : () => true);

/** Booths with an unknown distance are kept: hiding everything while GPS locks would be confusing. */
export const withinKm = (maxKm: number | null): Spec =>
  maxKm == null ? () => true : (v) => v.distanceKm == null || v.distanceKm <= maxKm;

export const normalize = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

/** Every word of the query must appear in name, city, address, venue, operator or note. */
export const textMatch = (query: string): Spec => {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  if (!words.length) return () => true;
  return (v) => {
    const b = v.booth;
    const haystack = normalize(
      [b.name, b.city, b.address, b.postcode, b.venue, b.operator, v.state?.note].filter(Boolean).join(' '),
    );
    return words.every((w) => haystack.includes(w));
  };
};
