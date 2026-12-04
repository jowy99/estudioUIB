import { expect, test } from '@playwright/test';

test('mapa conceptual: nombres sin recorte; árbol en móvil y radial ancho desde 768 px', async ({ page }, info) => {
  const ancho = page.viewportSize()!.width;
  test.skip(ancho > 1920);
  await page.goto('/esquema/t4?vista=mapa');
  const caja = page.locator('.es-mapa-caja');
  await expect(caja.locator('.es-nodo').first()).toBeVisible();

  const recortados = await caja.locator('.es-nodo span').evaluateAll(els => els.filter(e => getComputedStyle(e).overflow === 'hidden' || getComputedStyle(e).webkitLineClamp !== 'none').length);
  expect(recortados).toBe(0);

  if (ancho < 768) {
    await expect(caja.locator('.es-arbolmapa')).toHaveCount(1);
    await expect(caja.locator('.es-mapa')).toHaveCount(0);
    const cajaW = (await caja.boundingBox())!.width;
    const ramas = caja.locator('.es-rama');
    expect(await ramas.count()).toBeGreaterThan(0);
    for (const b of await ramas.evaluateAll(els => els.map(e => e.getBoundingClientRect().width))) expect(b).toBeGreaterThan(cajaW * 0.7);
  } else {
    await expect(caja.locator('.es-arbolmapa')).toHaveCount(0);
    const m = (await caja.locator('.es-mapa').boundingBox())!;
    expect(m.width).toBeGreaterThan(m.height);
  }
  void info;
});
