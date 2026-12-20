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

test('teoría: Esquema y Mapa en una fila en el texto; Preguntar y Concentración en la barra de lectura', async ({ page }) => {
  await page.goto('/teoria/ef-t1-1-1');
  const herr = page.locator('.herr').locator('a:visible, button:visible');
  await expect(herr).toHaveCount(2);
  const cajas = await Promise.all([0, 1].map(async i => (await herr.nth(i).boundingBox())!));
  expect(Math.abs(cajas[0]!.y - cajas[1]!.y)).toBeLessThan(1);
  for (const c of cajas) expect(c.height).toBeGreaterThanOrEqual(56);
  const recortados = await herr.evaluateAll(es => es.filter(e => e.scrollWidth > e.clientWidth + 1).length);
  expect(recortados).toBe(0);
  for (const t of await herr.all()) expect(await t.evaluate(e => parseFloat(getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(13);
  await expect(page.locator('main .prose')).toHaveAttribute('lang', 'ca');
  for (const nombre of ['Preguntar a Claude', 'Concentración']) {
    const boton = page.locator('.readbar').getByRole('button', { name: nombre });
    await expect(boton).toBeInViewport({ ratio: 1 });
    const caja = (await boton.boundingBox())!;
    expect(Math.min(caja.width, caja.height)).toBeGreaterThanOrEqual(43.5);
  }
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

test('barra de abajo: por debajo de 360 px solo la activa lleva nombre; si no, todas', async ({ page }) => {
  await page.goto('/estudiar');
  const estrecha = page.viewportSize()!.width < 360;
  const enlaces = page.locator('nav.tabs a');
  await expect(enlaces).toHaveCount(5);
  for (const a of await enlaces.all()) {
    const activa = await a.getAttribute('aria-current') === 'page';
    if (!estrecha || activa) await expect(a.locator('.tab-txt')).toBeVisible();
    else await expect(a.locator('.tab-txt')).toBeHidden();
    const caja = (await a.boundingBox())!;
    expect(Math.round(caja.height)).toBe(estrecha ? 56 : 48);
    expect(caja.width).toBeGreaterThanOrEqual(44);
  }
  if (estrecha) await expect(page.locator('nav.tabs a[aria-current="page"]')).toHaveCSS('padding-left', '16px');
});

test('barra de abajo: la barra de lectura no la solapa', async ({ page }) => {
  await page.goto('/teoria/ef-t1-1-1');
  const lectura = (await page.locator('.readbar').boundingBox())!;
  const barra = (await page.locator('nav.tabs').boundingBox())!;
  expect(lectura.y + lectura.height).toBeLessThanOrEqual(barra.y);
});
