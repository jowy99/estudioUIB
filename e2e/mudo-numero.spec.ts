// Mudo: el número actual mide 22 px en móvil y 30 px en escritorio.
import { expect, test } from '@playwright/test';

const CASOS: Array<[number, number]> = [[320, 22], [390, 22], [640, 22], [768, 30], [1280, 30], [1920, 30]];

for (const [ancho, lado] of CASOS) test(`Mudo: el número actual mide ${lado} px a ${ancho} px`, async ({ page }) => {
  await page.setViewportSize({ width: ancho, height: 900 });
  await page.goto('/jugar?tipo=mudo&diagrama=cel-animal');
  const num = page.locator('.mu-num.mu-actual');
  await expect(num).toBeVisible();
  const caja = await num.boundingBox();
  expect(caja).not.toBeNull();
  expect(Math.round(caja!.width)).toBe(lado);
  expect(Math.round(caja!.height)).toBe(lado);
});
