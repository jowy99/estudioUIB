// #23/#24: «¿Por qué?» de Clasifica, Huecos y Examen lleva a la teoría y no falla en silencio.
import { expect, test, type Page } from '@playwright/test';

async function sinDesborde(page: Page): Promise<void> {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
}

test('Clasifica · sin pasaje ni concepto', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('brot-registro', 'tecnico'));
  await page.goto('/jugar?tipo=clasificar');
  await page.waitForSelector('button.cl-grupo');
  await page.locator('button.cl-grupo').first().click();
  const link = page.locator('a.linkish', { hasText: 'Por qué' }).first();
  const href = await link.getAttribute('href') ?? '';
  await link.click();
  await expect(page).toHaveURL(/\/teoria\//);
  await expect(page.locator('.prose')).toBeVisible();
  expect(href).toContain('a=t8-classifica');
  expect(href).toMatch(/^\/teoria\/t4-7-1/);
  expect(href).not.toContain('resaltar=');
  await expect(page.locator('.porque-panel')).toBeVisible();
  await expect(page.locator('.porque-panel')).toContainText('Sobre esta pregunta');
  await expect(page.locator('.frag-resaltado')).toHaveCount(0);
  await expect(page.locator('.avisos')).not.toContainText('No he encontrado');
  await sinDesborde(page);
});

test('Huecos · con semilla fija', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('brot-registro', 'tecnico'));
  await page.goto('/jugar?tipo=huecos&n=1&semilla=1');
  await page.waitForSelector('button.hc-chip');
  await page.locator('button.hc-chip').first().focus();
  await page.keyboard.press('Enter');
  await page.waitForTimeout(600);
  const link = page.locator('a.linkish', { hasText: 'Ver la teoría' }).first();
  const href = await link.getAttribute('href') ?? '';
  await link.click();
  await expect(page).toHaveURL(/\/teoria\//);
  await expect(page.locator('.prose')).toBeVisible();
  expect(href).toMatch(/^\/teoria\//);
  expect(href).toContain('a=');
  if (href.includes('c=')) expect(href).toContain('resaltar=');
  await page.waitForSelector('.frag-resaltado, .porque-panel', { timeout: 6000 });
  expect(await page.locator('.frag-resaltado, .porque-panel').count()).toBeGreaterThan(0);
  await expect(page.locator('.avisos')).not.toContainText('No he encontrado');
  await sinDesborde(page);
});

test('Examen · Para revisar enlaza a la teoría', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('brot-registro', 'tecnico'));
  await page.goto('/examen?n=10');
  await page.locator('.opt').first().waitFor({ state: 'attached' });
  const btnEntregar = page.locator('button:has-text("Entregar")');
  await btnEntregar.first().click();
  const dialog = page.locator('[role="dialog"]');
  if (await dialog.isVisible({ timeout: 3000 }).catch(() => false)) {
    await page.locator('button:has-text("Entregar igualmente")').click();
  }
  const hayRevisar = await page.locator('h2:has-text("Para revisar")').isVisible({ timeout: 5000 }).catch(() => false);
  expect(hayRevisar).toBe(true);
  await page.locator('.missed details summary').first().click();
  const link = page.locator('.missed details:visible a.linkish', { hasText: 'Ver la teoría' }).first();
  const href = await link.getAttribute('href') ?? '';
  await link.click();
  await expect(page).toHaveURL(/\/teoria\//);
  await expect(page.locator('.prose')).toBeVisible();
  expect(href).toMatch(/^\/teoria\//);
  expect(href).toContain('a=');
  await expect(page.locator('.avisos')).not.toContainText('No he encontrado');
  await sinDesborde(page);
});

test('RevisionExamen · examen hecho enlaza a la teoría (responde todo con la 1.ª opción: con 20 preguntas es casi imposible no fallar)', async ({ page }) => {
  test.setTimeout(90_000);
  await page.addInitScript(() => localStorage.setItem('brot-registro', 'tecnico'));
  await page.goto('/examen?n=20');
  await page.locator('.opt').first().waitFor({ state: 'attached' });
  // El examen muestra una pregunta cada vez: se recorre entera con la 1.ª opción.
  for (let i = 0; i < 20; i++) {
    await page.locator('.opt').first().click();
    const sig = page.locator('button:has-text("Siguiente")');
    if ((await sig.count()) === 0) break;
    await sig.click();
  }
  await page.locator('button:has-text("Entregar")').first().click();
  const dialog = page.locator('[role="dialog"]');
  if (await dialog.isVisible({ timeout: 3000 }).catch(() => false)) {
    await page.locator('button:has-text("Entregar igualmente")').click();
  }
  await expect(page.locator('h2:has-text("Para revisar")')).toBeVisible({ timeout: 5000 });
  // Navegación dentro de la app (sin recargar): así el examen ya está guardado cuando se abre el historial.
  await page.getByRole('link', { name: 'Volver a Exámenes' }).click();
  await page.locator('button.ex-hist-b').first().click();
  const rev = page.locator('dialog.ex-rev');
  await expect(rev).toBeVisible();
  await rev.locator('details summary').first().click();
  const link = rev.locator('details[open] a.linkish', { hasText: 'Ver la teoría' }).first();
  const href = await link.getAttribute('href') ?? '';
  expect(href).toMatch(/^\/teoria\//);
  expect(href).toContain('a=');
  await link.click();
  await expect(page).toHaveURL(/\/teoria\//);
  await expect(page.locator('.prose')).toBeVisible();
  await expect(page.locator('.avisos')).not.toContainText('No he encontrado');
  await sinDesborde(page);
});
