import type { BoothDataset } from '../domain/booth';

/** Read-only source of the reference booth list. */
export interface BoothRepository {
  load(): Promise<BoothDataset>;
}

/**
 * Loads the dataset generated at build time and shipped as a static file.
 * Served "stale-while-revalidate" by the service worker → works offline.
 */
export class StaticBoothRepository implements BoothRepository {
  private readonly url: string;

  constructor(url = `${import.meta.env.BASE_URL}data/booths.json`) {
    this.url = url;
  }

  async load(): Promise<BoothDataset> {
    const res = await fetch(this.url);
    if (!res.ok) throw new Error(`Impossible de charger les cabines (${res.status})`);
    const data = (await res.json()) as BoothDataset;
    if (data.version !== 1) throw new Error(`Format de données inconnu (v${data.version})`);
    return data;
  }
}
