// Bloque 6: «¿Por qué?» cuando el término no está en el texto del apartado explica con lo que hay (definición + explicación), sin aviso de error.
import { expect, test, type Page } from '@playwright/test';

async function alPorQue(page: Page, id: string): Promise<void> {
  await page.goto(`/jugar?tipo=test&ids=${id}&n=1`);
  await page.waitForSelector('button.opt');
  await page.locator('button.opt').first().click();
  await page.locator('a.linkish', { hasText: 'Por qué' }).first().click();
  await expect(page).toHaveURL(/\/teoria\//);
  await expect(page.locator('.prose')).toBeVisible();
}

test('sin fragmento: recuadro con definición y explicación, sin aviso de error ni resaltado', async ({ page }) => {
  await alPorQue(page, 't8-q1');
  const panel = page.locator('.porque-panel');
  await expect(panel).toBeVisible();
  await expect(panel).toContainText('Metabolisme');
  await expect(panel).toContainText('conjunt de reaccions químiques');
  await expect(panel).toContainText('Els virus tenen genoma i evolucionen');
  await expect(page.locator('.avisos')).not.toContainText('No he encontrado');
  await expect(page.locator('.frag-resaltado')).toHaveCount(0);
  const caja = await panel.boundingBox();
  const ancho = await page.evaluate(() => innerWidth);
  expect(caja!.x).toBeGreaterThanOrEqual(0);
  expect(caja!.x + caja!.width).toBeLessThanOrEqual(ancho);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(await panel.evaluate(e => getComputedStyle(e).paddingLeft)).toBe('16px');
});

test('con fragmento: se resalta como siempre y no sale el recuadro', async ({ page }) => {
  await alPorQue(page, 't8-q2');
  await expect(page.locator('.frag-resaltado')).toHaveCount(1, { timeout: 6000 });
  await expect(page.locator('.porque-panel')).toHaveCount(0);
});
