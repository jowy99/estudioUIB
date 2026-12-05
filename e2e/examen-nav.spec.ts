import { test, expect } from '@playwright/test';

test('examen: Anterior/Siguiente no pasan del margen lateral de 16 px (ni a 320 px)', async ({ page }) => {
  await page.goto('/examen?n=10');
  const botones = page.locator('.ex-nav .btn');
  await botones.first().waitFor({ state: 'attached' });
  const W = page.viewportSize()!.width;
  const cajas = await botones.evaluateAll(els => els.map(e => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right }; }));
  for (const c of cajas) {
    expect(c.l).toBeGreaterThanOrEqual(15.5);
    expect(c.r).toBeLessThanOrEqual(W - 15.5);
  }
});
