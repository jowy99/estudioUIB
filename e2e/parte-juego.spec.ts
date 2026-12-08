import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

const datos = JSON.parse(readFileSync('contenido/22123-ciencies-experimentals-1/diagramas-celulas.json', 'utf-8')) as { id: string; partes: { id: string; nombre: string }[] }[];
const PARTES: { id: string; nombre: string }[] = datos.find(d => d.id === 'cel-animal')!.partes;

async function entrar(page: import('@playwright/test').Page): Promise<void> {
  await page.goto('/jugar?tipo=parte&diagrama=cel-animal');
  await page.waitForSelector('.dg-reto');
}

async function objetivo(page: import('@playwright/test').Page): Promise<{ n: number; nombre: string }> {
  const texto = await page.locator('.dg-reto-nombre').textContent();
  const n = parseInt(texto?.match(/\d+/)?.[0] ?? '0', 10);
  await page.locator(`.diagrama svg .num.vis.res[data-n="${n}"]`).waitFor();
  const id = await page.locator('.diagrama svg [data-parte].res').first().getAttribute('data-parte');
  return { n, nombre: PARTES.find(p => p.id === id)!.nombre };
}

function boton(page: import('@playwright/test').Page, nombre: string): import('@playwright/test').Locator {
  return page.locator('.dg-lista button', { has: page.getByText(nombre, { exact: true }) });
}

test('sin interruptor Nombres, con lista de 12 nombres sin números y en orden alfabético', async ({ page }) => {
  await entrar(page);
  await expect(page.locator('.dg-sw')).toHaveCount(0);
  await expect(page.locator('.dg-lista button')).toHaveCount(12);
  const textos = await page.locator('.dg-lista button .nm').allTextContents();
  const ordenados = [...textos].sort((a, b) => a.localeCompare(b, 'ca'));
  expect(textos).toEqual(ordenados);
  await expect(page.locator('.dg-lista button.hecho')).toHaveCount(0);
});

test('sale un solo número y es el de la tarjeta', async ({ page }) => {
  await entrar(page);
  await expect(page.locator('.num.vis')).toHaveCount(1);
  const { n } = await objetivo(page);
  const dataN = await page.locator('.num.vis').getAttribute('data-n');
  expect(Number(dataN)).toBe(n);
  await expect(page.locator('.dg-reto-n')).toHaveText('1 de 12');
  await expect(page.locator('.dg-ant')).toBeDisabled();
  await expect(page.locator('.dg-sig')).toBeDisabled();
});

test('un fallo no avanza: avisa en rojo y deja reintentar', async ({ page }) => {
  await entrar(page);
  const { n, nombre: nombreCorrecto } = await objetivo(page);
  const nombreIncorrecto = PARTES.find(p => p.nombre !== nombreCorrecto)!.nombre;
  await boton(page, nombreIncorrecto).click();
  await expect(page.locator('.dg-reto')).toHaveClass(/fallo/);
  await expect(page.locator('.dg-reto-msg')).toContainText(`No es «${nombreIncorrecto}»`);
  await expect(page.locator('.dg-reto-msg')).toContainText('prueba otra vez');
  await expect(boton(page, nombreIncorrecto)).toHaveClass(/err/);
  await expect(page.locator('.dg-reto-nombre')).toHaveText(`Número ${n}`);
  await expect(page.locator('.dg-sig')).toBeDisabled();
  await page.waitForTimeout(1000);
  await expect(boton(page, nombreIncorrecto)).not.toHaveClass(/err/);
});

test('un acierto lo marca en verde y permite seguir', async ({ page }) => {
  await entrar(page);
  const { nombre: nombreCorrecto } = await objetivo(page);
  await boton(page, nombreCorrecto).click();
  await expect(page.locator('.dg-reto')).toHaveClass(/acierto/);
  await expect(page.locator('.dg-reto-msg')).toContainText(`¡Correcto! Es ${nombreCorrecto}`);
  await expect(boton(page, nombreCorrecto)).toHaveClass(/hecho/);
  await expect(page.locator('.num.hecho')).toHaveCount(1);
  await expect(page.locator('.dg-sig')).toBeEnabled();
  await page.locator('.dg-sig').click();
  await expect(page.locator('.dg-reto-n')).toHaveText('2 de 12');
  await expect(page.locator('.num.vis')).toHaveCount(2);
  await expect(page.locator('.num.res')).toHaveCount(1);
  await expect(page.locator('.dg-reto')).not.toHaveClass(/acierto/);
});

test('Anterior vuelve a una ya acertada y lo dice', async ({ page }) => {
  await entrar(page);
  const { nombre: nombre1 } = await objetivo(page);
  await boton(page, nombre1).click();
  await expect(page.locator('.dg-reto')).toHaveClass(/acierto/);
  await page.locator('.dg-sig').click();
  await page.locator('.dg-ant').click();
  await expect(page.locator('.dg-reto-n')).toHaveText('1 de 12');
  await expect(page.locator('.dg-reto-msg')).toContainText(`Ya la encontraste: es ${nombre1}`);
  await expect(page.locator('.dg-sig')).toBeEnabled();
});

