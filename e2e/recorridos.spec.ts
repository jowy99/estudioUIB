// Recorridos principales de estudio.
import { expect, test } from '@playwright/test';

test('test: responder muestra la corrección y queda en «Tu semana»', async ({ page }) => {
  await page.goto('/jugar?tipo=test&n=3');
  await page.locator('.opts .opt').first().click();
  await expect(page.locator('.corr')).toBeVisible();
  // Navegación dentro de la app (como al tocar un enlace), no recarga
  await page.evaluate(() => { history.pushState(null, '', '/semana'); dispatchEvent(new PopStateEvent('popstate')); });
  await expect(page.locator('.se-cifras .card').nth(2).locator('b')).toHaveText('1');
});

test('repaso: ofrece preguntas y se puede responder', async ({ page }) => {
  await page.goto('/repaso/5');
  await expect(page.locator('.qtext')).toBeVisible();
  await page.locator('.opts .opt').first().click();
  await expect(page.locator('.corr')).toBeVisible();
});

test('examen: entregar en blanco pide confirmación y da nota', async ({ page }) => {
  await page.goto('/examen?n=10');
  await page.locator('.opts .opt').first().click();
  await page.getByRole('button', { name: 'Entregar', exact: true }).first().click();
  await page.getByRole('button', { name: 'Entregar igualmente' }).click();
  await expect(page.getByText('sobre 10')).toBeVisible();
});

test('subrayar en Teoría y verlo en «Tus notas» de Apuntes', async ({ page }) => {
  await page.goto('/teoria/t4-1-1');
  await page.locator('.prose p').first().waitFor();
  // El oyente de la selección se registra tras el pintado: reintenta hasta que aparezca la barra.
  await expect(async () => {
    await page.evaluate(() => {
      const n = document.createTreeWalker(document.querySelector('.prose p')!, NodeFilter.SHOW_TEXT).nextNode()!;
      const r = document.createRange(); r.setStart(n, 0); r.setEnd(n, 25);
      getSelection()!.removeAllRanges(); getSelection()!.addRange(r);
    });
    await expect(page.locator('.sel-barra')).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 10_000 });
  await page.locator('.sel-barra').getByRole('button', { name: 'Subrayar' }).click();
  await expect(page.locator('.mis-notas .subs li')).toHaveCount(1);
  await page.goto('/apuntes#notas');
  await expect(page.locator('.ap-subs li')).toHaveCount(1);
});

test('«Jugar otra vez» empieza otra partida sin recargar la app', async ({ page }) => {
  await page.goto('/jugar?tipo=explica');
  await page.evaluate(() => { (window as unknown as { marca: number }).marca = 1; });
  for (let i = 0; i < 5; i++) {
    await page.getByRole('button', { name: 'Ver la explicación' }).click();
    await page.getByRole('button', { name: 'Me salió bien' }).click();
  }
  await page.getByRole('button', { name: 'Jugar otra vez' }).click();
  await expect(page.getByRole('button', { name: 'Ver la explicación' })).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { marca?: number }).marca)).toBe(1);
});

test('el tema oscuro se guarda', async ({ page }) => {
  await page.goto('/');
  const antes = await page.evaluate(() => document.documentElement.dataset.theme);
  await page.getByRole('button', { name: /tema|oscuro|claro/i }).first().click();
  await page.reload();
  expect(await page.evaluate(() => document.documentElement.dataset.theme)).not.toBe(antes);
});
