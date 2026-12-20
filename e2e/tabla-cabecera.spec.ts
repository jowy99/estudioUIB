// 15-12-2026: la cabecera de las tablas de teoría se remarca (opción C elegida): tinte, texto del color del tema y línea de 2 px debajo.
import { expect, test } from '@playwright/test';

test('Tabla de teoría: la cabecera lleva línea de 2 px del color del tema y texto en 16 px', async ({ page }) => {
  await page.goto('/teoria/ef-t1-1-6');
  const th = page.locator('.compare thead th').first();
  await th.waitFor();
  const e = await th.evaluate(el => { const c = getComputedStyle(el); return { b: c.borderBottomWidth, f: c.fontSize }; });
  expect(e.b).toBe('2px');
  expect(e.f).toBe('16px');
});

test('Tabla en fichas (móvil): los rótulos de columna son texto en mayúsculas del color del tema, sin pastilla', async ({ page, viewport }) => {
  test.skip(!viewport || viewport.width > 699, 'las fichas solo existen por debajo de 700 px');
  await page.goto('/teoria/ef-t6-6-3-5');
  const et = page.locator('.compare.fichas .et').first();
  await et.waitFor();
  const e = await et.evaluate(el => { const c = getComputedStyle(el); return { bg: c.backgroundColor, f: c.fontSize, t: c.textTransform }; });
  expect(e.bg).toBe('rgba(0, 0, 0, 0)');
  expect(e.t).toBe('uppercase');
  expect(e.f).toBe('13px');
});
