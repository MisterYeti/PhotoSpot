import { createContext, useContext, useMemo } from 'react';
import { useStore } from 'zustand';
import { useShallow } from 'zustand/react/shallow';
import type { AppActions, AppState, AppStore } from './appStore';
import { applyFilters, buildViews } from './selectors';

export const StoreContext = createContext<AppStore | null>(null);

export function useAppStoreApi(): AppStore {
  const store = useContext(StoreContext);
  if (!store) throw new Error('StoreContext missing — wrap the app in <StoreContext.Provider>');
  return store;
}

export function useApp<T>(selector: (s: AppState & AppActions) => T): T {
  return useStore(useAppStoreApi(), selector);
}

/** Actions are stable references: selecting them never causes re-renders. */
export function useActions(): AppActions {
  const store = useAppStoreApi();
  return store.getState();
}

export function useAllBooths() {
  const [reference, custom] = useApp(useShallow((s) => [s.referenceBooths, s.userData.customBooths] as const));
  return useMemo(() => [...reference, ...custom], [reference, custom]);
}

/** All booths with state + distance (unfiltered). */
export function useAllViews() {
  const booths = useAllBooths();
  const states = useApp((s) => s.userData.states);
  const position = useApp((s) => s.geo.position);
  return useMemo(() => buildViews(booths, states, position), [booths, states, position]);
}

/** Booths matching the current filters, nearest first. */
export function useVisibleViews() {
  const views = useAllViews();
  const filters = useApp((s) => s.filters);
  return useMemo(() => applyFilters(views, filters), [views, filters]);
}

export function useSelectedView() {
  const views = useAllViews();
  const selectedId = useApp((s) => s.selectedId);
  return useMemo(() => views.find((v) => v.booth.id === selectedId), [views, selectedId]);
}
