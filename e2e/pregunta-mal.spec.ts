import { expect, test, type Page } from '@playwright/test';

/** Cuántas preguntas tiene una partida de V/F con todo el contenido. */
const total = async (page: Page) => {
  await page.goto('/jugar?tipo=vf&n=200&semilla=7');
  const count = page.locator('.p-juego .count').last();
  await expect(count).toHaveText(/^1\/\d+$/);
  return Number((await count.innerText()).split('/')[1]);
};

test('marcar una pregunta como mal: pasa a la siguiente y no vuelve a salir', async ({ page }) => {
  const antes = await total(page);
  const enlace = page.getByRole('button', { name: 'La pregunta está mal' });
  await expect(enlace).toHaveCount(0);   // solo después de responder
  await page.getByRole('button', { name: /Verdadero/ }).click();
  await enlace.click();

  const hoja = page.getByRole('dialog', { name: '¿Qué le pasa?' });
  const quitar = hoja.getByRole('button', { name: 'Marcar y quitar' });
  await expect(quitar).toBeDisabled();
  await hoja.getByRole('button', { name: 'Cancelar' }).click();
  await expect(hoja).not.toBeVisible();

  await enlace.click();
  const errata = hoja.getByRole('button', { name: 'Hay una errata' });
  expect(Math.round((await errata.boundingBox())!.height)).toBeGreaterThanOrEqual(52);
  await page.keyboard.press('3');
  await expect(errata).toHaveAttribute('aria-pressed', 'true');
  await quitar.click();
  await expect(hoja).not.toBeVisible();
  await expect(page.locator('.p-juego .count').last()).toHaveText(`2/${antes}`);

  await page.waitForTimeout(500);   // que la marca llegue a la base antes de recargar
  expect(await total(page)).toBe(antes - 1);
});

test('las marcadas salen en Para reforzar, con su respuesta, y se pueden recuperar', async ({ page }) => {
  const antes = await total(page);
  await page.getByRole('button', { name: /Verdadero/ }).click();
  await page.getByRole('button', { name: 'La pregunta está mal' }).click();
  await page.keyboard.press('2');
  await page.getByRole('button', { name: 'Marcar y quitar' }).click();
  await page.waitForTimeout(500);

  await page.goto('/errores');
  const card = page.locator('.mk-card');
  await expect(card.locator('.mk-n')).toHaveText('1 pregunta marcada como mal');
  await expect(card.locator('.mk-q')).not.toBeVisible();   // plegada
  await card.locator('summary').click();
  await expect(card.locator('.mk-q')).toBeVisible();
  await expect(card.getByText('No se entiende')).toBeVisible();
  await expect(card.locator('.mk-sol b')).toHaveText(/^Respuesta: (Verdadero|Falso)$/);
  const boton = card.getByRole('button', { name: 'Recuperar' });
  expect(Math.round((await boton.boundingBox())!.height)).toBeGreaterThanOrEqual(44);
  await boton.click();
  await expect(card).toHaveCount(0);
  await page.waitForTimeout(500);
  expect(await total(page)).toBe(antes);
});
