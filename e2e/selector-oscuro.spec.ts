// 17-12-2026: el selector de asignatura salió de Juegos; en oscuro debe verse igual de bien en Apuntes y Exámenes.
import { expect, test, type Page } from '@playwright/test';

async function ratios(page: Page) {
  await page.locator('button.asb').click();
  await expect(page.locator('.asb-m .opc')).toHaveCount(6);
  return page.locator('.asb-m .opc:not(:disabled) .ini').evaluateAll(els => els.map(el => {
    const luz = (css: string) => {
      const [r, g, b] = css.match(/[\d.]+/g)!.map(Number).map(v => { const x = v / 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; });
      return .2126 * r! + .7152 * g! + .0722 * b!;
    };
    const s = getComputedStyle(el);
    const [a, b] = [luz(s.color), luz(s.backgroundColor)].sort((x, y) => y - x);
    return { ratio: (a! + .05) / (b! + .05), texto: s.color };
  }));
}

test('Exámenes en oscuro: las iniciales del selector se leen (≥4,5:1) y tocar fuera lo cierra', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/examenes');
  const r = await ratios(page);
  expect(r.length).toBeGreaterThan(0);
  // Texto casi negro sobre el color claro de la asignatura: es lo que ponen las reglas del tema oscuro.
  for (const x of r) { expect(x.ratio).toBeGreaterThanOrEqual(4.5); expect(x.texto).toBe('rgb(11, 16, 32)'); }
  // El oyente se registra tras el pintado: reintenta hasta que cierre.
  await expect(async () => {
    await page.locator('.p-examenes h1, main h1').first().click();
    await expect(page.locator('.asb-m')).toBeHidden({ timeout: 500 });
  }).toPass({ timeout: 5000 });
});

test('Apuntes en oscuro: las iniciales del selector se leen (≥4,5:1)', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/apuntes');
  await page.locator('.jg-sel-card:not(.off)').first().click();
  const r = await ratios(page);
  expect(r.length).toBeGreaterThan(0);
  // Texto casi negro sobre el color claro de la asignatura: es lo que ponen las reglas del tema oscuro.
  for (const x of r) { expect(x.ratio).toBeGreaterThanOrEqual(4.5); expect(x.texto).toBe('rgb(11, 16, 32)'); }
});
