import { expect, test } from '@playwright/test';

test('los términos subrayados son inline, accesibles por teclado y abren el glosario', async ({ page }) => {
  await page.goto('/teoria/t4-1-1');
  await page.waitForSelector('.term', { state: 'attached' });
  const t = page.locator('.term:visible').first();
  await expect(t).toHaveCSS('display', 'inline');
  await expect(t).toHaveAttribute('role', 'button');
  await expect(t).toHaveAttribute('tabindex', '0');
  await t.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.gloss.show')).toBeVisible();
});
