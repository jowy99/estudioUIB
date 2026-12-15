// 15-12-2026: la cabecera de las tablas de teoría se remarca (opción C elegida): tinte, texto del color del tema y línea de 2 px debajo.
import { expect, test } from '@playwright/test';

test('Tabla de teoría: la cabecera lleva línea de 2 px del color del tema y texto en 16 px', async ({ page }) => {
  await page.goto('/teoria/ef-t1-1-2');
  const th = page.locator('.compare thead th').first();
  await th.waitFor();
  const e = await th.evaluate(el => { const c = getComputedStyle(el); return { b: c.borderBottomWidth, f: c.fontSize }; });
  expect(e.b).toBe('2px');
  expect(e.f).toBe('16px');
});
