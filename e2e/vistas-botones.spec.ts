import { test, expect } from '@playwright/test';

test('botones Esquema/Mapa de Teoría: misma fila y mismo ancho; iconos en móvil, 44 px desde 700', async ({ page }, info) => {
  await page.goto('/teoria/t4-1-2');
  const enlaces = page.locator('.vistas-movil a');
  await enlaces.first().waitFor({ state: 'attached' });
  if (page.viewportSize()!.width >= 1120) { await expect(enlaces.first()).toBeHidden(); return; }
  const a = (await enlaces.nth(0).boundingBox())!;
  const b = (await enlaces.nth(1).boundingBox())!;
  const ancho = page.viewportSize()!.width;
  expect(Math.round(a.width)).toBe(Math.round(b.width));
  if (ancho < 700) {
    expect(a.height).toBeGreaterThanOrEqual(56);
    expect(b.height).toBeGreaterThanOrEqual(56);
  } else {
    expect(Math.round(a.height)).toBe(info.project.use.hasTouch ? 48 : 44);
    expect(Math.round(b.height)).toBe(info.project.use.hasTouch ? 48 : 44);
  }
  expect(Math.abs(a.y - b.y)).toBeLessThan(1);
});
