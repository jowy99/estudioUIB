// 15-12-2026: elegir temas = cuadrícula (temas-b aprobada) con tarjeta ancha «Toda la asignatura».
import { expect, test } from '@playwright/test';

// EF (22121) tiene varios temas con test; ce1 solo uno y marcarlo equivale a «toda la asignatura».
test.use({ storageState: { cookies: [], origins: [{ origin: 'http://127.0.0.1:4180', localStorage: [{ name: 'brot-juegos-asignatura', value: '{"id":"ef","fecha":"2000-01-01T00:00:00.000Z"}' }] }] } });

test('Elegir temas: «Toda la asignatura» activa por defecto; marcar un tema la apaga y el botón lo dice', async ({ page }) => {
  await page.goto('/juegos/test');
  const todos = page.locator('button.cx.todos-w');
  await todos.waitFor();
  await expect(todos).toHaveAttribute('aria-pressed', 'true');
  const temas = page.locator('.cuad button.cx:not(.todos-w):not(:disabled)');
  expect(await temas.count()).toBeGreaterThan(0);
  const jugar = page.locator('button.jg-empezar');
  await expect(jugar).toContainText('toda la asignatura');
  await temas.first().click();
  await expect(todos).toHaveAttribute('aria-pressed', 'false');
  await expect(temas.first()).toHaveAttribute('aria-pressed', 'true');
  await expect(jugar).toContainText('1 tema');
  await todos.click();
  await expect(todos).toHaveAttribute('aria-pressed', 'true');
  await expect(temas.first()).toHaveAttribute('aria-pressed', 'false');
});
