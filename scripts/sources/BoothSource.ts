import type { PhotoBooth } from '../../src/domain/booth';

/** Adapter: every external source is normalized into domain PhotoBooths. */
export interface BoothSource {
  readonly name: string;
  /** Attribution line(s) required by the source licence, shown in the app. */
  readonly attribution: string[];
  load(): Promise<PhotoBooth[]>;
}
