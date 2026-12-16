// El tema se fija al cargar aunque la política de seguridad solo permita scripts del propio sitio (sin 'unsafe-inline').
import { expect, test } from '@playwright/test';

test('con CSP estricta el tema se aplica antes de pulsar el botón', async ({ page }, info) => {
  test.skip(info.project.name !== '1280');
  await page.route('**/*', async ruta => {
    const r = await ruta.fetch();
    const tipo = r.headers()['content-type'] ?? '';
    await ruta.fulfill({ response: r, headers: tipo.includes('text/html') ? { ...r.headers(), 'content-security-policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'" } : r.headers() });
  });
  await page.goto('/estudiar');
  await expect(page.locator('html')).toHaveAttribute('data-theme', /^(light|dark)$/);
  const visibles = await page.locator('.iconbtn:has(.sun):visible').first().evaluate(b => [...b.querySelectorAll('svg')].filter(s => getComputedStyle(s).display !== 'none').length);
  expect(visibles).toBe(1);
  await page.unrouteAll({ behavior: 'ignoreErrors' });
});
