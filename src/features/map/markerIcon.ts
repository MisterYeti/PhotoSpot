import L from 'leaflet';
import type { BoothKind } from '../../domain/booth';
import { KIND_GLYPH } from '../../ui/kinds';

/** Cache: Leaflet icons are immutable, one per (kind, done, favorite, selected) combination. */
const cache = new Map<string, L.DivIcon>();

export function boothIcon(kind: BoothKind, opts: { done: boolean; favorite: boolean; selected: boolean }): L.DivIcon {
  const key = `${kind}|${+opts.done}|${+opts.favorite}|${+opts.selected}`;
  let icon = cache.get(key);
  if (!icon) {
    const classes = ['pin', `kind-${kind}`, opts.done && 'done', opts.selected && 'selected'].filter(Boolean).join(' ');
    icon = L.divIcon({
      className: 'pin-wrap',
      html: `<div class="${classes}"><span>${opts.done ? '✓' : KIND_GLYPH[kind]}</span>${
        opts.favorite ? '<i class="pin-fav">♥</i>' : ''
      }</div>`,
      iconSize: [34, 42],
      iconAnchor: [17, 40],
    });
    cache.set(key, icon);
  }
  return icon;
}
