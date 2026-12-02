// Apuntes: el globo con el nombre de una parte desaparece al sacar el ratón del dibujo.
import { expect, test } from '@playwright/test';

test('el globo del diagrama se oculta al sacar el ratón del dibujo', async ({ page }, info) => {
  test.skip(info.project.name !== '1280');
  await page.goto('/teoria/t4-1-1');
  const dibujo = page.locator('.dg-svg').first();
  await dibujo.scrollIntoViewIfNeeded();
  const parte = dibujo.locator('[data-parte]').first();
  const caja = (await parte.boundingBox())!;
  await page.mouse.move(caja.x + caja.width / 2, caja.y + caja.height / 2);
  await page.mouse.move(caja.x + caja.width / 2 + 2, caja.y + caja.height / 2 + 2);
  const globo = page.locator('.dg-globo:visible');
  await expect(globo).toHaveCount(1);
  // sale del dibujo de golpe (a la cabecera de la página), sin pasar por una zona vacía del propio dibujo
  await page.mouse.move(640, 20);
  await expect(globo).toHaveCount(0);
});

test('el globo del diagrama se oculta al hacer scroll con el ratón quieto', async ({ page }, info) => {
  test.skip(info.project.name !== '1280');
  await page.goto('/teoria/t4-1-1');
  const dibujo = page.locator('.dg-svg').first();
  await dibujo.scrollIntoViewIfNeeded();
  const caja = (await dibujo.locator('[data-parte]').first().boundingBox())!;
  await page.mouse.move(caja.x + caja.width / 2, caja.y + caja.height / 2);
  await page.mouse.move(caja.x + caja.width / 2 + 2, caja.y + caja.height / 2 + 2);
  await expect(page.locator('.dg-globo:visible')).toHaveCount(1);
  await page.mouse.wheel(0, 300);
  await expect(page.locator('.dg-globo:visible')).toHaveCount(0);
});
