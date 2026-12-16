// 15-12-2026: «Cambiar asignatura» en Juegos es una tarjeta con menú (cambiar-b aprobada), no una píldora que vuelve a la portada.
import { expect, test } from '@playwright/test';

test('Juegos: la tarjeta de asignatura abre un menú con las 6 asignaturas y cambia sin salir', async ({ page }) => {
  await page.goto('/juegos');
  const portada = page.locator('.jg-sel-card:not(.off)').first();
  await portada.waitFor();
  await portada.click();
  const tarjeta = page.locator('button.asb');
  await expect(tarjeta).toBeVisible();
  await expect(tarjeta).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('.asb-m')).toBeHidden();
  await tarjeta.click();
  await expect(tarjeta).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('.asb-m .opc')).toHaveCount(6);
  await expect(page.locator('.asb-m .opc.on')).toHaveCount(1);
  expect(await page.locator('.asb-m .opc:disabled').count()).toBeGreaterThan(0);
  // El oyente de Escape se registra tras el pintado: reintenta la pulsación hasta que cierre.
  await expect(async () => {
    await page.keyboard.press('Escape');
    await expect(page.locator('.asb-m')).toBeHidden({ timeout: 500 });
  }).toPass({ timeout: 5000 });
  await expect(tarjeta).toHaveAttribute('aria-expanded', 'false');
});

test('Juegos en oscuro: las iniciales del menú usan el color claro de la asignatura y se leen (≥4,5:1)', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/juegos');
  const portada = page.locator('.jg-sel-card:not(.off)').first();
  await portada.waitFor();
  await portada.click();
  await page.locator('button.asb').click();
  await expect(page.locator('.asb-m .opc')).toHaveCount(6);
  const ratios = await page.locator('.asb-m .opc:not(:disabled) .ini').evaluateAll(els => els.map(el => {
    const luz = (css: string) => {
      const [r, g, b] = css.match(/[\d.]+/g)!.map(Number).map(v => { const x = v / 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; });
      return .2126 * r! + .7152 * g! + .0722 * b!;
    };
    const s = getComputedStyle(el);
    const [a, b] = [luz(s.color), luz(s.backgroundColor)].sort((x, y) => y - x);
    return (a! + .05) / (b! + .05);
  }));
  expect(ratios.length).toBeGreaterThan(0);
  for (const r of ratios) expect(r).toBeGreaterThanOrEqual(4.5);
});
