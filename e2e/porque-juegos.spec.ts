// #23/#24: «¿Por qué?» de Test y V/F lleva a la teoría y la marca (pasaje > término) o explica la pregunta.
import { expect, test, type Page } from '@playwright/test';

async function alPorQue(page: Page, url: string, selector: string = 'button.opt'): Promise<string> {
  await page.goto(url);
  await page.waitForSelector(selector);
  await page.locator(selector).first().click();
  const link = page.locator('a.linkish', { hasText: 'Por qué' }).first();
  const href = await link.getAttribute('href') ?? '';
  await link.click();
  await expect(page).toHaveURL(/\/teoria\//);
  await expect(page.locator('.prose')).toBeVisible();
  return href;
}

async function sinDesborde(page: Page): Promise<void> {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
}

test('Test · pasaje y concepto', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('brot-registro', 'tecnico'));
  const href = await alPorQue(page, '/jugar?tipo=test&ids=t8-q4&n=1');
  expect(href).toContain('a=t8-q4');
  expect(href).toContain('resaltar=');
  expect(href).toContain('c=');
  await expect(page.locator('.frag-resaltado')).toHaveCount(1, { timeout: 6000 });
  await expect(page.locator('.frag-resaltado')).toContainText('La seva composició varia');
  await expect(page.locator('.porque-panel')).toHaveCount(0);
  await expect(page.locator('.avisos')).not.toContainText('No he encontrado');
  await sinDesborde(page);
});

test('Test · pasaje sin concepto', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('brot-registro', 'tecnico'));
  const href = await alPorQue(page, '/jugar?tipo=test&ids=t8-q23&n=1');
  expect(href).toContain('a=t8-q23');
  expect(href).not.toContain('resaltar=');
  await expect(page.locator('.frag-resaltado')).toHaveCount(1, { timeout: 6000 });
  await expect(page.locator('.frag-resaltado')).toContainText('Ciliats');
  await expect(page.locator('.porque-panel')).toHaveCount(0);
  await sinDesborde(page);
});

test('Test · sin pasaje con concepto', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('brot-registro', 'tecnico'));
  const href = await alPorQue(page, '/jugar?tipo=test&ids=t8-q1&n=1');
  expect(href).toContain('resaltar=');
  expect(href).toContain('c=');
  await page.waitForSelector('.prose', { state: 'visible' });
  await page.waitForTimeout(600);
  expect(await page.locator('.frag-resaltado, .porque-panel').count()).toBeGreaterThan(0);
  await expect(page.locator('.avisos')).not.toContainText('No he encontrado');
  await sinDesborde(page);
});

test('Test · sin pasaje ni concepto', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('brot-registro', 'tecnico'));
  const href = await alPorQue(page, '/jugar?tipo=test&ids=t8-q3&n=1');
  expect(href).not.toContain('resaltar=');
  await expect(page.locator('.porque-panel')).toBeVisible();
  await expect(page.locator('.porque-panel')).toContainText('Sobre esta pregunta');
  await expect(page.locator('.frag-resaltado')).toHaveCount(0);
  await expect(page.locator('.avisos')).not.toContainText('No he encontrado');
  await sinDesborde(page);
});

test('V/F · pasaje y concepto', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('brot-registro', 'tecnico'));
  const href = await alPorQue(page, '/jugar?tipo=vf&ids=t8-vf3&n=1');
  expect(href).toContain('a=t8-vf3');
  expect(href).toContain('resaltar=');
  expect(href).toContain('c=');
  await expect(page.locator('.frag-resaltado')).toHaveCount(1, { timeout: 6000 });
  await expect(page.locator('.frag-resaltado')).toContainText('Entre les excepcions hi ha els micoplasmes');
  await expect(page.locator('.porque-panel')).toHaveCount(0);
  await expect(page.locator('.avisos')).not.toContainText('No he encontrado');
  await sinDesborde(page);
});

test('V/F · pasaje sin concepto', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('brot-registro', 'tecnico'));
  const href = await alPorQue(page, '/jugar?tipo=vf&ids=t8-vf8&n=1');
  expect(href).toContain('a=t8-vf8');
  expect(href).not.toContain('resaltar=');
  await expect(page.locator('.frag-resaltado')).toHaveCount(1, { timeout: 6000 });
  await expect(page.locator('.frag-resaltado')).toContainText('El terme');
  await expect(page.locator('.porque-panel')).toHaveCount(0);
  await sinDesborde(page);
});

test('V/F · sin pasaje ni concepto', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('brot-registro', 'tecnico'));
  const href = await alPorQue(page, '/jugar?tipo=vf&ids=t8-vf1&n=1');
  expect(href).not.toContain('resaltar=');
  await expect(page.locator('.porque-panel')).toBeVisible();
  await expect(page.locator('.porque-panel')).toContainText('Sobre esta pregunta');
  await expect(page.locator('.frag-resaltado')).toHaveCount(0);
  await expect(page.locator('.avisos')).not.toContainText('No he encontrado');
  await sinDesborde(page);
});
