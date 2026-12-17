// 16-12-2026: la cabecera de Educació Física lleva de fondo el corredor (opción elegida).
// 17-12-2026: Biología (ce1) lleva de fondo el microscopio.
import { expect, test } from '@playwright/test';

test('Cabecera de Educació Física: dibujo del corredor detrás, dentro de la tarjeta', async ({ page }) => {
  await page.goto('/asignatura/ef');
  const art = page.locator('.p-asignatura .hero > svg.art');
  await expect(art).toHaveCount(1);
  const m = await art.evaluate(el => {
    const c = getComputedStyle(el), a = el.getBoundingClientRect(), h = el.parentElement!.getBoundingClientRect();
    return { pos: c.position, z: c.zIndex, op: Number(c.opacity), dentro: a.left >= h.left - 1 && a.right <= h.right + 1 && a.top >= h.top - 1 && a.bottom <= h.bottom + 1, scroll: document.documentElement.scrollWidth > innerWidth };
  });
  expect(m.pos).toBe('absolute');
  expect(m.z).toBe('-1');
  expect(m.op).toBeLessThan(.2);
  expect(m.dentro).toBe(true);
  expect(m.scroll).toBe(false);
});

test('Cabecera de Biología (ce1): dibujo del microscopio detrás, dentro de la tarjeta', async ({ page }) => {
  await page.goto('/asignatura/ce1');
  const art = page.locator('.p-asignatura .hero > svg.art');
  await expect(art).toHaveCount(1);
  const m = await art.evaluate(el => {
    const c = getComputedStyle(el), a = el.getBoundingClientRect(), h = el.parentElement!.getBoundingClientRect();
    return { pos: c.position, z: c.zIndex, op: Number(c.opacity), dentro: a.left >= h.left - 1 && a.right <= h.right + 1 && a.top >= h.top - 1 && a.bottom <= h.bottom + 1, scroll: document.documentElement.scrollWidth > innerWidth };
  });
  expect(m.pos).toBe('absolute');
  expect(m.z).toBe('-1');
  expect(m.op).toBeLessThan(.2);
  expect(m.dentro).toBe(true);
  expect(m.scroll).toBe(false);
});

test('Las cabeceras de arte miden 196×160 en móvil', async ({ page }) => {
  // A 320 px
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/asignatura/ef');
  let art = page.locator('.p-asignatura .hero > svg.art');
  await expect(art).toHaveCount(1);
  await expect(art).toBeVisible();
  let dim = await art.evaluate(el => { const r = el.getBoundingClientRect(); return { w: r.width, h: r.height }; });
  expect(dim.w).toBeCloseTo(196, 1);
  expect(dim.h).toBeCloseTo(160, 1);

  await page.goto('/asignatura/ce1');
  art = page.locator('.p-asignatura .hero > svg.art');
  await expect(art).toHaveCount(1);
  await expect(art).toBeVisible();
  dim = await art.evaluate(el => { const r = el.getBoundingClientRect(); return { w: r.width, h: r.height }; });
  expect(dim.w).toBeCloseTo(196, 1);
  expect(dim.h).toBeCloseTo(160, 1);

  // A 390 px
  await page.setViewportSize({ width: 390, height: 640 });
  await page.goto('/asignatura/ef');
  art = page.locator('.p-asignatura .hero > svg.art');
  await expect(art).toHaveCount(1);
  await expect(art).toBeVisible();
  dim = await art.evaluate(el => { const r = el.getBoundingClientRect(); return { w: r.width, h: r.height }; });
  expect(dim.w).toBeCloseTo(196, 1);
  expect(dim.h).toBeCloseTo(160, 1);

  await page.goto('/asignatura/ce1');
  art = page.locator('.p-asignatura .hero > svg.art');
  await expect(art).toHaveCount(1);
  await expect(art).toBeVisible();
  dim = await art.evaluate(el => { const r = el.getBoundingClientRect(); return { w: r.width, h: r.height }; });
  expect(dim.w).toBeCloseTo(196, 1);
  expect(dim.h).toBeCloseTo(160, 1);
});

for (const id of ['od', 'ap', 'mu', 'ti']) {
  test(`Cabecera sin apuntes (${id}): dibujo de fondo dentro de la tarjeta`, async ({ page }) => {
    await page.goto(`/asignatura/${id}`);
    const art = page.locator('.p-asignatura .hero > svg.art');
    await expect(art).toHaveCount(1);
    const m = await art.evaluate(el => {
      const c = getComputedStyle(el), a = el.getBoundingClientRect(), h = el.parentElement!.getBoundingClientRect();
      return { pos: c.position, z: c.zIndex, op: Number(c.opacity), dentro: a.left >= h.left - 1 && a.right <= h.right + 1 && a.top >= h.top - 1 && a.bottom <= h.bottom + 1, scroll: document.documentElement.scrollWidth > innerWidth };
    });
    expect(m).toEqual({ pos: 'absolute', z: '-1', op: expect.any(Number), dentro: true, scroll: false });
    expect(m.op).toBeLessThan(.2);
  });
}
