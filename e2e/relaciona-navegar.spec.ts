// #25: Relaciona no avanza sola de ronda; Siguiente/Anterior.
import { expect, test, type Page } from '@playwright/test';

async function completarRonda(page: Page): Promise<void> {
  for (let i = 0; i < 5; i++) {
    const termino = page.locator('[aria-label="Términos"] button').nth(i);
    if (await termino.isDisabled()) continue;
    for (let j = 0; j < 5; j++) {
      await termino.click();
      const definicion = page.locator('[aria-label="Definiciones"] button').nth(j);
      if (await definicion.isDisabled()) continue;
      await definicion.click();
      await expect(page.locator('.rl-op.mal')).toHaveCount(0);
      const terminoRe = page.locator('[aria-label="Términos"] button').nth(i);
      if (await terminoRe.isDisabled()) break;
    }
  }
  await expect(page.locator('.rl-op.hecho')).toHaveCount(10);
}

test('A no avanza sola y Siguiente la hace avanzar', async ({ page }) => {
  await page.goto('/jugar?tipo=relaciona&n=10');
  await page.waitForSelector('[aria-label="Términos"] button');
  await completarRonda(page);
  await page.waitForTimeout(2500);
  await expect(page.locator('.count')).toContainText('Ronda 1/2');
  await expect(page.locator('.rl-op.hecho')).toHaveCount(10);
  const siguiente = page.getByRole('button', { name: /Siguiente/ });
  await expect(siguiente).toBeVisible();
  await expect(siguiente).toBeEnabled();
  const anterior = page.getByRole('button', { name: /Anterior/ });
  await expect(anterior).not.toBeVisible();
  await siguiente.click();
  await expect(page.locator('.count')).toContainText('Ronda 2/2');
  await expect(page.locator('.rl-op.hecho')).toHaveCount(0);
});

test('B Anterior vuelve a leer la ronda previa', async ({ page }) => {
  await page.goto('/jugar?tipo=relaciona&n=10');
  await page.waitForSelector('[aria-label="Términos"] button');
  await completarRonda(page);
  await page.waitForTimeout(2500);
  await page.getByRole('button', { name: /Siguiente/ }).click();
  await expect(page.locator('.count')).toContainText('Ronda 2/2');
  await page.getByRole('button', { name: /Anterior/ }).click();
  await expect(page.locator('.count')).toContainText('Ronda 1/2');
  await expect(page.locator('.rl-op.hecho')).toHaveCount(10);
  const terminos = page.locator('[aria-label="Términos"] button');
  for (let i = 0; i < 5; i++) {
    await expect(terminos.nth(i)).toBeDisabled();
  }
  const definiciones = page.locator('[aria-label="Definiciones"] button');
  for (let j = 0; j < 5; j++) {
    await expect(definiciones.nth(j)).toBeDisabled();
  }
  await page.getByRole('button', { name: /Siguiente/ }).click();
  await expect(page.locator('.count')).toContainText('Ronda 2/2');
  await expect(page.locator('.rl-op.hecho')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Terminar/ })).toBeDisabled();
});

test('C la última ronda termina con Terminar', async ({ page }) => {
  await page.goto('/jugar?tipo=relaciona&n=10');
  await page.waitForSelector('[aria-label="Términos"] button');
  await completarRonda(page);
  await page.waitForTimeout(2500);
  await page.getByRole('button', { name: /Siguiente/ }).click();
  await expect(page.locator('.count')).toContainText('Ronda 2/2');
  await completarRonda(page);
  await page.waitForTimeout(2500);
  await expect(page.locator('.count')).toContainText('Ronda 2/2');
  const terminar = page.getByRole('button', { name: /Terminar/ });
  await terminar.click();
  await expect(page.locator('body')).toContainText('a la primera');
});

test('D botones de 44 px y sin desborde', async ({ page }) => {
  await page.goto('/jugar?tipo=relaciona&n=10');
  await page.waitForSelector('[aria-label="Términos"] button');
  await completarRonda(page);
  await page.waitForTimeout(2500);
  const siguiente = page.getByRole('button', { name: /Siguiente/ });
  await siguiente.scrollIntoViewIfNeeded();
  const libre = await siguiente.evaluate(e => {
    const r = e.getBoundingClientRect();
    return e.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
  });
  expect(libre, 'Siguiente tapado por la barra de pestañas').toBe(true);
  const bb = await siguiente.boundingBox();
  await expect(bb!.height).toBeGreaterThanOrEqual(44);
  await expect(bb!.x).toBeGreaterThanOrEqual(0);
  await expect(bb!.x + bb!.width).toBeLessThanOrEqual(await page.evaluate(() => window.innerWidth));
  await expect(page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).resolves.toBe(true);
});
