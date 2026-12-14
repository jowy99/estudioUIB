// En el examen no se ve el pie de la web (la barra fija Anterior/Siguiente lo tapaba); en el resto de pantallas sigue.
import { expect, test } from '@playwright/test';

test('Examen: el pie de la web no se muestra en escritorio', async ({ page }, info) => {
  test.skip(Number(info.project.name) < 1000 || !/^\d+$/.test(info.project.name));
  await page.goto('/examen?n=10');
  await page.waitForSelector('.ex-nav');
  await expect(page.locator('.pie')).toBeHidden();
});

test('Resto de pantallas: el pie sigue visible en escritorio', async ({ page }, info) => {
  test.skip(Number(info.project.name) < 1000 || !/^\d+$/.test(info.project.name));
  await page.goto('/juegos?asig=ce1');
  await page.waitForSelector('main');
  await expect(page.locator('.pie')).toBeVisible();
});
