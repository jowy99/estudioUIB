import { expect, test } from '@playwright/test';

test('quitar un subrayado se puede deshacer', async ({ page }) => {
  await page.goto('/teoria/t4-1-1');
  const parrafo = page.locator('.prose p').filter({ hasText: /\S{4,}\s+\S{4,}/ }).first();
  await parrafo.waitFor();
  await parrafo.evaluate(p => {
    const r = document.createRange();
    r.selectNodeContents(p);
    getSelection()!.removeAllRanges();
    getSelection()!.addRange(r);
  });
  await page.getByRole('button', { name: 'Subrayar', exact: true }).click();
  const lista = page.locator('.mis-notas ul.subs li');
  await expect(lista).toHaveCount(1);
  const texto = await lista.locator('span').innerText();

  await lista.getByRole('button', { name: /^Quitar el subrayado/ }).click();
  await expect(lista).toHaveCount(0);

  const deshacer = page.locator('.avisos').getByRole('button', { name: 'Deshacer' });
  await expect(deshacer).toBeVisible();
  const caja = (await deshacer.boundingBox())!;
  expect(caja.height).toBeGreaterThanOrEqual(44);
  await deshacer.click();
  await expect(lista).toHaveCount(1);
  await expect(lista.locator('span')).toHaveText(texto);
  await expect(deshacer).toHaveCount(0);
});
