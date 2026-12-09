// Mudo (variante A): chapas numeradas sobre el dibujo, sin pisarse, dentro del lienzo y sin nombres en el dibujo.
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { DIAGRAMAS, acertarTodas } from './mudo-util.ts';

function medir(page: Page) {
  return page.evaluate(() => {
    const caja = (e: Element) => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom }; };
    return {
      chapas: [...document.querySelectorAll('.mv-zona .mv-chapa')].map(caja),
      zona: caja(document.querySelector('.mv-zona')!),
      guias: document.querySelectorAll('.mv-guias polyline').length,
      anclas: document.querySelectorAll('.mv-ancla').length,
      act: document.querySelectorAll('.mv-chapa.act').length,
      nombresEnDibujo: [...document.querySelectorAll('.mv-dibujo svg *')].filter(e => e.children.length === 0 && /[A-Za-zÀ-ÿ]{3,}/.test(e.textContent ?? '')).length,
    };
  });
}

for (const [diagrama, N] of Object.entries(DIAGRAMAS)) {
  for (const ancho of [320, 1280]) test(`Mudo ${diagrama} ${ancho}: al inicio 1 chapa y al terminar N, sin solapamiento y dentro del lienzo`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: 900 });
    await page.goto(`/jugar?tipo=mudo&diagrama=${diagrama}`);
    await page.locator('.mv-chapa.act').waitFor();
    const inicio = await medir(page);
    expect(inicio.chapas.length).toBe(1);
    expect(inicio.act).toBe(1);
    expect(inicio.nombresEnDibujo).toBe(0);
    await acertarTodas(page, N);
    const m = await medir(page);
    expect(m.chapas.length).toBe(N);
    expect(m.act).toBe(0);
    expect(m.guias).toBe(m.anclas);
    expect(m.nombresEnDibujo).toBe(0);
    const cruza = (a: { l: number; r: number; t: number; b: number }, b: { l: number; r: number; t: number; b: number }) => a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t;
    const solapamientos: string[] = [];
    for (let i = 0; i < m.chapas.length; i++) for (let j = i + 1; j < m.chapas.length; j++) {
      if (cruza(m.chapas[i]!, m.chapas[j]!)) solapamientos.push(`${i + 1}-${j + 1}`);
    }
    expect(solapamientos).toEqual([]);
    for (const c of m.chapas) {
      expect(c.l).toBeGreaterThanOrEqual(m.zona.l - 1);
      expect(c.r).toBeLessThanOrEqual(m.zona.r + 1);
      expect(c.t).toBeGreaterThanOrEqual(m.zona.t - 1);
      expect(c.b).toBeLessThanOrEqual(m.zona.b + 1);
    }
  });
}

test('Mudo: la chapa activa usa el color de acento y letra de 12,4 px o más', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/jugar?tipo=mudo&diagrama=flor');
  const chapa = page.locator('.mv-zona .mv-chapa.act');
  await chapa.waitFor();
  const m = await chapa.evaluate(e => {
    const s = getComputedStyle(e);
    const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
    const sonda = document.createElement('span');
    sonda.style.color = accent;
    document.body.append(sonda);
    const esperado = getComputedStyle(sonda).color;
    sonda.remove();
    return { fondo: s.backgroundColor, esperado, letra: parseFloat(s.fontSize) };
  });
  expect(m.fondo).toBe(m.esperado);
  expect(m.letra).toBeGreaterThanOrEqual(12.4);
});
