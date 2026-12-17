import { expect, test } from '@playwright/test';

test('los estados vacíos ofrecen el siguiente paso', async ({ page }) => {
  await page.goto('/errores');
  await expect(page.getByRole('link', { name: 'Hacer un test' })).toBeVisible();
  await page.goto('/semana');
  await expect(page.getByRole('link', { name: 'Empezar a estudiar' })).toBeVisible();
});

test('«Repasar solo estas» también trae los fallos de verdadero o falso', async ({ page }) => {
  await page.goto('/jugar?tipo=vf&n=4&semilla=7');
  // Responder siempre «verdadero»: la partida va equilibrada, así que la mitad son fallos.
  for (let i = 1; i <= 4; i++) {
    await expect(page.locator('.p-juego .count').last()).toHaveText(`${i}/4`);
    await page.getByRole('button', { name: 'Verdadero' }).click();
    await page.getByRole('button', { name: i < 4 ? 'Siguiente →' : 'Ver resultados' }).click();
  }
  await page.goto('/errores');
  const repasar = page.getByRole('link', { name: /^Repasar solo estas \(\d+\)$/ });
  const caja = (await repasar.boundingBox())!;
  expect(caja.height).toBeGreaterThanOrEqual(44);
  await repasar.click();
  await expect(page.getByText('¿Verdadero o falso?')).toBeVisible();
});
