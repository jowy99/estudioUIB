import { expect, test } from '@playwright/test';

test('sin clave: la tarjeta de avisos ofrece unir el dispositivo', async ({ page }) => {
  await page.route('**/api/push/clave', r => r.fulfill({ status: 401, body: '{}' }));
  await page.goto('/');
  await expect(page.locator('.av')).toBeVisible();
  await expect(page.locator('.av a.av-abrir')).toHaveAttribute('href', '/semana');
  await expect(page.locator('.av')).toContainText('Une este dispositivo');
});

test('con clave y servidor sin avisos: la tarjeta no sale', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('brot-clave-sync', 'x'));
  await page.route('**/api/push/clave', r => r.fulfill({ status: 401, body: '{}' }));
  await page.goto('/');
  await page.waitForTimeout(1000);
  await expect(page.locator('.av')).toHaveCount(0);
});
