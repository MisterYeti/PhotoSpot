import type { GeoPoint, PhotoBooth } from '../domain/booth';
import type { BoothUserState } from '../domain/userData';
import { compareViews, toSpec, type FilterState } from '../filters/filterState';
import type { BoothView } from '../filters/specs';
import { distanceKm } from '../services/geo';

export function buildViews(
  booths: readonly PhotoBooth[],
  states: Readonly<Record<string, BoothUserState>>,
  position: GeoPoint | undefined,
): BoothView[] {
  return booths.map((booth) => ({
    booth,
    state: states[booth.id],
    distanceKm: position ? distanceKm(position, booth.location) : undefined,
  }));
}

export function applyFilters(views: readonly BoothView[], filters: FilterState): BoothView[] {
  const spec = toSpec(filters);
  return views.filter(spec).sort(compareViews);
}

export interface Progress {
  done: number;
  total: number;
  favorites: number;
}

export function progress(views: readonly BoothView[]): Progress {
  return {
    done: views.filter((v) => v.state?.doneAt).length,
    total: views.length,
    favorites: views.filter((v) => v.state?.favorite).length,
  };
}
