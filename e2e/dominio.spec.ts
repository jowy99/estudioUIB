// Dominio: cada concepto sale una sola vez en la rejilla de la asignatura.
import { expect, test } from '@playwright/test';

test('Dominio: sin fichas repetidas en la asignatura', async ({ page }) => {
  await page.goto('/asignatura/ce1');
  await page.waitForSelector('.dm-ficha', { state: 'attached' });
  const hrefs = await page.locator('a.dm-ficha').evaluateAll(els => els.map(e => e.getAttribute('href') ?? ''));
  expect(hrefs.length).toBeGreaterThan(0);
  expect(new Set(hrefs).size).toBe(hrefs.length);
});

test('Dominio: ninguna ficha enlazada lleva a una partida vacía', async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto('/asignatura/ce1');
  await page.waitForSelector('.dm-ficha', { state: 'attached' });
  const hrefs = await page.locator('a.dm-ficha').evaluateAll(els => els.map(e => e.getAttribute('href') ?? ''));
  expect(hrefs.length).toBeGreaterThan(0);
  for (const h of hrefs) {
    await page.goto(h);
    await page.waitForSelector('main');
    await expect(page.getByText('No hay preguntas para esta partida'), h).toHaveCount(0);
  }
});
