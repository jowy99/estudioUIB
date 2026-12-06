// Mudo: el número actual mide 22 px en móvil y 24 px desde 640 px (variante A).
import { expect, test } from '@playwright/test';

const CASOS: Array<[number, number]> = [[320, 22], [390, 22], [639, 22], [640, 24], [768, 24], [1280, 24], [1920, 24]];

for (const [ancho, lado] of CASOS) test(`Mudo: el número actual mide ${lado} px a ${ancho} px`, async ({ page }) => {
  await page.setViewportSize({ width: ancho, height: 900 });
  await page.goto('/jugar?tipo=mudo&diagrama=cel-animal');
  const num = page.locator('.mu-actual');
  await expect(num).toBeVisible();
  const caja = await num.boundingBox();
  expect(caja).not.toBeNull();
  expect(Math.round(caja!.width)).toBe(lado);
  expect(Math.round(caja!.height)).toBe(lado);
});
