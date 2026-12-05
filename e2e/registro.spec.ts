// Punto 6 del bloque 6: interruptor «Coloquial / Técnico» arriba de cada apartado de Teoría.
import { expect, test } from '@playwright/test';

const RUTA = '/teoria/t4-1-2'; // sin versión coloquial en los datos actuales

// El T4 ya trae coloquial en todos sus bloques: para probar el aviso se quita `sencillo` del fragmento compilado.
async function sinColoquial(page: import('@playwright/test').Page): Promise<void> {
  await page.route(u => /\/assets\/paquete-.*\.js$/.test(u.pathname), async ruta => {
    const resp = await ruta.fetch();
    const cuerpo = await resp.text();
    await ruta.fulfill({ response: resp, body: cuerpo.replace(/sencillo:`(?:[^`\\]|\\.)*`,?/g, '') });
  });
}

test('por defecto coloquial; sin versión coloquial avisa y muestra el técnico', async ({ page }) => {
  await sinColoquial(page);
  await page.goto(RUTA);
  const grupo = page.getByRole('group', { name: 'Registro del texto' });
  await expect(grupo).toBeVisible();
  await expect(grupo.getByRole('button', { name: 'Coloquial' })).toHaveAttribute('aria-pressed', 'true');
  await expect(grupo.getByRole('button', { name: 'Técnico' })).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.reg-aviso')).toContainText('Todavía sin versión coloquial');
  await expect(page.locator('.prose')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Más sencillo' })).toHaveCount(0);
});

test('elegir Técnico quita el aviso y se recuerda al recargar', async ({ page }) => {
  await sinColoquial(page);
  await page.goto(RUTA);
  const grupo = page.getByRole('group', { name: 'Registro del texto' });
  await expect(page.locator('.reg-aviso')).toBeVisible();
  await grupo.getByRole('button', { name: 'Técnico' }).click();
  await expect(grupo.getByRole('button', { name: 'Técnico' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.reg-aviso')).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('group', { name: 'Registro del texto' }).getByRole('button', { name: 'Técnico' })).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => localStorage.getItem('brot-registro'))).toBe('tecnico');
});

test('medidas: botones de 40 px con 16 px laterales y sin desbordar', async ({ page }) => {
  await page.goto(RUTA);
  const botones = page.getByRole('group', { name: 'Registro del texto' }).getByRole('button');
  await expect(botones).toHaveCount(2);
  for (let i = 0; i < 2; i++) {
    const b = botones.nth(i);
    const m = await b.evaluate(e => { const c = getComputedStyle(e); return { h: e.getBoundingClientRect().height, l: c.paddingLeft, r: c.paddingRight }; });
    expect(m.h).toBeGreaterThanOrEqual(40);
    expect(m.l).toBe('16px');
    expect(m.r).toBe('16px');
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('con versión coloquial: se ve por defecto, Técnico enseña el texto original y se recuerda', async ({ page }) => {
  await page.goto('/teoria/t4-1-1');
  const grupo = page.getByRole('group', { name: 'Registro del texto' });
  const coloquial = page.locator('p.simple', { hasText: "Té una sola cèl·lula, que s'encarrega de totes les funcions vitals" });
  const tecnico = page.locator('p.full', { hasText: 'Està format per una sola cèl·lula' });
  await expect(page.locator('.reg-aviso')).toHaveCount(0);
  await expect(coloquial).toBeVisible();
  await expect(tecnico).toBeHidden();
  await grupo.getByRole('button', { name: 'Técnico' }).click();
  await expect(coloquial).toBeHidden();
  await expect(tecnico).toBeVisible();
  await page.reload();
  await expect(tecnico).toBeVisible();
  await page.getByRole('group', { name: 'Registro del texto' }).getByRole('button', { name: 'Coloquial' }).click();
  await expect(coloquial).toBeVisible();
});

test('cada botón lleva su icono', async ({ page }) => {
  await page.goto(RUTA);
  const botones = page.getByRole('group', { name: 'Registro del texto' }).getByRole('button');
  await expect(botones.nth(0).locator('svg.i use')).toHaveAttribute('href', '#i-coloquial');
  await expect(botones.nth(1).locator('svg.i use')).toHaveAttribute('href', '#i-tecnico');
});

test('las herramientas y el interruptor caben dentro del artículo', async ({ page }) => {
  await page.goto(RUTA);
  const art = (await page.locator('article').boundingBox())!;
  const botones = page.locator('article .tools .tool, article .seg button');
  const n = await botones.count();
  let vistos = 0;
  for (let i = 0; i < n; i++) {
    if (!(await botones.nth(i).isVisible())) continue;   // «Aa» solo existe en escritorio con ratón
    vistos++;
    const b = (await botones.nth(i).boundingBox())!;
    expect(b.x, `botón ${i} a la izquierda`).toBeGreaterThanOrEqual(art.x - 0.5);
    expect(b.x + b.width, `botón ${i} a la derecha`).toBeLessThanOrEqual(art.x + art.width + 0.5);
  }
  expect(vistos).toBeGreaterThanOrEqual(4);
});

test('el botón de la barra de lectura alterna el registro', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto(RUTA);
  const barra = page.getByRole('navigation', { name: 'Lectura' });
  await barra.getByRole('button', { name: 'Cambiar a texto técnico' }).click();
  const grupo = page.getByRole('group', { name: 'Registro del texto' });
  await expect(grupo.getByRole('button', { name: 'Técnico' })).toHaveAttribute('aria-pressed', 'true');
  await expect(barra.getByRole('button', { name: 'Cambiar a texto coloquial' })).toBeVisible();
});

test('«¿Por qué?» en coloquial sin la palabra: avisa y «Verlo en técnico» resalta el término', async ({ page }) => {
  await page.goto('/teoria/t4-3-4?c=eucariota&resaltar=eucariota');
  const panel = page.locator('.porque-panel');
  await expect(panel).toContainText('En la versión coloquial no aparece esta palabra');
  await expect(page.locator('.frag-resaltado')).toHaveCount(0);
  await panel.getByRole('button', { name: 'Verlo en técnico' }).click();
  await expect(page.locator('.frag-resaltado')).toHaveCount(1, { timeout: 6000 });
  await expect(page.getByRole('group', { name: 'Registro del texto' }).getByRole('button', { name: 'Técnico' })).toHaveAttribute('aria-pressed', 'true');
});
