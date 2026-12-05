// Bloque 6 · sesión 6: Intro con el foco en un botón activa ese botón, no «Siguiente».
import { expect, test, type Page } from '@playwright/test';

async function hastaSegundaRespondida(page: Page): Promise<void> {
  await page.goto('/jugar?tipo=test&n=4');
  await page.waitForSelector('button.opt');
  await page.locator('button.opt').first().click();
  await page.getByRole('button', { name: /Siguiente/ }).click();
  await expect(page.locator('.ghead .count')).toContainText('2/');
  await page.locator('button.opt').first().click();
  await expect(page.getByRole('button', { name: /Siguiente/ })).toBeEnabled();
  await page.locator('button.opt.right').waitFor();
  await page.waitForTimeout(200);   // deja que el oyente de teclado se renueve con la respuesta
}

test('Intro con el foco en «← Anterior» retrocede y no avanza', async ({ page }) => {
  await hastaSegundaRespondida(page);
  await page.getByRole('button', { name: /Anterior/ }).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.ghead .count')).toContainText('1/');
});

test('Intro con el foco fuera de los controles sigue avanzando', async ({ page }) => {
  await hastaSegundaRespondida(page);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press('Enter');
  await expect(page.locator('.ghead .count')).toContainText('3/');
});
