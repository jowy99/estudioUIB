import { test, expect } from '@playwright/test';

// Barra inferior (elegida opción D, 18-12): barra de 62 px y pestaña de 56 px, con aire vertical.
test('barra de pestañas: 62 px de alto y pestañas de 56 px en móvil', async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) >= 1000, 'La barra inferior es solo de móvil y tableta');
  await page.goto('/estudiar');
  const barra = page.locator('.tabs');
  await barra.waitFor({ state: 'visible' });
  const alto = await barra.evaluate(e => Math.round(e.getBoundingClientRect().height));
  const pestanas = await barra.locator('a').evaluateAll(els => els.map(e => Math.round(e.getBoundingClientRect().height)));
  // Apaisado táctil con poca altura: barra compacta, sin bajar del objetivo táctil de 44 px.
  const bajo = (page.viewportSize()?.height ?? 0) <= 500;
  expect(alto).toBe(bajo ? 54 : 62);
  for (const h of pestanas) expect(h).toBe(bajo ? 44 : 56);
});
