import { defineConfig } from 'vitest/config';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';
import { fileURLToPath } from 'node:url';
// Las pruebas de interfaz usan un paquete de Ciències congelado: no dependen de los apuntes de cada curso.
const paqueteFijo = process.env.BROT_E2E_CE1;

export default defineConfig({
  resolve: {
    alias: paqueteFijo ? [{ find: /^.*contenido\/22123-ciencies-experimentals-1\/paquete\.json$/, replacement: fileURLToPath(new URL(paqueteFijo, import.meta.url)) }] : [],
  },
  plugins: [
    preact(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      includeAssets: ['favicon.svg', 'fonts/*.woff2', 'iconos/apple-touch-icon.png'],
      manifest: {
        id: '/',
        name: 'Brot',
        short_name: 'Brot',
        description: 'Estudia tus asignaturas del grado de Educación',
        lang: 'es',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        background_color: '#f2f2f7',
        theme_color: '#f2f2f7',
        icons: [
          { src: '/iconos/icono-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/iconos/icono-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/iconos/icono-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        screenshots: [
          { src: '/capturas/movil-inicio.png', sizes: '780x1688', type: 'image/png', form_factor: 'narrow', label: 'Inicio' },
          { src: '/capturas/movil-juegos.png', sizes: '780x1688', type: 'image/png', form_factor: 'narrow', label: 'Juegos' },
          { src: '/capturas/ancha-inicio.png', sizes: '1280x800', type: 'image/png', form_factor: 'wide', label: 'Inicio en pantalla grande' },
        ],
        shortcuts: [
          { name: 'Juegos', url: '/juegos', icons: [{ src: '/iconos/icono-192.png', sizes: '192x192' }] },
          { name: 'Exámenes', url: '/examenes', icons: [{ src: '/iconos/icono-192.png', sizes: '192x192' }] },
          { name: 'Apuntes', url: '/apuntes', icons: [{ src: '/iconos/icono-192.png', sizes: '192x192' }] },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        globIgnores: ['**/capturas/**', '**/arranque/**'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//],
        importScripts: ['push-sw.js'],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
      },
    }),
  ],
  // En desarrollo, /api va a la API local (node server/api.ts)
  server: { proxy: { '/api': 'http://127.0.0.1:8787' } },
  test: { environment: 'node', include: ['src/**/*.test.ts', 'scripts/**/*.test.ts', 'server/**/*.test.ts'] },
});
