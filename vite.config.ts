import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// Relative URLs plus hash routes let the build run from any folder on any static host.
export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      workbox: {
        // Every game is precached, so all of them open offline from the first visit.
        globPatterns: ['**/*.{js,css,html,svg,woff2}'],
        cleanupOutdatedCaches: true,
      },
      manifest: {
        name: 'Playbox',
        short_name: 'Playbox',
        description: '26 mini games in one box. Play offline, on your own or with a friend.',
        id: './',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#e8ebf1',
        theme_color: '#e8ebf1',
        categories: ['games', 'entertainment'],
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        shortcuts: [{ name: 'Daily challenge', url: './#/challenge', icons: [{ src: 'icon-192.png', sizes: '192x192' }] }],
        screenshots: [
          { src: 'screenshots/hub-wide.png', sizes: '1280x800', type: 'image/png', form_factor: 'wide', label: 'The game library' },
          { src: 'screenshots/hub-mobile.png', sizes: '390x844', type: 'image/png', form_factor: 'narrow', label: 'The game library on a phone' },
        ],
      },
    }),
  ],
})
