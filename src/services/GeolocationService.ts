import type { GeoPoint } from '../domain/booth';

export type GeoStatus = 'idle' | 'locating' | 'ok' | 'denied' | 'unavailable';

export interface GeoSnapshot {
  status: GeoStatus;
  position?: GeoPoint;
  accuracyM?: number;
}

type Listener = (s: GeoSnapshot) => void;

/**
 * Observer over `navigator.geolocation.watchPosition`.
 * The watch is started lazily on first subscriber and stopped when the last one leaves,
 * so the GPS is not kept awake for nothing.
 */
export class GeolocationService {
  private listeners = new Set<Listener>();
  private watchId: number | null = null;
  private snapshot: GeoSnapshot = { status: 'idle' };

  get current(): GeoSnapshot {
    return this.snapshot;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.snapshot);
    if (this.listeners.size === 1) this.start();
    return () => {
      this.listeners.delete(listener);
      if (this.listeners.size === 0) this.stop();
    };
  }

  /** Re-asks the browser (e.g. after the user re-enabled the permission). */
  retry(): void {
    this.stop();
    if (this.listeners.size) this.start();
  }

  private start(): void {
    if (!('geolocation' in navigator)) {
      this.emit({ status: 'unavailable' });
      return;
    }
    this.emit({ ...this.snapshot, status: this.snapshot.position ? 'ok' : 'locating' });
    this.watchId = navigator.geolocation.watchPosition(
      (p) =>
        this.emit({
          status: 'ok',
          position: { lat: p.coords.latitude, lon: p.coords.longitude },
          accuracyM: p.coords.accuracy,
        }),
      (err) =>
        this.emit({
          ...this.snapshot,
          status: err.code === err.PERMISSION_DENIED ? 'denied' : 'unavailable',
        }),
      { enableHighAccuracy: true, maximumAge: 30_000, timeout: 20_000 },
    );
  }

  private stop(): void {
    if (this.watchId !== null) navigator.geolocation.clearWatch(this.watchId);
    this.watchId = null;
  }

  private emit(s: GeoSnapshot): void {
    this.snapshot = s;
    this.listeners.forEach((l) => l(s));
  }
}
