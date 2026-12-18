// Solo-apuntes: la app muestra solo el texto técnico, sin selector Coloquial/Técnico.
import { expect, test } from '@playwright/test';

test('teoría no muestra registro ni simple', async ({ page }) => {
  await page.goto('/teoria/ef-t1-1-1');
  await expect(page.getByRole('group', { name: 'Registro del texto' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /oloquial/ })).toHaveCount(0);
  await expect(page.locator('.simple')).toHaveCount(0);
  await expect(page.locator('.prose')).toBeVisible();
});

test('Juegos no muestra botón Coloquial', async ({ page }) => {
  await page.goto('/juegos?asig=ce1');
  await expect(page.getByRole('button', { name: 'Coloquial' })).toHaveCount(0);
});
