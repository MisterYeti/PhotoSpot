import { describe, expect, it } from 'vitest';
import { mergeUserData } from '../data/backup';
import { MemoryUserDataRepository } from '../data/UserDataRepository';
import type { BoothDataset } from '../domain/booth';
import type { UserData } from '../domain/userData';
import { GeolocationService } from '../services/GeolocationService';
import { createAppStore } from './appStore';

const dataset: BoothDataset = { version: 1, generatedAt: '2026-12-10T00:00:00Z', attribution: [], booths: [] };

async function setup(initial?: UserData) {
  const repo = new MemoryUserDataRepository(initial);
  const store = createAppStore({
    booths: { load: async () => dataset },
    userData: repo,
    geolocation: new GeolocationService(),
  });
  await store.getState().init();
  return { store, repo };
}

describe('appStore', () => {
  it('toggles favorite / done and persists through the repository', async () => {
    const { store, repo } = await setup();
    store.getState().toggleFavorite('cur:a');
    store.getState().setDone('cur:a', '2026-12-10');
    expect(store.getState().userData.states['cur:a']).toEqual({ favorite: true, doneAt: '2026-12-10' });
    expect((await repo.load()).states['cur:a']?.favorite).toBe(true);
  });

  it('removes the entry entirely when it carries no information anymore', async () => {
    const { store } = await setup();
    store.getState().toggleFavorite('cur:a');
    store.getState().toggleFavorite('cur:a');
    expect(store.getState().userData.states).toEqual({});
  });

  it('adds and removes custom booths with their state', async () => {
    const { store } = await setup();
    const booth = store.getState().addCustomBooth({ name: 'Bar X', kind: 'analog', location: { lat: 44.8, lon: -0.5 } });
    store.getState().toggleFavorite(booth.id);
    expect(booth.id).toMatch(/^usr:/);
    store.getState().removeCustomBooth(booth.id);
    expect(store.getState().userData.customBooths).toEqual([]);
    expect(store.getState().userData.states[booth.id]).toBeUndefined();
  });
});

describe('mergeUserData', () => {
  it('ORs favorites, keeps earliest visit and both notes', () => {
    const a: UserData = { version: 1, customBooths: [], states: { x: { doneAt: '2026-12-05', note: 'trop bien' } } };
    const b: UserData = { version: 1, customBooths: [], states: { x: { favorite: true, doneAt: '2026-12-01', note: 'à refaire' }, y: { favorite: true } } };
    const m = mergeUserData(a, b);
    expect(m.states.x).toEqual({ favorite: true, doneAt: '2026-12-01', rating: undefined, note: 'trop bien\nà refaire' });
    expect(m.states.y).toEqual({ favorite: true });
  });
});
