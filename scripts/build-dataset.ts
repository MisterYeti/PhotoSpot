/**
 * Builds public/data/booths.json from every source.
 *   npm run data            → fetch OSM (cached on disk) + curated list
 *   npm run data -- --offline  → reuse the cached OSM response
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { BOOTH_KINDS, type BoothDataset } from '../src/domain/booth';
import { enrichAddresses } from './enrichAddresses';
import { mergeBooths } from './merge';
import type { BoothSource } from './sources/BoothSource';
import { CuratedSource } from './sources/CuratedSource';
import { OsmSource } from './sources/OsmSource';

const root = (p: string) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const offline = process.argv.includes('--offline');

const sources: BoothSource[] = [
  new CuratedSource(root('data/curated.json')),
  new OsmSource(root('data/cache/osm-fr.json'), offline),
];

async function main() {
  const lists = [];
  for (const s of sources) {
    const booths = await s.load();
    console.log(`✓ ${s.name}: ${booths.length} cabines`);
    lists.push(booths);
  }

  const merged = mergeBooths(lists);
  const booths = (await enrichAddresses(merged)).sort(
    (a, b) => (a.city ?? '').localeCompare(b.city ?? '', 'fr') || a.name.localeCompare(b.name, 'fr'),
  );

  const dataset: BoothDataset = {
    version: 1,
    generatedAt: new Date().toISOString(),
    attribution: sources.flatMap((s) => s.attribution),
    booths,
  };
  writeFileSync(root('public/data/booths.json'), JSON.stringify(dataset));

  const byKind = BOOTH_KINDS.map((k) => `${k}=${booths.filter((b) => b.kind === k).length}`).join(' ');
  console.log(`→ ${booths.length} cabines après fusion (${byKind})`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
