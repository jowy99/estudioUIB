// Diagrama: si el dibujo no se puede cargar, se dice y no se queda en «Cargando…» para siempre.
import { expect, test } from '@playwright/test';

test('dibujo que no carga: aviso claro en vez de «Cargando dibujo…» eterno', async ({ page }) => {
  await page.route(u => /cel-animal/.test(u.pathname) && !u.pathname.startsWith('/jugar'), r => r.abort());
  await page.goto('/jugar?tipo=parte&diagrama=cel-animal');
  await expect(page.locator('.dg-cargando')).toContainText('No se pudo cargar el dibujo', { timeout: 8000 });
  await expect(page.locator('.dg-cargando')).not.toContainText('Cargando');
});
