// 16-12-2026: la partida rápida muestra la cantidad real y la unidad correcta por juego.
import { expect, test } from '@playwright/test';

test.use({ storageState: { cookies: [], origins: [{ origin: 'http://127.0.0.1:4180', localStorage: [{ name: 'brot-juegos-asignatura', value: '{"id":"ef","fecha":"2000-01-01T00:00:00.000Z"}' }] }] } });

test('Partida rápida: relaciona muestra «X términos de «…»»', async ({ page }) => {
  await page.goto('/juegos/relaciona');
  const rt = page.locator('span.jg-rt');
  await rt.waitFor();
  await expect(rt).toHaveText(/^\d+ términos? de «/);
});

test('Partida rápida: huecos muestra «X frases de «…»»', async ({ page }) => {
  await page.goto('/juegos/huecos');
  const rt = page.locator('span.jg-rt');
  await rt.waitFor();
  await expect(rt).toHaveText(/^\d+ frases? de «/);
});

test('Partida rápida: test muestra «X preguntas de «…»»', async ({ page }) => {
  await page.goto('/juegos/test');
  const rt = page.locator('span.jg-rt');
  await rt.waitFor();
  await expect(rt).toHaveText(/^\d+ preguntas? de «/);
});
