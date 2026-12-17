import { expect, test, type Page } from '@playwright/test';

/** Marcas ya escritas en la base: hay que esperarlas antes de recargar la página. */
const marcasGuardadas = (page: Page) => page.evaluate(() => new Promise<number>((ok, mal) => {
  const abrir = indexedDB.open('brot');
  abrir.onerror = () => mal(abrir.error);
  abrir.onsuccess = () => {
    const bd = abrir.result;
    const pedir = bd.transaction('eventos').objectStore('eventos').index('tipo').count('marca');
    pedir.onsuccess = () => { bd.close(); ok(pedir.result); };
    pedir.onerror = () => mal(pedir.error);
  };
}));

test('marcar una pregunta como dudosa y repasarlas desde Para reforzar', async ({ page }) => {
  // Ir a una partida de V/F
  await page.goto('/jugar?tipo=vf&n=2&semilla=7');
  await expect(page.locator('.p-juego .count').last()).toHaveText('1/2');

  // Pulsar el botón Dudosa
  const btnDudosa = page.getByRole('button', { name: 'Dudosa' });
  await btnDudosa.click();
  await expect(btnDudosa).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => marcasGuardadas(page)).toBe(1);

  // Comprobar altura >= 44
  const m = await btnDudosa.evaluate(e => Math.round(e.getBoundingClientRect().height));
  expect(m).toBeGreaterThanOrEqual(44);

  // Ir a /errores y ver el texto de preguntas dudosas
  await page.goto('/errores');
  await expect(page.getByText('1 pregunta dudosa')).toBeVisible();

  // Pulsar el enlace Repasarlas
  const repasarDudosas = page.getByRole('link', { name: 'Repasarlas' });
  await repasarDudosas.click();
  await expect(page.getByText('¿Verdadero o falso?')).toBeVisible();

  // Comprobar que el último .count es 1/1
  const counts = page.locator('.p-juego .count');
  const ultimoCount = counts.last();
  await expect(ultimoCount).toHaveText('1/1');

  // Desmarcar como dudosa
  await page.goto('/jugar?tipo=vf&n=2&semilla=7');
  const btnDudosa2 = page.getByRole('button', { name: 'Dudosa' });
  await btnDudosa2.click();
  await expect(btnDudosa2).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(() => marcasGuardadas(page)).toBe(2);

  // Volver a /errores y comprobar que ya no aparece
  await page.goto('/errores');
  await expect(page.getByText('1 pregunta dudosa')).not.toBeVisible();
});
