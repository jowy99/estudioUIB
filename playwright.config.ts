// Pruebas de interfaz: la versión compilada servida con vite preview, en los cuatro anchos de referencia.
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  timeout: 30_000,
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  use: { baseURL: 'http://127.0.0.1:4180', serviceWorkers: 'block', trace: 'off' },
  webServer: { command: 'pnpm -s build && pnpm -s preview --port 4180 --strictPort --host 127.0.0.1 --bypass-lock', url: 'http://127.0.0.1:4180', reuseExistingServer: false, timeout: 120_000 },
  projects: [
    { name: '320', use: { viewport: { width: 320, height: 700 } } },
    { name: '390', use: { viewport: { width: 390, height: 844 }, hasTouch: true } },
    { name: '1280', use: { viewport: { width: 1280, height: 800 } } },
    { name: '768', use: { viewport: { width: 768, height: 1024 }, hasTouch: true } },
    { name: '844-horizontal-tactil', use: { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true } },
    { name: '1024-tablet-tactil', use: { viewport: { width: 1024, height: 768 }, hasTouch: true, isMobile: true } },
    { name: '1024', use: { viewport: { width: 1024, height: 768 } } },
    { name: '1920', use: { viewport: { width: 1920, height: 1080 } } },
    { name: '2560', use: { viewport: { width: 2560, height: 1440 } } },
  ],
});
