// Encuentra la parte (#27): la chapa con el número no tapa su parte ni otras; va unida por una línea a un punto.
import { expect, test } from '@playwright/test';

const DIAGRAMAS = ['flor', 'cel-animal', 'cel-vegetal'];

for (const diagrama of DIAGRAMAS) test(`Parte ${diagrama}: las chapas no pisan puntos ni otras chapas y quedan en el dibujo`, async ({ page }) => {
  await page.goto(`/jugar?tipo=parte&diagrama=${diagrama}`);
  await page.waitForSelector('.dg-reto');
  await page.locator('.num.vis .circ').first().waitFor();
  const N = await page.locator('.dg-lista button').count();
  for (let paso = 0; paso < N; paso++) {
    const m = await page.evaluate(() => {
      const caja = (e: Element) => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom }; };
      return {
        chapas: [...document.querySelectorAll('.num.vis .circ')].map(caja),
        puntos: [...document.querySelectorAll('.num.vis .punto')].map(caja),
        guias: document.querySelectorAll('.num.vis .guia').length,
        lienzo: caja(document.querySelector('.dg-svg svg')!),
      };
    });
    expect(m.puntos.length).toBe(m.chapas.length);
    expect(m.guias).toBe(m.chapas.length);
    const cruza = (a: typeof m.lienzo, b: typeof m.lienzo) => a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t;
    for (let i = 0; i < m.chapas.length; i++) {
      const c = m.chapas[i]!;
      expect(c.l).toBeGreaterThanOrEqual(m.lienzo.l - 1); expect(c.r).toBeLessThanOrEqual(m.lienzo.r + 1);
      expect(c.t).toBeGreaterThanOrEqual(m.lienzo.t - 1); expect(c.b).toBeLessThanOrEqual(m.lienzo.b + 1);
      for (let j = i + 1; j < m.chapas.length; j++) expect(cruza(c, m.chapas[j]!), `chapas ${i + 1} y ${j + 1}`).toBe(false);
      for (const [q, p] of m.puntos.entries()) expect(cruza(c, p), `chapa ${i + 1} sobre el punto ${q + 1}`).toBe(false);
    }
    // Acierta: prueba nombres de la lista hasta que el número de hechas suba.
    const antes = await page.locator('.dg-lista button.hecho').count();
    const botones = page.locator('.dg-lista button:not(.hecho)');
    const libres = await botones.count();
    for (let i = 0; i < libres; i++) {
      if ((await page.locator('.dg-lista button.hecho').count()) > antes) break;
      await botones.nth(i).click(); await page.waitForTimeout(150);
    }
    await expect(page.locator('.dg-lista button.hecho')).toHaveCount(antes + 1);
    const sig = page.locator('.dg-sig');
    if (paso < N - 1 && await sig.isEnabled()) await sig.click();
  }
});
