// En escritorio (≥1024px) el aviso de corrección no debe tapar los botones de respuesta.
import { expect, test } from '@playwright/test';

const JUEGOS: [string, string][] = [['clasificar', 'Moneres'], ['huecos', '']];

for (const [tipo, texto] of JUEGOS) {
  test(`aviso en escritorio: no tapa las respuestas (${tipo})`, async ({ page }, info) => {
    test.skip(!['1280', '1920'].includes(info.project.name));
    await page.goto(`/jugar?tipo=${tipo}`);
    const respuesta = tipo === 'clasificar' ? page.locator(`main button:visible:has-text("${texto}")`).first() : page.locator('main button:visible:not(.primary)').nth(2);
    await respuesta.click();
    const aviso = page.locator('.fb.show .fb-in');
    await expect(aviso).toBeVisible();
    await page.waitForTimeout(400); // fin de la animación de entrada
    const caja = (await aviso.boundingBox())!;
    const tapados = await page.evaluate(({ x, y, w, h }) => [...document.querySelectorAll('main button')]
      .filter(b => !b.closest('.fb') && (b as HTMLElement).offsetParent !== null)
      .filter(b => { const r = b.getBoundingClientRect(); return r.width > 0 && r.left < x + w && r.right > x && r.top < y + h && r.bottom > y; })
      .map(b => b.textContent?.trim()), { x: caja.x, y: caja.y, w: caja.width, h: caja.height });
    expect(tapados).toEqual([]);
  });
}

test('aviso de entregar el examen: no tapa la barra Anterior/Siguiente', async ({ page }, info) => {
  test.skip(!['1280', '1920'].includes(info.project.name));
  await page.goto('/examen?n=10');
  await page.getByRole('button', { name: /Entregar/ }).first().click();
  const aviso = page.locator('.fb.show .fb-in');
  await expect(aviso).toBeVisible();
  await page.waitForTimeout(400);
  const caja = (await aviso.boundingBox())!;
  const nav = (await page.locator('.ex-nav').boundingBox())!;
  expect(caja.y + caja.height <= nav.y || caja.y >= nav.y + nav.height).toBe(true);
});
