import type { BoothKind } from '../../src/domain/booth';

export type OsmTags = Record<string, string>;

/**
 * OSM `amenity=photo_booth` is ~95 % ID-photo booths (Photomaton, Photo-Me…), and most
 * untagged booths are ID booths too. So this is a WHITELIST: a booth is kept only when
 * a tag positively identifies it as a "fun" booth. Order matters: first match wins.
 */
interface Rule {
  kind: BoothKind;
  test: (t: OsmTags, text: string) => boolean;
}

const has = (re: RegExp) => (_: OsmTags, text: string) => re.test(text);

export const OSM_RULES: Rule[] = [
  { kind: 'analog', test: has(/argentique|analog|fotoautomat|photoautomat/) },
  { kind: 'sticker', test: has(/purikura|sticker/) },
  { kind: 'self_studio', test: has(/self[\s-]?photo|selfie studio|photo studio libre|studio photo libre/) },
  // Not Dazibao: it operates ID-photo booths in malls.
  { kind: 'retro_digital', test: has(/\bta ?bobine\b/) },
  { kind: 'other', test: has(/harcourt/) },
  { kind: 'other', test: (t) => ['souvenir', 'fun', 'novelty', 'vintage'].includes(t.photo_booth ?? '') },
  { kind: 'other', test: (t) => t.video === 'yes' && Boolean(t.tourism) },
  { kind: 'other', test: has(/pas de photos? d.identit/) },
];

/** Only the identity-bearing tags: names, brands, and the free-text description. */
export function classificationText(t: OsmTags): string {
  return ['name', 'brand', 'operator', 'description', 'photo_booth', 'contact:website', 'website']
    .map((k) => t[k] ?? '')
    .join(' ')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}

export function classifyOsm(tags: OsmTags): BoothKind | null {
  const text = classificationText(tags);
  return OSM_RULES.find((r) => r.test(tags, text))?.kind ?? null;
}
