// Bloque 6: la preferencia vieja «brot-ver-definiciones» ya no se lee; se borra al cargar la web.
import { expect, test } from '@playwright/test';

test('la clave vieja brot-ver-definiciones se borra al cargar', async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('prueba-sembrada')) {
      localStorage.setItem('brot-ver-definiciones', '1');
      sessionStorage.setItem('prueba-sembrada', '1');
    }
  });
  await page.goto('/');
  await expect.poll(() => page.evaluate(() => localStorage.getItem('brot-ver-definiciones'))).toBeNull();
});
