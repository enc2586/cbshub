import { readdirSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

const srcDir = fileURLToPath(new URL('./src', import.meta.url))

// Keep CRA-style absolute imports (e.g. `pages/Home`, `features/reveille`) working.
const srcAliases = Object.fromEntries(
  readdirSync(srcDir)
    .filter((name) => statSync(`${srcDir}/${name}`).isDirectory())
    .map((name) => [name, `${srcDir}/${name}`]),
)

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      // Same URL as the old CRA/workbox worker so existing installs pick up the new one.
      filename: 'service-worker.js',
      registerType: 'autoUpdate',
      injectRegister: false,
      manifest: false,
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,jpg,svg,woff2}'],
        globIgnores: ['**/node_modules/**/*', 'icons/**', 'google*.html'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/__/, /\/[^/?]+\.[^/]+$/],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
      },
    }),
  ],
  resolve: { alias: srcAliases },
  // Cloudflare Pages already provides REACT_APP_* variables; keep using them.
  envPrefix: 'REACT_APP_',
  build: {
    outDir: 'build',
    chunkSizeWarningLimit: 1500,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'firebase', test: /node_modules[\\/](@firebase|firebase)/ },
            { name: 'mui', test: /node_modules[\\/](@mui|@emotion)/ },
          ],
        },
      },
    },
  },
  server: { port: 3000 },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/setupTests.ts'],
  },
})
