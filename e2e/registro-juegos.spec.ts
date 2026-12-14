import { expect, test } from '@playwright/test';

test('el selector de Juegos cambia, se guarda y sobrevive a recargar', async ({ page }) => {
  await page.goto('/juegos?asig=ce1');

  const coloquial = page.locator('.jg-reg:not(.jg-asig)').getByRole('button', { name: 'Coloquial' });
  const tecnico = page.locator('.jg-reg:not(.jg-asig)').getByRole('button', { name: 'Técnico' });

  await expect(page.locator('.jg-reg:not(.jg-asig)')).toHaveCSS('display', 'inline-grid');
  expect((await coloquial.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await expect(coloquial).toHaveAttribute('aria-pressed', 'true');
  await expect(tecnico).toHaveAttribute('aria-pressed', 'false');

  await tecnico.click();
  await expect(coloquial).toHaveAttribute('aria-pressed', 'false');
  await expect(tecnico).toHaveAttribute('aria-pressed', 'true');
  await expect(page.evaluate(() => localStorage.getItem('brot-registro'))).resolves.toBe('tecnico');

  await page.reload();
  await expect(tecnico).toHaveAttribute('aria-pressed', 'true');

  await coloquial.click();
  await expect(page.evaluate(() => localStorage.getItem('brot-registro'))).resolves.toBe('coloquial');
});

test('Relaciona enseña definiciones distintas en coloquial y en técnico', async ({ page }) => {
  async function definiciones(registro: 'coloquial' | 'tecnico') {
    await page.goto('/juegos?asig=ce1');
    await page.evaluate((r) => localStorage.setItem('brot-registro', r), registro);
    await page.goto('/jugar?tipo=relaciona&n=10&semilla=7');
    await page.waitForSelector('[aria-label="Definiciones"] button');
    const buttons = page.locator('[aria-label="Definiciones"] button');
    return buttons.allTextContents();
  }

  const coloquial = await definiciones('coloquial');
  const tecnico = await definiciones('tecnico');

  expect(coloquial.length).toBeGreaterThan(0);
  expect(coloquial.join('|')).not.toBe(tecnico.join('|'));
  expect(coloquial.length).toBe(tecnico.length);
});
