// 16-12-2026, repaso en iPhone: la barra abre el inicio de la sección y la asignatura se cambia igual en Juegos, Apuntes y Exámenes.
import { expect, test, type Page } from '@playwright/test';

const barra = (page: Page, nombre: string) => page.locator('nav[aria-label="Principal"]:visible').getByRole('link', { name: nombre });

test('barra: tocar Juegos estando en Juegos vuelve a elegir asignatura', async ({ page }) => {
  await page.goto('/juegos');
  await page.locator('.jg-sel-card:not(.off)').first().click();
  await expect(page.locator('button.asb')).toBeVisible();
  await barra(page, 'Juegos').click();
  await expect(page.locator('.jg-sel-card').first()).toBeVisible();
  await expect(page.locator('button.asb')).toBeHidden();
  expect(await page.evaluate(() => scrollY)).toBe(0);
});

test('barra: tocar Apuntes estando en Apuntes vuelve a elegir asignatura', async ({ page }) => {
  await page.goto('/apuntes');
  await page.locator('.jg-sel-card:not(.off)').first().click();
  await expect(page.locator('.ap-acciones')).toBeVisible();
  await barra(page, 'Apuntes').click();
  await expect(page.locator('.jg-sel-card').first()).toBeVisible();
});

test('Apuntes: la asignatura se cambia con la misma tarjeta que Juegos, separada del buscador', async ({ page }) => {
  await page.goto('/apuntes');
  await page.locator('.jg-sel-card:not(.off)').first().click();
  const tarjeta = page.locator('button.asb');
  await expect(tarjeta).toBeVisible();
  await expect(page.getByRole('button', { name: 'Cambiar de asignatura' })).toHaveCount(0);
  const a = (await tarjeta.boundingBox())!, b = (await page.locator('.ap-acciones').boundingBox())!;
  expect(b.y - (a.y + a.height)).toBeGreaterThanOrEqual(16);
  const antes = await tarjeta.locator('b').textContent();
  await tarjeta.click();
  await page.locator('.asb-m .opc:not(:disabled):not(.on)').first().click();
  await expect(tarjeta.locator('b')).not.toHaveText(antes!);
});

test('Exámenes: practicar usa la tarjeta de asignatura y la cuadrícula con «Toda la asignatura»', async ({ page }) => {
  await page.goto('/examenes');
  const zona = page.locator('.ex-modos');
  await expect(zona.locator('select')).toHaveCount(0);
  await zona.locator('button.asb').click();
  await zona.locator('.asb-m .opc', { hasText: 'Educació' }).click();
  const todos = zona.locator('button.cx.todos-w');
  await expect(todos).toHaveAttribute('aria-pressed', 'true');
  const temas = zona.locator('.cuad button.cx:not(.todos-w):not(:disabled)');
  await temas.first().click();
  await expect(todos).toHaveAttribute('aria-pressed', 'false');
  await expect(temas.first()).toHaveAttribute('aria-pressed', 'true');
  await todos.click();
  await expect(temas.first()).toHaveAttribute('aria-pressed', 'false');
});

test('Exámenes: temas a una columna a 320 y a dos a 390', async ({ page }) => {
  const columnas = () => page.locator('.ex-prac .cuad').evaluate(e => getComputedStyle(e).gridTemplateColumns.split(' ').length);
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/examenes');
  await expect(page.locator('.ex-prac .cuad')).toBeVisible();
  expect(await columnas()).toBe(1);
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await columnas()).toBe(2);
});
