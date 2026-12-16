// Mejoras de móvil elegidas sobre las maquetas (1, 3, 4, 5 y 9): solo por debajo de 700 px.
import { test, expect } from '@playwright/test';

test.beforeEach(({ page }) => {
  test.skip(page.viewportSize()!.width >= 700, 'solo móvil');
});

test('teoría: «Entendido» no se parte', async ({ page }) => {
  await page.goto('/teoria/ef-t1-1-1');
  const lineas = await page.locator('.pista button').evaluate(b => {
    const r = document.createRange();
    r.selectNodeContents(b);
    return new Set([...r.getClientRects()].map(c => Math.round(c.top))).size;
  });
  expect(lineas).toBe(1);
});

test('teoría: las cuatro herramientas van en una fila de iconos (2×2 por debajo de 360 px)', async ({ page }) => {
  await page.goto('/teoria/ef-t1-1-1');
  const herr = page.locator('.herr').locator('a:visible, button:visible');
  await expect(herr).toHaveCount(4);
  const cajas = await Promise.all([0, 1, 2, 3].map(async i => (await herr.nth(i).boundingBox())!));
  const columnas = page.viewportSize()!.width < 360 ? 2 : 4;
  for (const [i, c] of cajas.entries()) {
    expect(Math.abs(c.y - cajas[i - (i % columnas)]!.y)).toBeLessThan(1);
    expect(c.height).toBeGreaterThanOrEqual(56);
  }
  expect(new Set(cajas.map(c => Math.round(c.y))).size).toBe(4 / columnas);
  const recortados = await herr.evaluateAll(es => es.filter(e => e.scrollWidth > e.clientWidth + 1).length);
  expect(recortados).toBe(0);
});

test('corrección: la explicación y «Siguiente» quedan a la vista en una hoja', async ({ page }) => {
  await page.goto('/repaso/5');
  await expect(page.locator('.corr')).toHaveCount(0);   // sin responder no hay corrección
  await page.locator('.opts .opt').first().click();
  const hoja = page.locator('.hoja');
  await expect(hoja.locator('.corr')).toBeVisible();
  await expect(hoja).toHaveCSS('position', 'fixed');
  await expect(hoja.locator('.corr h2')).toBeInViewport({ ratio: 1 });
  await expect(hoja.locator('.gnav .btn.primary')).toBeInViewport({ ratio: 1 });
  const barra = (await page.locator('nav.tabs').boundingBox())!;
  const caja = (await hoja.boundingBox())!;
  expect(caja.y + caja.height).toBeLessThanOrEqual(barra.y);
});

test('buscador: cada término y apartado dice de qué tema sale', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Cargando…')).toHaveCount(0);   // el buscador se monta con los datos: un clic antes se pierde
  await page.getByRole('button', { name: /buscar/i }).first().click();
  await page.getByRole('searchbox').fill('condició');
  const filas = page.locator('.bx-fila:has(.bx-ic.t), .bx-fila:has(.bx-ic.a)');
  await filas.first().waitFor();
  const sinDonde = await filas.evaluateAll(es => es.filter(e => !/Tema \d/.test(e.querySelector('.bx-donde')?.textContent ?? '')).length);
  expect(sinDonde).toBe(0);
});

test('barra de abajo: nombres siempre visibles y misma altura', async ({ page }) => {
  await page.goto('/');
  const textos = page.locator('nav.tabs .tab-txt');
  await expect(textos).toHaveCount(await page.locator('nav.tabs a').count());
  for (const t of await textos.all()) {
    await expect(t).toBeVisible();
    expect((await t.boundingBox())!.width).toBeGreaterThan(10);
  }
  expect(Math.round((await page.locator('nav.tabs a').first().boundingBox())!.height)).toBe(48);
});
