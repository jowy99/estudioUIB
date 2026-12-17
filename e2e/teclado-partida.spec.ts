// Los atajos 1-4 / V / F solo contestan cuando la tecla va dirigida a la pregunta.
import { expect, test, type Page } from '@playwright/test';

async function abrir(page: Page) {
  await page.goto('/jugar?tipo=vf&n=5');
  await expect(page.locator('.opts .opt').first()).toBeVisible();
  await page.waitForTimeout(300); // el atajo se engancha después de pintar
}
const contestadas = (page: Page) => page.locator('.opt.right, .opt.wrong');

test('Ctrl, Cmd y Alt no contestan la pregunta', async ({ page }) => {
  await abrir(page);
  for (const tecla of ['Control+f', 'Meta+v', 'Alt+1', 'Control+2']) await page.keyboard.press(tecla);
  await expect(contestadas(page)).toHaveCount(0);
});

test('Escribir en el buscador no contesta la pregunta de detrás', async ({ page }) => {
  await abrir(page);
  await page.keyboard.press('Control+k');
  await expect(page.locator('dialog[open] input')).toBeFocused();
  await page.keyboard.type('v1f2');
  await expect(contestadas(page)).toHaveCount(0);
});

test('Con la ayuda de atajos abierta no se contesta', async ({ page }) => {
  await abrir(page);
  await page.keyboard.press('?');
  await expect(page.getByRole('dialog', { name: 'Atajos de teclado' })).toBeVisible();
  await page.keyboard.press('1');
  await expect(contestadas(page)).toHaveCount(0);
});

test('La tecla sola sigue contestando', async ({ page }) => {
  await abrir(page);
  await expect(async () => {
    await page.keyboard.press('v');
    await expect(contestadas(page).first()).toBeVisible({ timeout: 500 });
  }).toPass();
});

test('Con el aviso de entregar abierto el teclado no contesta', async ({ page }) => {
  await page.goto('/examen?n=5');
  const aviso = page.getByRole('dialog', { name: 'Entregar el examen' });
  const siguiente = page.getByRole('button', { name: 'Siguiente' });
  await expect(siguiente).toBeVisible();
  while (await siguiente.isVisible()) await siguiente.click();
  await page.getByRole('navigation', { name: 'Preguntas' }).getByRole('button', { name: 'Entregar' }).click();
  await expect(aviso).toBeVisible();
  await page.waitForTimeout(300); // el atajo se vuelve a enganchar después de pintar
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('.p-examen .count')).toHaveText('5/5');
});
