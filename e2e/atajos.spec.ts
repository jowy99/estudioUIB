// Atajos de teclado: `?` abre el diálogo, `Escape` y el botón lo cierran.
import { expect, test } from '@playwright/test';

test('`?` abre el diálogo de atajos', async ({ page }) => {
  await page.goto('/');
  await page.waitForSelector('main');
  await expect(page.getByText('Cargando…')).toHaveCount(0);
  await page.keyboard.press('?');
  await expect(page.getByRole('dialog', { name: 'Atajos de teclado' })).toBeVisible();
});

test('Escape cierra el diálogo de atajos', async ({ page }) => {
  await page.goto('/');
  await page.waitForSelector('main');
  await expect(page.getByText('Cargando…')).toHaveCount(0);
  await page.keyboard.press('?');
  await expect(page.getByRole('dialog', { name: 'Atajos de teclado' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Atajos de teclado' })).not.toBeVisible();
});

test('El botón Cerrar cierra el diálogo', async ({ page }) => {
  await page.goto('/');
  await page.waitForSelector('main');
  await expect(page.getByText('Cargando…')).toHaveCount(0);
  await page.keyboard.press('?');
  await expect(page.getByRole('dialog', { name: 'Atajos de teclado' })).toBeVisible();
  await page.getByRole('button', { name: 'Cerrar' }).click();
  await expect(page.getByRole('dialog', { name: 'Atajos de teclado' })).not.toBeVisible();
});

test('Escribir `?` en el buscador no abre el diálogo de atajos', async ({ page }) => {
  await page.goto('/');
  await page.waitForSelector('main');
  await expect(page.getByText('Cargando…')).toHaveCount(0);
  // El buscador se monta cuando llegan los datos: se repite la tecla hasta que abre.
  await expect(async () => {
    await page.keyboard.press('/');
    await expect(page.locator('dialog.bx-dialogo[open]')).toHaveCount(1, { timeout: 500 });
  }).toPass();
  await page.keyboard.press('?');
  await expect(page.getByRole('dialog', { name: 'Atajos de teclado' })).not.toBeVisible();
});
