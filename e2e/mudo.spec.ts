// Mudo guiado: sale un número cada vez; al acertar su nombre, la etiqueta se queda en la parte.
import { expect, test } from '@playwright/test';

const nombres = (page: import('@playwright/test').Page) => page.locator('.mu-nombres .mu-nombre');

test('Mudo: empieza con el 1, sin etiquetas, y un fallo no avanza', async ({ page }) => {
  await page.goto('/jugar?tipo=mudo&diagrama=flor');
  await expect(page.locator('.mu-actual')).toHaveText('1');
  await expect(page.locator('.mu-etq')).toHaveCount(0);
  await expect(nombres(page)).toHaveCount(9);
  await expect(page.locator('.or-comprobar')).toHaveCount(0);
  await nombres(page).first().click();
  if (await page.locator('.mu-etq').count() === 0) {
    await expect(page.locator('.mu-actual')).toHaveText('1');
    await expect(page.locator('.mu-aviso')).toContainText('No es');
    await expect(nombres(page)).toHaveCount(9);
  } else {
    await expect(page.locator('.mu-actual')).toHaveText('2');
    await expect(nombres(page)).toHaveCount(8);
  }
});

test('Mudo: acertar los 9 deja todos los nombres en el dibujo, sin pisarse', async ({ page }) => {
  await page.goto('/jugar?tipo=mudo&diagrama=flor');
  for (let k = 1; k <= 9; k++) {
    await expect(nombres(page)).toHaveCount(10 - k);   // espera a que cargue y a que se repinte
    const botones = 10 - k;
    for (let i = 0; i < botones; i++) {
      await nombres(page).nth(i).click();
      await page.waitForTimeout(120);   // deja repintar antes de contar
      if (await page.locator('.mu-etq').count() === k) break;
    }
    await expect(page.locator('.mu-etq')).toHaveCount(k);
    if (k < 9) {   // el número que toca no tapa ninguna etiqueta ya puesta
      const actual = (await page.locator('.mu-actual').boundingBox())!;
      const tapadas = await page.locator('.mu-etq').evaluateAll((es, a) => es.map((e, i) => { const r = e.getBoundingClientRect(); return r.left < a.x + a.width && r.right > a.x && r.top < a.y + a.height && r.bottom > a.y ? i + 1 : 0; }).filter(Boolean), actual);
      expect(tapadas).toEqual([]);
    }
  }
  await expect(page.locator('.mu-total')).toBeVisible();
  await expect(page.locator('.mu-actual')).toHaveCount(0);
  await expect(nombres(page)).toHaveCount(0);
  await expect(page.locator('.count')).toHaveText(/\/9$/);
  const ancho = (await page.locator('.mu-svg').boundingBox())!.width;
  if (ancho < 332) {
    await expect(page.locator('.mu-leyenda li')).toHaveCount(9);
  }
  const cajas = await page.locator('.mu-etq').evaluateAll(es => es.map(e => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom }; }));
  expect(cajas).toHaveLength(9);
  const pisadas: string[] = [];
  for (let i = 0; i < cajas.length; i++) for (let j = i + 1; j < cajas.length; j++) {
    const a = cajas[i]!, b = cajas[j]!;
    if (a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t) pisadas.push(`${i + 1}-${j + 1}`);
  }
  expect(pisadas).toEqual([]);
  const lienzo = (await page.locator('.mu-svg').boundingBox())!;
  for (const c of cajas) { expect(c.l).toBeGreaterThanOrEqual(lienzo.x - 1); expect(c.r).toBeLessThanOrEqual(lienzo.x + lienzo.width + 1); }
});
