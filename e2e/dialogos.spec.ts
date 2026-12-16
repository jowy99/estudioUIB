// Diálogos: Escape cierra y el buscador se puede abrir otra vez.
import { expect, test } from '@playwright/test';

test('Buscador: tras cerrar con Escape se reabre con el botón y con Ctrl+K', async ({ page }) => {
  await page.goto('/');
  await page.waitForSelector('main');
  await expect(page.getByText('Cargando…')).toHaveCount(0);   // el buscador se monta con los datos: un clic antes se pierde
  const boton = page.getByRole('button', { name: /^Buscar/ }).first();
  await boton.click();
  await expect(page.locator('dialog.bx-dialogo[open]')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(150);   // deja que el estado de la pantalla se asiente (una persona tarda más)
  await expect(page.locator('dialog.bx-dialogo[open]')).toHaveCount(0);
  await boton.click();
  await expect(page.locator('dialog.bx-dialogo[open]')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(150);   // deja que el estado de la pantalla se asiente (una persona tarda más)
  await expect(page.locator('dialog.bx-dialogo[open]')).toHaveCount(0);
  await page.keyboard.press('Control+k');
  await expect(page.locator('dialog.bx-dialogo[open]')).toHaveCount(1);
});

test('Examen: Escape cierra el aviso de entrega', async ({ page }) => {
  await page.goto('/examen?n=10');
  await page.waitForSelector('main');
  await expect(page.getByText('Cargando…')).toHaveCount(0);   // el buscador se monta con los datos: un clic antes se pierde
  await page.getByRole('button', { name: /entregar/i }).first().click();
  await expect(page.locator('.fb[role="dialog"].show')).toHaveCount(1);
  await page.waitForTimeout(150);   // el escuchador de teclas se vuelve a registrar tras pintar
  await page.keyboard.press('Escape');
  await page.waitForTimeout(150);   // deja que el estado de la pantalla se asiente (una persona tarda más)
  await expect(page.locator('.fb[role="dialog"].show')).toHaveCount(0);
});

test('Nuevo simulacro: pulsar fuera lo cierra y al reabrirlo conserva lo escrito', async ({ page }) => {
  await page.goto('/examenes?nuevo=1');
  await expect(page.locator('dialog.ex-dialogo[open]')).toHaveCount(1);
  await page.locator('.ex-form input').first().fill('Parcial de teoría T1');
  await page.mouse.click(2, 2);
  await page.waitForTimeout(150);
  await expect(page.locator('dialog.ex-dialogo[open]')).toHaveCount(0);
  await page.getByRole('button', { name: /^(\+ )?Añadir/ }).first().click();
  await expect(page.locator('dialog.ex-dialogo[open]')).toHaveCount(1);
  await expect(page.locator('.ex-form input').first()).toHaveValue('Parcial de teoría T1');
});

test('Buscador: Ctrl+K lo reabre aunque llegue en la misma tarea en que se cierra (#33)', async ({ page }) => {
  await page.goto('/');
  await page.waitForSelector('main');
  await expect(page.getByText('Cargando…')).toHaveCount(0);   // el buscador se monta con los datos: un clic antes se pierde
  await page.getByRole('button', { name: /^Buscar/ }).first().click();
  await expect(page.locator('dialog.bx-dialogo[open]')).toHaveCount(1);
  await page.evaluate(() => {
    document.querySelector<HTMLDialogElement>('dialog.bx-dialogo')!.close();
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }));
  });
  await expect(page.locator('dialog.bx-dialogo[open]')).toHaveCount(1);
  await page.waitForTimeout(300);   // el evento `close` atrasado no debe cerrarlo
  await expect(page.locator('dialog.bx-dialogo[open]')).toHaveCount(1);
});
