/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { TILES } from './src/features/map/tiles.ts';

// BASE_PATH lets the same build target a sub-path (GitHub Pages: /PhotoSpot/) or the root (Netlify/Cloudflare).
const base = process.env.BASE_PATH ?? '/';

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'PhotoSpot',
        short_name: 'PhotoSpot',
        description: 'Les cabines photo fun autour de nous',
        lang: 'fr',
        start_url: base,
        scope: base,
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#f3ead7',
        theme_color: '#1f1a17',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png}'],
        runtimeCaching: [
          {
            // Booth list: instant from cache, refreshed in the background.
            urlPattern: ({ url }) => url.pathname.endsWith('/data/booths.json'),
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'booths-data' },
          },
          {
            // Map tiles: keep what was already seen so the map works offline-ish.
            urlPattern: ({ url }) => url.hostname === TILES.host,
            handler: 'CacheFirst',
            options: {
              cacheName: 'map-tiles',
              expiration: { maxEntries: 1500, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
  test: {
    include: ['src/**/*.test.ts', 'scripts/**/*.test.ts'],
  },
});
