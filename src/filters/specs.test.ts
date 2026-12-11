import { describe, expect, it } from 'vitest';
import type { PhotoBooth } from '../domain/booth';
import { applyFilters, buildViews } from '../store/selectors';
import { DEFAULT_FILTERS } from './filterState';
import { textMatch } from './specs';

const booth = (id: string, over: Partial<PhotoBooth> = {}): PhotoBooth => ({
  id,
  name: id,
  kind: 'analog',
  location: { lat: 44.84, lon: -0.58 },
  origin: 'curated',
  confidence: 'high',
  sourceUrls: ['https://example.org'],
  ...over,
});

const booths = [
  booth('near', { location: { lat: 44.8401, lon: -0.5801 }, city: 'Bordeaux' }),
  booth('far', { location: { lat: 48.85, lon: 2.35 }, city: 'Paris', kind: 'self_studio' }),
  booth('mid', { location: { lat: 44.9, lon: -0.6 }, city: 'Mérignac', venue: 'Café Rétro' }),
];
const here = { lat: 44.84, lon: -0.58 };
const states = { far: { favorite: true }, mid: { doneAt: '2026-12-01' } };

describe('filters', () => {
  const views = buildViews(booths, states, here);

  it('sorts nearest first when position is known', () => {
    expect(applyFilters(views, DEFAULT_FILTERS).map((v) => v.booth.id)).toEqual(['near', 'mid', 'far']);
  });

  it('combines kind, status, favorites and distance', () => {
    expect(applyFilters(views, { ...DEFAULT_FILTERS, kinds: ['self_studio'] }).map((v) => v.booth.id)).toEqual(['far']);
    expect(applyFilters(views, { ...DEFAULT_FILTERS, status: 'done' }).map((v) => v.booth.id)).toEqual(['mid']);
    expect(applyFilters(views, { ...DEFAULT_FILTERS, status: 'todo' }).map((v) => v.booth.id)).toEqual(['near', 'far']);
    expect(applyFilters(views, { ...DEFAULT_FILTERS, favoritesOnly: true }).map((v) => v.booth.id)).toEqual(['far']);
    expect(applyFilters(views, { ...DEFAULT_FILTERS, maxKm: 20 }).map((v) => v.booth.id)).toEqual(['near', 'mid']);
  });

  it('keeps booths when distance is unknown', () => {
    const noPos = buildViews(booths, {}, undefined);
    expect(applyFilters(noPos, { ...DEFAULT_FILTERS, maxKm: 1 })).toHaveLength(3);
  });

  it('text search ignores accents and case, every word must match', () => {
    const [mid] = views.filter((v) => v.booth.id === 'mid');
    expect(textMatch('merignac')(mid)).toBe(true);
    expect(textMatch('CAFE retro')(mid)).toBe(true);
    expect(textMatch('cafe paris')(mid)).toBe(false);
  });
});
