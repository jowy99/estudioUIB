// Bloque 6: «¿Por qué?» sin concepto: muestra panel con pasaje y explicación, sin definición.
import { expect, test } from '@playwright/test';

test('sin concepto con pasaje: panel con título y texto, sin definición ni aviso', async ({ page }) => {
  await page.goto('/teoria/t4-1-1?a=t8-q3');
  await expect(page.locator('.prose')).toBeVisible();
  const panel = page.locator('.porque-panel');
  await expect(panel).toBeVisible();
  await expect(panel).toContainText('Sobre esta pregunta');
  await expect(panel).toContainText('Un dels tres principis');
  await expect(panel).not.toContainText('Definición');
  await expect(page.locator('.frag-resaltado')).toHaveCount(0);
  await expect(page.locator('.avisos')).not.toContainText('No he encontrado');
  const caja = await panel.boundingBox();
  const ancho = await page.evaluate(() => innerWidth);
  expect(caja!.x).toBeGreaterThanOrEqual(0);
  expect(caja!.x + caja!.width).toBeLessThanOrEqual(ancho);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(await panel.evaluate(e => getComputedStyle(e).paddingLeft)).toBe('16px');
});

test('sin parámetros: sin panel porque no hay juego que lo dispare', async ({ page }) => {
  await page.goto('/teoria/t4-1-1');
  await expect(page.locator('.porque-panel')).toHaveCount(0);
});
