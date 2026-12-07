// Mudo (#26, variante A): punto pequeño + chapa con el número; el nombre va en la leyenda de debajo.
import { expect, test } from '@playwright/test';

const nombres = (page: import('@playwright/test').Page) => page.locator('.mu-nombres .mu-nombre');
const DIAGRAMAS = ['flor', 'saba', 'bolet', 'cel-procariota', 'cel-vegetal', 'cel-animal'];

for (const diagrama of DIAGRAMAS) test(`Mudo ${diagrama}: en cada paso las chapas no pisan otras chapas ni puntos y el nombre está en la leyenda`, async ({ page }) => {
  await page.goto(`/jugar?tipo=mudo&diagrama=${diagrama}`);
  await nombres(page).first().waitFor();
  const N = await nombres(page).count();
  for (let k = 0; k < N; k++) {
    await page.locator('.mu-actual').waitFor();   // el dibujo ya cargó y se midió
    // Cajas de chapas (acertadas + la que toca) y de puntos, y el lienzo.
    const medir = () => page.evaluate(() => {
      const caja = (e: Element) => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom }; };
      return {
        chapas: [...document.querySelectorAll('.mu-etq, .mu-actual')].map(caja),
        puntos: [...document.querySelectorAll('.mu-punto')].map(caja),
        lienzo: caja(document.querySelector('.mu-svg')!),
        leyenda: [...document.querySelectorAll('.mu-leyenda li')].map(e => e.textContent!.trim()),
        nombresEnDibujo: [...document.querySelectorAll('.mu-svg *')].filter(e => e.children.length === 0 && /[A-Za-zÀ-ÿ]{3,}/.test(e.textContent ?? '')).length,
      };
    });
    const m = await medir();
    expect(m.chapas.length).toBe(Math.min(k + 1, N));
    expect(m.leyenda.length).toBe(k);
    expect(m.nombresEnDibujo).toBe(0);
    const cruza = (a: typeof m.lienzo, b: typeof m.lienzo) => a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t;
    for (let i = 0; i < m.chapas.length; i++) {
      const c = m.chapas[i]!;
      expect(c.l).toBeGreaterThanOrEqual(m.lienzo.l - 1); expect(c.r).toBeLessThanOrEqual(m.lienzo.r + 1);
      expect(c.t).toBeGreaterThanOrEqual(m.lienzo.t - 1); expect(c.b).toBeLessThanOrEqual(m.lienzo.b + 1);
      for (let j = i + 1; j < m.chapas.length; j++) expect(cruza(c, m.chapas[j]!), `chapas ${i + 1} y ${j + 1}`).toBe(false);
      for (const [q, p] of m.puntos.entries()) expect(cruza(c, p), `chapa ${i + 1} sobre el punto ${q + 1}`).toBe(false);
    }
    // Con una chapa, el punto de su parte existe y la línea guía también.
    expect(m.puntos.length).toBe(Math.min(k + 1, N));
    // Acierta por orden: prueba nombres hasta que el contador avance.
    for (let i = 0; i < N + 1 - k; i++) {
      if ((await page.locator('.mu-leyenda li').count()) === k + 1) break;
      await nombres(page).nth(i).click(); await page.waitForTimeout(120);
    }
    await expect(page.locator('.mu-leyenda li')).toHaveCount(k + 1);
  }
});

test('Mudo: la chapa que toca lleva el color de la asignatura y letra de 12,4 px o más', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/jugar?tipo=mudo&diagrama=flor');
  const chapa = page.locator('.mu-actual');
  await chapa.waitFor();
  const m = await chapa.evaluate(e => {
    const s = getComputedStyle(e);
    const cx = getComputedStyle(document.documentElement).getPropertyValue('--cx').trim();
    const sonda = document.createElement('span');
    sonda.style.color = getComputedStyle(e).getPropertyValue('--cx').trim() || cx;
    document.body.append(sonda);
    const esperado = getComputedStyle(sonda).color;
    sonda.remove();
    return { fondo: s.backgroundColor, esperado, letra: parseFloat(s.fontSize) };
  });
  expect(m.fondo).toBe(m.esperado);
  expect(m.letra).toBeGreaterThanOrEqual(12.4);
});
