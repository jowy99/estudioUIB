// 16-12-2026: la cabecera de Educació Física lleva de fondo el corredor (opción elegida).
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

test('El corredor no sale en la cabecera de otras asignaturas', async ({ page }) => {
  await page.goto('/asignatura/ce1');
  await page.locator('.p-asignatura .hero h1').waitFor();
  await expect(page.locator('.p-asignatura .hero > svg.art')).toHaveCount(0);
});
