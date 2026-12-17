// Cada pantalla carga sin errores, sin desborde horizontal y en claro y oscuro.
import { expect, test, type Page } from '@playwright/test';

const RUTAS = ['/', '/estudiar', '/asignatura/ce1', '/teoria/t4-1-1', '/esquema/t4', '/esquema/t4?vista=mapa',
  '/juegos', '/juegos?asig=ce1', '/juegos/test', '/juegos/mudo', '/jugar?tipo=test', '/jugar?tipo=vf', '/jugar?tipo=relaciona', '/jugar?tipo=huecos', '/jugar?tipo=clasificar',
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

/** Responsive: sin desplazamiento lateral, toques de 40 px o más, letra de 12,5 px o más y nada tapado por la barra inferior. */
async function revisar(page: Page) {
  return page.evaluate(() => {
    const vis = (el: Element) => { if (el.closest('details:not([open]) > :not(summary)')) return false; const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && s.opacity !== '0'; };
    const nombre = (el: Element) => `${el.tagName.toLowerCase()}.${(el.className || '').toString().split(' ')[0]} «${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 20)}»`;
    const pequenos = [...document.querySelectorAll('main a, main button, main summary, main [role=tab], main select')].filter(el => {
      if (!vis(el) || el.closest('.prose p, .prose li, .prose td, .toc ol, dialog:not([open]), .fb:not(.show)')) return false;
      const r = el.getBoundingClientRect(); return r.height < 40 || r.width < 40;
    }).map(nombre).slice(0, 5);
    // En móvil, los 4 rótulos bajo icono de Teoría van a 11 px, como los de la barra de abajo (diseño aprobado el 16-12).
    const letraPequena = [...document.querySelectorAll('main *')].filter(el => vis(el) && [...el.childNodes].some(n => n.nodeType === 3 && n.textContent!.trim()) && parseFloat(getComputedStyle(el).fontSize) < (innerWidth < 700 && el.closest('.p-teoria .herr') ? 10.9 : 12.4) && !el.closest('svg')).map(nombre).slice(0, 5);
    const barra = document.querySelector('.tabs'); let tapadoPorBarra = false;
    if (barra && vis(barra)) {
      scrollTo(0, document.documentElement.scrollHeight);
      const tope = barra.getBoundingClientRect().top;
      const ultimos = [...document.querySelectorAll('main *')].filter(el => vis(el) && getComputedStyle(el).position !== 'fixed' && !el.closest('.fb, .sel-barra, .readbar, .ex-nav, .arriba'));
      const fondo = Math.max(...ultimos.map(el => el.getBoundingClientRect().bottom));
      tapadoPorBarra = fondo > tope + 1;
      scrollTo(0, 0);
    }
    return { scrollLateral: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1, pequenos, letraPequena, tapadoPorBarra };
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
      if (ruta !== '/no-existe') await expect(page.locator('text.es-cod')).toHaveCount(0);   // ninguna ruta válida acaba en «no existe»
      expect(await desborde(page)).toEqual([]);
      expect(await revisar(page)).toEqual({ scrollLateral: false, pequenos: [], letraPequena: [], tapadoPorBarra: false });
      expect(errores).toEqual([]);
    });
  }
}
