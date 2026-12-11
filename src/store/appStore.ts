import { createStore, type StoreApi } from 'zustand/vanilla';
import type { BoothRepository } from '../data/BoothRepository';
import type { UserDataRepository } from '../data/UserDataRepository';
import { mergeUserData } from '../data/backup';
import type { PhotoBooth } from '../domain/booth';
import { compactState, emptyUserData, type BoothUserState, type UserData } from '../domain/userData';
import { DEFAULT_FILTERS, type FilterState } from '../filters/filterState';
import type { GeoSnapshot, GeolocationService } from '../services/GeolocationService';

export type Tab = 'map' | 'list' | 'add' | 'settings';
export type NewBoothInput = Omit<PhotoBooth, 'id' | 'origin' | 'confidence' | 'sourceUrls'>;

export interface AppState {
  loadStatus: 'loading' | 'ready' | 'error';
  loadError?: string;
  datasetDate?: string;
  attribution: string[];
  referenceBooths: PhotoBooth[];
  userData: UserData;
  geo: GeoSnapshot;
  filters: FilterState;
  selectedId: string | null;
  tab: Tab;
  /** Ephemeral feedback message (toast). */
  toast: string | null;
}

export interface AppActions {
  init(): Promise<void>;
  setTab(tab: Tab): void;
  select(id: string | null): void;
  setFilters(patch: Partial<FilterState>): void;
  resetFilters(): void;
  toggleFavorite(id: string): void;
  setDone(id: string, doneAt: string | null): void;
  setRating(id: string, rating: number | null): void;
  setNote(id: string, note: string): void;
  addCustomBooth(input: NewBoothInput): PhotoBooth;
  removeCustomBooth(id: string): void;
  importUserData(data: UserData, mode: 'merge' | 'replace'): void;
  retryGeolocation(): void;
  showToast(message: string): void;
}

export type AppStore = StoreApi<AppState & AppActions>;

export interface AppDeps {
  booths: BoothRepository;
  userData: UserDataRepository;
  geolocation: GeolocationService;
}

/** Local date as yyyy-mm-dd (not UTC: a late-evening visit must not land on the next day). */
export const today = (): string => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export function createAppStore(deps: AppDeps): AppStore {
  let toastTimer: ReturnType<typeof setTimeout> | undefined;

  return createStore<AppState & AppActions>()((set, get) => {
    /** Single write path for user data: update state, then persist. */
    const commit = (next: UserData) => {
      set({ userData: next });
      deps.userData.save(next).catch((e: unknown) => {
        console.error(e);
        get().showToast("⚠️ Sauvegarde impossible sur l'appareil");
      });
    };

    const patchState = (id: string, patch: (s: BoothUserState) => BoothUserState) => {
      const { userData } = get();
      const states = { ...userData.states };
      const next = compactState(patch({ ...states[id] }));
      if (next) states[id] = next;
      else delete states[id];
      commit({ ...userData, states });
    };

    return {
      loadStatus: 'loading',
      attribution: [],
      referenceBooths: [],
      userData: emptyUserData(),
      geo: deps.geolocation.current,
      filters: DEFAULT_FILTERS,
      selectedId: null,
      tab: 'map',
      toast: null,

      async init() {
        deps.geolocation.subscribe((geo) => set({ geo }));
        try {
          const [dataset, userData] = await Promise.all([deps.booths.load(), deps.userData.load()]);
          set({
            loadStatus: 'ready',
            referenceBooths: dataset.booths,
            datasetDate: dataset.generatedAt,
            attribution: dataset.attribution,
            userData,
          });
        } catch (e) {
          set({ loadStatus: 'error', loadError: e instanceof Error ? e.message : String(e) });
        }
      },

      setTab: (tab) => set({ tab }),
      select: (selectedId) => set({ selectedId }),
      setFilters: (patch) => set({ filters: { ...get().filters, ...patch } }),
      resetFilters: () => set({ filters: { ...DEFAULT_FILTERS, query: get().filters.query } }),

      toggleFavorite: (id) => patchState(id, (s) => ({ ...s, favorite: !s.favorite })),
      setDone: (id, doneAt) => patchState(id, (s) => ({ ...s, doneAt: doneAt ?? undefined })),
      setRating: (id, rating) => patchState(id, (s) => ({ ...s, rating: rating ?? undefined })),
      setNote: (id, note) => patchState(id, (s) => ({ ...s, note })),

      addCustomBooth(input) {
        const booth: PhotoBooth = {
          ...input,
          id: `usr:${crypto.randomUUID()}`,
          origin: 'user',
          confidence: 'high',
          sourceUrls: [],
        };
        const { userData } = get();
        commit({ ...userData, customBooths: [...userData.customBooths, booth] });
        return booth;
      },

      removeCustomBooth(id) {
        const { userData, selectedId } = get();
        const states = { ...userData.states };
        delete states[id];
        commit({ ...userData, states, customBooths: userData.customBooths.filter((b) => b.id !== id) });
        if (selectedId === id) set({ selectedId: null });
      },

      importUserData(data, mode) {
        commit(mode === 'merge' ? mergeUserData(get().userData, data) : data);
      },

      retryGeolocation: () => deps.geolocation.retry(),

      showToast(message) {
        clearTimeout(toastTimer);
        set({ toast: message });
        toastTimer = setTimeout(() => set({ toast: null }), 2600);
      },
    };
  });
}

