import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('brot-clave-sync', 'x');   // sin clave no se pregunta al servidor
    let sub: unknown = null;
    const nueva = { endpoint: 'https://x/y', unsubscribe: async () => { sub = null; return true; }, toJSON: () => ({ endpoint: 'https://x/y', keys: { p256dh: 'a', auth: 'b' } }) };
    const reg = { pushManager: { getSubscription: async () => sub, subscribe: async () => (sub = nueva) } };
    Object.defineProperty(navigator, 'serviceWorker', { get: () => ({ ready: Promise.resolve(reg) }), configurable: true });
    Object.assign(window, { PushManager: function () {}, Notification: { permission: 'default', requestPermission: async () => { (window as unknown as { Notification: { permission: string } }).Notification.permission = 'granted'; return 'granted'; } } });
    const original = window.fetch;
    window.fetch = (u, o) => String(u).includes('/api/push')
      ? Promise.resolve(new Response('{"clave":"AAAA"}', { status: 200, headers: { 'content-type': 'application/json' } }))
      : original(u, o);
  });
});

test('los avisos se activan y desactivan con la píldora de la tarjeta', async ({ page }) => {
  await page.goto('/');
  const tarjeta = page.locator('section.av');
  const activar = tarjeta.getByRole('button', { name: 'Activar avisos' });
  await expect(activar).toHaveText('Activar');
  expect((await activar.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await activar.click();
  const activado = tarjeta.getByRole('button', { name: 'Activado: desactivar avisos' });
  await expect(activado).toHaveText('✓ Activado');
  await expect(tarjeta.getByRole('button', { name: 'Cambiar horario' })).toBeVisible();
  await activado.click();
  await expect(activar).toBeVisible();
});
