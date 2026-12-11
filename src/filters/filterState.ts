import type { BoothKind } from '../domain/booth';
import { allOf, favoritesOnly, kindIn, textMatch, visitStatus, withinKm, type BoothView, type Spec, type VisitStatus } from './specs';

/** Serializable UI filter state → translated into a Spec. */
export interface FilterState {
  query: string;
  kinds: BoothKind[];
  status: VisitStatus;
  favoritesOnly: boolean;
  maxKm: number | null;
}

export const DEFAULT_FILTERS: FilterState = {
  query: '',
  kinds: [],
  status: 'all',
  favoritesOnly: false,
  maxKm: null,
};

export const DISTANCE_STEPS: (number | null)[] = [1, 5, 20, 100, null];

export function toSpec(f: FilterState): Spec {
  return allOf(
    kindIn(new Set(f.kinds)),
    visitStatus(f.status),
    favoritesOnly(f.favoritesOnly),
    withinKm(f.maxKm),
    textMatch(f.query),
  );
}

/** Count of active filters besides the search text (for the filter button badge). */
export function activeFilterCount(f: FilterState): number {
  return (f.kinds.length ? 1 : 0) + (f.status !== 'all' ? 1 : 0) + (f.favoritesOnly ? 1 : 0) + (f.maxKm != null ? 1 : 0);
}

/** Nearest first when the position is known, otherwise alphabetical by city then name. */
export function compareViews(a: BoothView, b: BoothView): number {
  if (a.distanceKm != null && b.distanceKm != null) return a.distanceKm - b.distanceKm;
  return (a.booth.city ?? '').localeCompare(b.booth.city ?? '', 'fr') || a.booth.name.localeCompare(b.booth.name, 'fr');
}
