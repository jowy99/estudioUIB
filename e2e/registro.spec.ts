// Punto 6 del bloque 6: interruptor «Coloquial / Técnico» arriba de cada apartado de Teoría.
import { expect, test } from '@playwright/test';

const RUTA = '/teoria/t4-1-2'; // sin versión coloquial en los datos actuales

test('por defecto coloquial; sin versión coloquial avisa y muestra el técnico', async ({ page }) => {
  await page.goto(RUTA);
  const grupo = page.getByRole('group', { name: 'Registro del texto' });
  await expect(grupo).toBeVisible();
  await expect(grupo.getByRole('button', { name: 'Coloquial' })).toHaveAttribute('aria-pressed', 'true');
  await expect(grupo.getByRole('button', { name: 'Técnico' })).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.reg-aviso')).toContainText('Todavía sin versión coloquial');
  await expect(page.locator('.prose')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Más sencillo' })).toHaveCount(0);
});

test('elegir Técnico quita el aviso y se recuerda al recargar', async ({ page }) => {
  await page.goto(RUTA);
  const grupo = page.getByRole('group', { name: 'Registro del texto' });
  await grupo.getByRole('button', { name: 'Técnico' }).click();
  await expect(grupo.getByRole('button', { name: 'Técnico' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.reg-aviso')).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('group', { name: 'Registro del texto' }).getByRole('button', { name: 'Técnico' })).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => localStorage.getItem('brot-registro'))).toBe('tecnico');
});

test('medidas: botones de 40 px con 16 px laterales y sin desbordar', async ({ page }) => {
  await page.goto(RUTA);
  const botones = page.getByRole('group', { name: 'Registro del texto' }).getByRole('button');
  await expect(botones).toHaveCount(2);
  for (let i = 0; i < 2; i++) {
    const b = botones.nth(i);
    const m = await b.evaluate(e => { const c = getComputedStyle(e); return { h: e.getBoundingClientRect().height, l: c.paddingLeft, r: c.paddingRight }; });
    expect(m.h).toBeGreaterThanOrEqual(40);
    expect(m.l).toBe('16px');
    expect(m.r).toBe('16px');
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
