import type { PhotoBooth } from './booth';

/** What the couple records about one booth. Absent entry = untouched booth. */
export interface BoothUserState {
  favorite?: boolean;
  /** ISO date (yyyy-mm-dd) of the visit; presence means "fait". */
  doneAt?: string;
  /** 1..5 */
  rating?: number;
  note?: string;
}

/** Everything stored locally on the phone. Versioned for future migrations. */
export interface UserData {
  version: 1;
  states: Record<string, BoothUserState>;
  /** Booths added by hand from the app (origin = 'user'). */
  customBooths: PhotoBooth[];
}

export const emptyUserData = (): UserData => ({ version: 1, states: {}, customBooths: [] });

export const isDone = (s: BoothUserState | undefined): boolean => Boolean(s?.doneAt);
export const isFavorite = (s: BoothUserState | undefined): boolean => Boolean(s?.favorite);

/** Drops keys that carry no information so storage stays clean. */
export function compactState(s: BoothUserState): BoothUserState | undefined {
  const out: BoothUserState = {};
  if (s.favorite) out.favorite = true;
  if (s.doneAt) out.doneAt = s.doneAt;
  if (s.rating) out.rating = s.rating;
  if (s.note?.trim()) out.note = s.note.trim();
  return Object.keys(out).length ? out : undefined;
}
