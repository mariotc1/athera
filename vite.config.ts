/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

import pkg from './package.json' with { type: 'json' };

/**
 * Versión de los iconos. iOS y el service worker cachean los iconos por URL:
 * súbela cada vez que cambie el logo para que las nuevas instalaciones lo vean.
 */
const ICON_VERSION = 2;

/** Atajos del icono de la app; también en `public/manifest-light.webmanifest`. */
const SHORTCUTS = [
  { name: 'Entrenar', short_name: 'Entrenar', description: 'Empieza el entreno de hoy o uno libre', url: '/?empezar=1' },
  { name: 'Mi plan', short_name: 'Plan', description: 'Tu semana de entrenamiento', url: '/plan' },
  { name: 'Tu cuerpo', short_name: 'Medidas', description: 'Tus medidas y lo que dice Atlas', url: '/perfil/medidas' },
];

export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: [
        'favicon.png',
        'favicon-light.png',
        'apple-touch-icon.png',
        'logo-dark.webp',
        'logo-light.webp',
      ],
      manifest: {
        id: '/',
        name: 'ATHÉRA — Entrena con propósito',
        short_name: 'ATHÉRA',
        description: 'Planificación, registro y análisis de entrenamiento. Tus datos se guardan en tu dispositivo.',
        lang: 'es',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#000000',
        theme_color: '#000000',
        categories: ['health', 'fitness', 'sports'],
        icons: [
          { src: `pwa-192.png?v=${ICON_VERSION}`, sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: `pwa-512.png?v=${ICON_VERSION}`, sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: `pwa-maskable-512.png?v=${ICON_VERSION}`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        // Pulsación larga sobre el icono (Android y escritorio; iOS no los muestra en apps web).
        shortcuts: SHORTCUTS.map((sc) => ({ ...sc, icons: [{ src: `pwa-192.png?v=${ICON_VERSION}`, sizes: '192x192', type: 'image/png' }] })),
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webp,woff2,webmanifest}'],
        // Las ilustraciones de técnica no se descargan al instalar: cada una se guarda la primera
        // vez que se ve y desde entonces funciona sin conexión.
        globIgnores: ['ill/**'],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.startsWith('/ill/'),
            handler: 'CacheFirst',
            options: { cacheName: 'athera-illustrations', expiration: { maxEntries: 400 }, cacheableResponse: { statuses: [0, 200] } },
          },
        ],
        navigateFallback: '/index.html',
        cleanupOutdatedCaches: true,
      },
      devOptions: { enabled: false },
    }),
  ],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    css: false,
  },
});
