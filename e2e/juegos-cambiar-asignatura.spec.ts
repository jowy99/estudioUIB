// 15-12-2026: «Cambiar asignatura» en Juegos es una tarjeta con menú (cambiar-b aprobada), no una píldora que vuelve a la portada.
import { expect, test } from '@playwright/test';

test('Juegos: la tarjeta de asignatura abre un menú con las 6 asignaturas y cambia sin salir', async ({ page }) => {
  await page.goto('/juegos');
  const portada = page.locator('.jg-sel-card:not(.off)').first();
  await portada.waitFor();
  await portada.click();
  const tarjeta = page.locator('button.asb');
  await expect(tarjeta).toBeVisible();
  await expect(tarjeta).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('.asb-m')).toBeHidden();
  await tarjeta.click();
  await expect(tarjeta).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('.asb-m .opc')).toHaveCount(6);
  await expect(page.locator('.asb-m .opc.on')).toHaveCount(1);
  expect(await page.locator('.asb-m .opc:disabled').count()).toBeGreaterThan(0);
  // El oyente de Escape se registra tras el pintado: reintenta la pulsación hasta que cierre.
  await expect(async () => {
    await page.keyboard.press('Escape');
    await expect(page.locator('.asb-m')).toBeHidden({ timeout: 500 });
  }).toPass({ timeout: 5000 });
  await expect(tarjeta).toHaveAttribute('aria-expanded', 'false');
});
