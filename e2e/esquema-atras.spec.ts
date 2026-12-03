import { expect, test } from '@playwright/test';

test('enlaces Esquema/Mapa en escritorio: altura, relleno, borde y SVG', async ({ page }, info) => {
  test.skip(info.project.name !== '1280');
  await page.goto('/teoria/t4-1-2');

  const enlaces = page.locator('.reader > .toc .toc-vistas a');
  await expect(enlaces).toHaveCount(2);

  for (let i = 0; i < 2; i++) {
    const el = enlaces.nth(i);
    const box = await el.boundingBox();
    const alto = Math.round(box!.height);
    expect(alto).toBe(44);

    const style = await el.evaluate((e: HTMLElement) => {
      const s = getComputedStyle(e);
      return { pl: s.paddingLeft, pr: s.paddingRight, bt: s.borderTopWidth };
    });
    expect(style.pl).toBe('16px');
    expect(style.pr).toBe('16px');
    expect(parseFloat(style.bt)).toBeGreaterThanOrEqual(1);

    await expect(el.locator('svg')).toBeVisible();

    const paddingAntes = style.pl;
    await el.hover();
    const paddingDespues = await el.evaluate((e: HTMLElement) => getComputedStyle(e).paddingLeft);
    expect(paddingDespues).toBe(paddingAntes);
  }
});

test('enlaces Esquema/Mapa en móvil: altura, relleno, borde y SVG', async ({ page }, info) => {
  test.skip(info.project.name !== '390');
  await page.goto('/teoria/t4-1-2');

  const enlaces = page.locator('.vistas-movil a');
  await expect(enlaces).toHaveCount(2);

  for (let i = 0; i < 2; i++) {
    const el = enlaces.nth(i);
    const box = await el.boundingBox();
    const alto = Math.round(box!.height);
    expect(alto).toBe(44);

    const style = await el.evaluate((e: HTMLElement) => {
      const s = getComputedStyle(e);
      return { pl: s.paddingLeft, pr: s.paddingRight, bt: s.borderTopWidth };
    });
    expect(style.pl).toBe('16px');
    expect(style.pr).toBe('16px');
    expect(parseFloat(style.bt)).toBeGreaterThanOrEqual(1);

    await expect(el.locator('svg')).toBeVisible();

    const paddingAntes = style.pl;
    await el.hover();
    const paddingDespues = await el.evaluate((e: HTMLElement) => getComputedStyle(e).paddingLeft);
    expect(paddingDespues).toBe(paddingAntes);
  }
});

test('desde teoría, botón volver apunta al apartado actual con título del tema', async ({ page }, info) => {
  test.skip(info.project.name !== '1280');
  await page.goto('/teoria/t4-1-2');

  await page.locator('.toc-vistas a').first().click();
  await page.waitForURL(url => url.pathname === '/esquema/t4' && url.searchParams.get('desde') === 't4-1-2');

  const volver = page.locator('.p-esquema .volver');
  await expect(volver).toHaveAttribute('href', '/teoria/t4-1-2');

  const tituloTema = (await page.locator('.es-h1').textContent()) ?? '';
  const tituloLimpio = tituloTema.replace(/^\d+\.\s*/, '');
  await expect(volver).toContainText(tituloLimpio);
});

test('accediendo directo a esquema, botón volver apunta al primer apartado', async ({ page }, info) => {
  test.skip(info.project.name !== '1280');
  await page.goto('/esquema/t4');

  const volver = page.locator('.p-esquema .volver');
  await expect(volver).toHaveAttribute('href', '/teoria/t4-1-1');
});

test('cambiar a pestaña Mapa conceptual conserva desde= y añade vista=mapa', async ({ page }, info) => {
  test.skip(info.project.name !== '1280');
  await page.goto('/esquema/t4?desde=t4-1-2');

  await page.getByRole('tab', { name: 'Mapa conceptual' }).click();
  await page.waitForURL(url =>
    url.pathname === '/esquema/t4'
    && url.searchParams.get('desde') === 't4-1-2'
    && url.searchParams.get('vista') === 'mapa'
  );
});

test('mapa conceptual: al tocar un nodo, botón subir visible con texto y medidas', async ({ page }, info) => {
  test.skip(info.project.name !== '1280');
  await page.goto('/esquema/t4?vista=mapa');

  await page.locator('.es-nodo:not(.es-centro)').first().click();

  const subir = page.locator('.es-subir');
  await expect(subir).toBeVisible();
  await expect(subir.locator('small')).toContainText('Volver a');

  const box = await subir.boundingBox();
  const alto = Math.round(box!.height);
  expect(alto).toBeGreaterThanOrEqual(44);

  const style = await subir.evaluate((e: HTMLElement) => {
    const s = getComputedStyle(e);
    return { pl: s.paddingLeft, pr: s.paddingRight, bt: s.borderTopWidth };
  });
  expect(style.pl).toBe('16px');
});
