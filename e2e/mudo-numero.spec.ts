// Mudo: el número activo mide 22 px y 24 px cuando el lienzo tiene 600 px de contenido o más.
import { expect, test } from '@playwright/test';

const CASOS: Array<[number, number]> = [[320, 22], [390, 22], [1280, 24], [1920, 24]];

for (const [ancho, lado] of CASOS) test(`Mudo: el número actual mide ${lado} px a ${ancho} px`, async ({ page }) => {
  await page.setViewportSize({ width: ancho, height: 900 });
  await page.goto('/jugar?tipo=mudo&diagrama=cel-animal');
  const num = page.locator('.mv-zona .mv-chapa.act');
  await expect(num).toBeVisible();
  const caja = await num.boundingBox();
  expect(caja).not.toBeNull();
  expect(Math.round(caja!.width)).toBe(lado);
  expect(Math.round(caja!.height)).toBe(lado);
});

test('Mudo: el número actual mide 24 px solo si el lienzo tiene 600 px de contenido', async ({ page }) => {
  await page.goto('/jugar?tipo=mudo&diagrama=cel-animal');
  for (const ancho of [600, 640, 700, 768]) {
    await page.setViewportSize({ width: ancho, height: 900 });
    const w = await page.locator('.mv-lienzo').evaluate(e => {
      const s = getComputedStyle(e);
      return Math.round(e.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight));
    });
    const num = page.locator('.mv-zona .mv-chapa.act');
    await expect(num).toBeVisible();
    await expect.poll(async () => Math.round((await num.boundingBox())?.width ?? 0)).toBe(w >= 600 ? 24 : 22);
  }
});