test('completarlo muestra el resumen y no regala la respuesta', async ({ page }) => {
  await entrar(page);
  for (let i = 0; i < 12; i++) {
    await expect(page.locator('.dg-reto-nombre')).toHaveText(`Número ${i + 1}`);
    const { nombre } = await objetivo(page);
    await boton(page, nombre).click();
    if (i < 11) {
      await page.locator('.dg-sig').click();
    }
  }
  await expect(page.locator('.dg-reto-msg')).toHaveText(/¡Completado! \d+ de 12 a la primera\./);
  await expect(page.locator('.dg-lista button.hecho')).toHaveCount(12);
  await expect(page.getByRole('button', { name: 'Otra vez' })).toBeVisible();
});

test('sin desbordes: la página no se ensancha y los botones miden 44 px', async ({ page }) => {
  await entrar(page);
  const sinDesborde = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  expect(sinDesborde).toBe(true);
  const antBox = await page.locator('.dg-ant').boundingBox();
  const sigBox = await page.locator('.dg-sig').boundingBox();
  expect(antBox?.height).toBeGreaterThanOrEqual(44);
  expect(sigBox?.height).toBeGreaterThanOrEqual(44);
});

test('el número mide 24 px con el borde (círculo de 22 px) a cualquier ancho', async ({ page }) => {
  await entrar(page);
  const circ = page.locator('.num.vis .circ').first();
  const medida = async (lado: 'width' | 'height'): Promise<number> => (await circ.boundingBox())?.[lado] ?? 0;
  await expect.poll(() => medida('width')).toBeGreaterThanOrEqual(23);
  await expect.poll(() => medida('width')).toBeLessThanOrEqual(25);
  await expect.poll(() => medida('height')).toBeGreaterThanOrEqual(23);
  await expect.poll(() => medida('height')).toBeLessThanOrEqual(25);
});

test('no da pistas con el ratón ni con el lector de pantalla', async ({ page }, info) => {
  test.skip(info.project.name !== '1280');
  await entrar(page);
  await expect(page.locator('[data-parte][aria-label]')).toHaveCount(0);
  const caja = await page.locator('.dg-svg [data-parte]').first().boundingBox();
  if (!caja) throw new Error('sin caja');
  await page.mouse.move(caja.x + caja.width / 2, caja.y + caja.height / 2);
  await page.mouse.move(caja.x + caja.width / 2 + 2, caja.y + caja.height / 2 + 2);
  await expect(page.locator('.dg-globo:visible')).toHaveCount(0);
});

test('la ronda empieza en el número 1 y sigue 2, 3…', async ({ page }) => {
  await page.goto('/jugar?tipo=parte&diagrama=cel-animal');
  await page.waitForSelector('.dg-reto');
  await expect(page.locator('.dg-reto-nombre')).toHaveText('Número 1');
  await expect(page.locator('.num.vis')).toHaveAttribute('data-n', '1');
  const { nombre } = await objetivo(page);
  await boton(page, nombre).click();
  await expect(page.locator('.dg-reto')).toHaveClass(/acierto/);
  await page.locator('.dg-sig').click();
  await expect(page.locator('.dg-reto-nombre')).toHaveText('Número 2');
});

test('con ?semilla distinta cambia el orden y con la misma se repite', async ({ page }) => {
  await page.goto('/jugar?tipo=parte&diagrama=cel-animal&semilla=1');
  await page.waitForSelector('.dg-reto');
  const parte1 = await page.locator('.diagrama svg [data-parte].res').first().getAttribute('data-parte');
  await page.goto('/jugar?tipo=parte&diagrama=cel-animal&semilla=1');
  await page.waitForSelector('.dg-reto');
  const parte1b = await page.locator('.diagrama svg [data-parte].res').first().getAttribute('data-parte');
  expect(parte1).toBe(parte1b);
  await page.goto('/jugar?tipo=parte&diagrama=cel-animal&semilla=2');
  await page.waitForSelector('.dg-reto');
  const parte2b = await page.locator('.diagrama svg [data-parte].res').first().getAttribute('data-parte');
  await page.goto('/jugar?tipo=parte&diagrama=cel-animal&semilla=3');
  await page.waitForSelector('.dg-reto');
  const parte3b = await page.locator('.diagrama svg [data-parte].res').first().getAttribute('data-parte');
  await page.goto('/jugar?tipo=parte&diagrama=cel-animal&semilla=4');
  await page.waitForSelector('.dg-reto');
  const parte4b = await page.locator('.diagrama svg [data-parte].res').first().getAttribute('data-parte');
  const distintas = [parte2b, parte3b, parte4b].some(p => p !== parte1);
  expect(distintas).toBe(true);
});
