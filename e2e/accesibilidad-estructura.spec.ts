import { expect, test } from '@playwright/test';

test('la cabecera móvil es un punto de referencia', async ({ page }, info) => {
  test.skip(info.project.name !== '390', 'solo móvil');
  await page.goto('/');
  await expect(page.locator('header.mhead')).toBeVisible();
});

test('«Lo esencial» no se salta niveles de título', async ({ page }, info) => {
  test.skip(info.project.name !== '390', 'solo móvil');
  await page.goto('/teoria/ef-t6-6-3-5');
  await expect(page.locator('h2#tj-h')).toBeVisible();
});
