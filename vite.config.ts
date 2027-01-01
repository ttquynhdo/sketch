import { readFileSync } from 'node:fs'
import preact from '@preact/preset-vite'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

// Read from the styles, for the manifest and for theme-color in index.html.
const PAPER = /--paper:\s*(#[0-9a-f]{6});/i.exec(readFileSync('src/styles.css', 'utf8'))?.[1]
if (!PAPER) throw new Error('No --paper color in src/styles.css')

export default defineConfig({
  plugins: [
    preact(),
    { name: 'paper-color', transformIndexHtml: (html) => html.replace('%PAPER%', PAPER) },
    VitePWA({
      // Not 'autoUpdate', which reloads the open page and would cut a stroke under way. A new
      // version waits until the app has been closed, and the old files stay until then.
      registerType: 'prompt',
      // A bare registration, with nothing that reloads or asks.
      injectRegister: 'script-defer',
      manifest: {
        name: 'Sketch',
        short_name: 'Sketch',
        description: 'Draw one line at a time, at your own pace.',
        lang: 'en',
        display: 'standalone',
        orientation: 'any',
        background_color: PAPER,
        theme_color: PAPER,
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      // The icons are matched below, and the plugin adds the manifest itself.
      includeManifestIcons: false,
      workbox: {
        globPatterns: ['**/*.{html,js,css,png,svg,woff2}'],
      },
    }),
  ],
  test: {
    environment: 'happy-dom',
    // Globals let Testing Library clean up the DOM after each test.
    globals: true,
  },
})
