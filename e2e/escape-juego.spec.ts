// Juego de partes: Escape sale del juego aunque el foco no esté dentro del dibujo.
import { expect, test } from '@playwright/test';

test('Escape sale del juego con el foco fuera del dibujo', async ({ page }) => {
  await page.goto('/jugar?tipo=parte&diagrama=cel-animal');
  await page.waitForSelector('.dg-reto');
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press('Escape');
  await expect(page.locator('.dg-reto')).toHaveCount(0);
});
