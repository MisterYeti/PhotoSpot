import { describe, expect, it } from 'vitest';
import type { PhotoBooth } from '../src/domain/booth';
import { mergeBooths, sameBooth } from './merge';
import { classifyOsm } from './sources/osmClassifier';

describe('classifyOsm (whitelist)', () => {
  it('rejects ID booths and untagged booths', () => {
    expect(classifyOsm({ amenity: 'photo_booth', brand: 'Photomaton', name: 'Photomaton' })).toBeNull();
    expect(classifyOsm({ amenity: 'photo_booth' })).toBeNull();
    expect(classifyOsm({ amenity: 'photo_booth', operator: 'Intermarché' })).toBeNull();
    expect(classifyOsm({ amenity: 'photo_booth', name: 'Dazibao' })).toBeNull();
  });

  it('accepts known fun booths', () => {
    expect(classifyOsm({ name: 'cabine photomaton argentique' })).toBe('analog');
    expect(classifyOsm({ name: 'Fotoautomat' })).toBe('analog');
    expect(classifyOsm({ name: 'NUN self photo studio' })).toBe('self_studio');
    expect(classifyOsm({ name: 'Tabobine' })).not.toBeNull();
    expect(classifyOsm({ operator: 'Ta Bobine' })).not.toBeNull();
    expect(classifyOsm({ photo_booth: 'souvenir' })).toBe('other');
    expect(classifyOsm({ description: "Ne fait pas de photos d'identité" })).toBe('other');
  });
});

const b = (id: string, name: string, lat: number, lon: number, origin: PhotoBooth['origin'] = 'osm'): PhotoBooth => ({
  id,
  name,
  kind: 'retro_digital',
  location: { lat, lon },
  origin,
  confidence: 'medium',
  sourceUrls: [`https://src/${id}`],
});

describe('merge', () => {
  it('keeps distinct booths of the same mall apart', () => {
    // Belle Épine: Tabobine and Harcourt ~70 m apart.
    expect(sameBooth(b('a', 'Tabobine', 48.7567, 2.3711), b('b', 'Harcourt Studio Paris', 48.7573, 2.3721))).toBe(false);
  });

  it('merges same booth from curated + OSM, curated wins and sources are kept', () => {
    const curated = { ...b('cur', 'Ta Bobine', 48.8306, 2.3916, 'curated'), price: '6 €' };
    const osm = { ...b('osm', 'Ta Bobine', 48.8307, 2.3917), openingHours: 'Mo-Su 10:00-20:00' };
    const [merged, ...rest] = mergeBooths([[osm], [curated]]);
    expect(rest).toHaveLength(0);
    expect(merged.id).toBe('cur');
    expect(merged.price).toBe('6 €');
    expect(merged.openingHours).toBe('Mo-Su 10:00-20:00');
    expect(merged.sourceUrls).toEqual(['https://src/cur', 'https://src/osm']);
  });

  it('never merges two curated entries, even at the same spot', () => {
    const c1 = b('c1', 'Darwin', 44.8495, -0.5615, 'curated');
    const c2 = b('c2', 'Hangar Darwin', 44.8495, -0.5615, 'curated');
    expect(mergeBooths([[c1, c2]])).toHaveLength(2);
  });

  it('treats two nodes at the exact same spot as duplicates', () => {
    expect(mergeBooths([[b('x', 'Cabine', 45.1584, 5.7253), b('y', 'Autre', 45.1584, 5.7253)]])).toHaveLength(1);
  });
});

describe('cleanName', () => {
  it('strips a trailing " - City" suffix only', async () => {
    const { cleanName } = await import('./sources/CuratedSource');
    expect(cleanName('Levrette Café - Bordeaux', 'Bordeaux')).toBe('Levrette Café');
    expect(cleanName('Hangar Darwin – Bordeaux', 'Bordeaux')).toBe('Hangar Darwin');
    expect(cleanName('Bordeaux Social Club', 'Bordeaux')).toBe('Bordeaux Social Club');
  });
});
