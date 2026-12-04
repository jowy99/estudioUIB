// Bloque 6 (4-12-2026): juegos de preguntas. Definiciones, corrección visible, volver atrás y enlace a la teoría.
import { expect, test, type Page } from '@playwright/test';

async function empezar(page: Page): Promise<void> {
  await page.goto('/jugar?tipo=test&n=4');
  await page.waitForSelector('button.opt');
}

test('Definiciones se apaga al pasar a la siguiente pregunta', async ({ page }) => {
  await empezar(page);
  await page.locator('.g-def').click();
  await expect(page.locator('.g-def input')).toBeChecked();
  await page.locator('button.opt').first().click();
  await page.getByRole('button', { name: /Siguiente/ }).click();
  await expect(page.locator('.ghead .count')).toContainText('2/');
  await expect(page.locator('.g-def input')).not.toBeChecked();
});

test('tras responder, la correcta y la elegida siguen a la vista hasta pulsar Siguiente', async ({ page }) => {
  await empezar(page);
  await page.locator('button.opt').first().click();
  await page.waitForTimeout(1500);
  await page.locator('button.opt.right').scrollIntoViewIfNeeded();
  const r = await page.evaluate(() =>
    [...document.querySelectorAll('button.opt.right, button.opt.wrong')].map(o => {
      const b = o.getBoundingClientRect();
      const c = document.elementFromPoint(b.x + b.width / 2, b.y + Math.min(b.height / 2, 12));
      return { cls: o.className, libre: !!c && o.contains(c) };
    }));
  expect(r.some(x => x.cls.includes('right'))).toBe(true);
  for (const x of r) expect(x.libre, x.cls).toBe(true);
});

test('«← Anterior» abre la pregunta anterior ya respondida, solo para verla', async ({ page }) => {
  await empezar(page);
  await expect(page.getByRole('button', { name: /Anterior/ })).toBeDisabled();
  await page.locator('button.opt').first().click();
  await page.getByRole('button', { name: /Siguiente/ }).click();
  await expect(page.locator('.ghead .count')).toContainText('2/');
  await expect(page.locator('button.opt.right')).toHaveCount(0);
  await page.getByRole('button', { name: /Anterior/ }).click();
  await expect(page.locator('.ghead .count')).toContainText('1/');
  await expect(page.locator('button.opt.right')).toHaveCount(1);
  for (const o of await page.locator('button.opt').all()) await expect(o).toBeDisabled();
  await page.getByRole('button', { name: /Siguiente/ }).click();
  await expect(page.locator('.ghead .count')).toContainText('2/');
  await expect(page.locator('button.opt').first()).toBeEnabled();
});

test('«¿Por qué?» salta al fragmento de la teoría y lo resalta', async ({ page }) => {
  test.setTimeout(90_000);
  let probadas = 0;
  for (let k = 0; k < 6; k++) {
    await empezar(page);
    await page.locator('button.opt').first().click();
    const enlace = page.locator('a.linkish', { hasText: 'Por qué' }).first();
    await expect(enlace).toBeVisible();
    const href = (await enlace.getAttribute('href')) ?? '';
    if (!new URL(href, 'http://x').searchParams.has('resaltar')) continue;
    probadas++;
    await enlace.click();
    await expect(page).toHaveURL(/\/teoria\//);
    await expect.poll(() => page.evaluate(() => {
      const f = document.querySelector('.frag-resaltado');
      if (!f) return !!document.querySelector('.avisos')?.textContent?.includes('fragmento');
      const b = f.getBoundingClientRect();
      return b.top >= 0 && b.top < innerHeight && getComputedStyle(f).backgroundColor !== 'rgba(0, 0, 0, 0)';
    }), { timeout: 6000, message: href }).toBe(true);
  }
  expect(probadas).toBeGreaterThan(0);
});
