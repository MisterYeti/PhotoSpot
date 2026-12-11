/**
 * Basemap provider, in one place so it can be swapped.
 * OSM standard tiles: free, no key; fine for light personal use (tile usage policy:
 * attribution + no bulk prefetching). The retro look is a CSS filter on the tile pane.
 */
export const TILES = {
  url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  maxZoom: 19,
  /** Used by the service worker runtime cache (vite.config.ts). */
  host: 'tile.openstreetmap.org',
} as const;
