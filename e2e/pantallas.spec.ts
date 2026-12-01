// Cada pantalla carga sin errores, sin desborde horizontal y en claro y oscuro.
import { expect, test, type Page } from '@playwright/test';

const RUTAS = ['/', '/estudiar', '/asignatura/22123-ciencies-experimentals-1', '/teoria/t4-1-1', '/esquema/t4', '/esquema/t4?vista=mapa',
  '/juegos', '/juegos/test', '/juegos/mudo', '/jugar?tipo=test', '/jugar?tipo=vf', '/jugar?tipo=relaciona', '/jugar?tipo=huecos', '/jugar?tipo=clasificar',
  '/jugar?tipo=mudo&diagrama=flor', '/jugar?tipo=explica', '/examenes', '/examen?n=10', '/apuntes', '/apuntes#notas', '/errores', '/semana', '/repaso/5', '/no-existe'];

async function desborde(page: Page) {
  return page.evaluate(() => {
    const W = document.documentElement.clientWidth;
    return [...document.querySelectorAll('main *')].filter(el => {
      const r = el.getBoundingClientRect(), s = getComputedStyle(el);
      if (!r.width || s.position === 'fixed' || el.closest('svg')) return false;
      for (let p = el.parentElement; p; p = p.parentElement) { const o = getComputedStyle(p).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden') return false; }
      return r.right > W + 1;
    }).map(el => `${el.tagName.toLowerCase()}.${el.className}`).slice(0, 5);
  });
}

for (const tema of ['light', 'dark'] as const) {
  for (const ruta of RUTAS) {
    test(`${ruta} (${tema})`, async ({ page }) => {
      const errores: string[] = [];
      page.on('pageerror', e => errores.push(e.message));
      page.on('console', m => { if (m.type() === 'error' && !/\/api\/|Failed to load resource/.test(m.text())) errores.push(m.text()); });
      await page.addInitScript(t => localStorage.setItem('tema', t), tema);
      await page.goto(ruta);
      await expect(page.locator('main')).not.toContainText('Cargando…', { timeout: 10_000 });
      await expect(page.getByText('Algo se ha torcido')).toHaveCount(0);
      expect(await desborde(page)).toEqual([]);
      expect(errores).toEqual([]);
    });
  }
}
