import { expect, test } from '@playwright/test';

test('los términos subrayados son inline, accesibles por teclado y abren el glosario', async ({ page }) => {
  await page.goto('/teoria/t4-1-1');
  await page.waitForSelector('.term', { state: 'attached' });
  const t = page.locator('.term:visible').first();
  await expect(t).toHaveCSS('display', 'inline');
  await expect(t).toHaveAttribute('role', 'button');
  await expect(t).toHaveAttribute('tabindex', '0');
  await t.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.gloss.show')).toBeVisible();
});

test('teoría no tiene barra de progreso arriba', async ({ page }) => {
  await page.goto('/teoria/ef-t1-1-1');
  await expect(page.locator('.p-teoria')).toBeVisible();
  await expect(page.locator('.lectura')).toHaveCount(0);
});

test('Preguntar a Claude y Concentración están una sola vez a la vista: en la barra de lectura o en la fila de herramientas', async ({ page }) => {
  await page.goto('/teoria/t4-1-1');
  await expect(page.locator('.p-teoria')).toBeVisible();
  const barra = page.locator('.readbar');
  const enBarra = await barra.isVisible();
  for (const nombre of ['Preguntar a Claude', 'Concentración']) {
    const enBarraBtn = barra.locator(`button[aria-label="${nombre}"]`);
    const enFilaBtn = page.locator('.tools button.tool-d', { hasText: nombre });
    await expect(enBarraBtn).toHaveCount(1);
    expect(await enBarraBtn.isVisible()).toBe(enBarra);
    expect(await enFilaBtn.isVisible()).toBe(!enBarra);
  }
  if (enBarra) await expect(page.locator('.readbar .mid').first()).toBeVisible();
  await expect(page.locator('.vistas-movil, .toc-vistas').getByRole('link', { name: /Esquema/ }).first()).toBeAttached();
});
