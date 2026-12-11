import { createStore, get, set } from 'idb-keyval';
import { emptyUserData, type UserData } from '../domain/userData';

/**
 * Persistence of the couple's own data (favorites, done, notes, custom booths).
 * Local-only for v1; a cloud implementation can be added behind the same interface.
 */
export interface UserDataRepository {
  load(): Promise<UserData>;
  save(data: UserData): Promise<void>;
}

/** IndexedDB — survives far better than localStorage on iOS once the PWA is installed. */
export class IndexedDbUserDataRepository implements UserDataRepository {
  private readonly store = createStore('photospot', 'user');
  private readonly key = 'userData';

  async load(): Promise<UserData> {
    const raw = await get<UserData>(this.key, this.store);
    return raw ? migrate(raw) : emptyUserData();
  }

  async save(data: UserData): Promise<void> {
    await set(this.key, data, this.store);
  }
}

/** In-memory implementation, for tests. */
export class MemoryUserDataRepository implements UserDataRepository {
  private data: UserData;

  constructor(initial: UserData = emptyUserData()) {
    this.data = initial;
  }
  async load() {
    return structuredClone(this.data);
  }
  async save(data: UserData) {
    this.data = structuredClone(data);
  }
}

export function migrate(raw: unknown): UserData {
  const d = raw as Partial<UserData> | null;
  if (!d || typeof d !== 'object' || d.version !== 1) return emptyUserData();
  return { version: 1, states: d.states ?? {}, customBooths: d.customBooths ?? [] };
}
