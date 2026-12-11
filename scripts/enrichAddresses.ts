import type { PhotoBooth } from '../src/domain/booth';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * OSM booths rarely carry an address: reverse-geocode those through the
 * Base Adresse Nationale (free, no key). Throttled to stay polite.
 */
export async function enrichAddresses(booths: PhotoBooth[]): Promise<PhotoBooth[]> {
  const out: PhotoBooth[] = [];
  for (const b of booths) {
    if (b.city && b.address) {
      out.push(b);
      continue;
    }
    try {
      const url = `https://api-adresse.data.gouv.fr/reverse/?lat=${b.location.lat}&lon=${b.location.lon}&limit=1`;
      const res = await fetch(url, { signal: AbortSignal.timeout(15_000) });
      const json = (await res.json()) as {
        features: { properties: { name?: string; city?: string; postcode?: string } }[];
      };
      const p = json.features[0]?.properties;
      out.push(p ? { ...b, address: b.address ?? p.name, city: b.city ?? p.city, postcode: b.postcode ?? p.postcode } : b);
    } catch (e) {
      console.warn(`  reverse geocoding failed for ${b.id}: ${(e as Error).message}`);
      out.push(b);
    }
    await sleep(120);
  }
  return out;
}
