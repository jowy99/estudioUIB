// Mudo guiado: un número cada vez, sin botones sobre el dibujo.
import { expect, test } from '@playwright/test';

test('Mudo guiado: un solo número y avanza al elegir nombre', async ({ page }) => {
  await page.goto('/jugar?tipo=mudo&diagrama=flor');
  await expect(page.locator('button.mu-num')).toHaveCount(0);
  await expect(page.locator('.mu-actual')).toHaveCount(1);
  await expect(page.locator('.mu-actual')).toHaveText('1');
  await page.locator('.mu-nombre').first().click();
  await expect(page.locator('.mu-actual')).toHaveText('2');
  await expect(page.locator('.count')).toHaveText('1/9');
});

test('Mudo guiado: asignar los 9 habilita Comprobar y muestra el resultado', async ({ page }) => {
  await page.goto('/jugar?tipo=mudo&diagrama=flor');
  for (let i = 0; i < 9; i++) await page.locator('.mu-nombre:not(.usado)').first().click();
  await expect(page.locator('.or-comprobar')).toBeEnabled();
  await page.locator('.or-comprobar').click();
  await expect(page.locator('.mu-total')).toBeVisible();
  await expect(page.locator('.mu-fijo')).toHaveCount(9);
});
