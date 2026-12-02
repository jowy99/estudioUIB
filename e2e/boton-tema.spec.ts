// El botón de tema muestra solo un icono: sol en claro, luna en oscuro, y sol si el atributo falta o es raro.
import { expect, test } from '@playwright/test';

for (const [tema, esperado] of [['light', 'sun'], ['dark', 'moon'], ['', 'sun'], ['raro', 'sun']] as const) {
  test(`botón de tema con data-theme="${tema}": solo ${esperado}`, async ({ page }, info) => {
    test.skip(info.project.name !== '1280');
    await page.goto('/estudiar');
    await page.evaluate(t => { document.documentElement.dataset.theme = t; }, tema);
    const visibles = await page.locator('.iconbtn:has(.sun):visible').first().evaluate(b =>
      [...b.querySelectorAll('svg')].filter(s => getComputedStyle(s).display !== 'none').map(s => s.classList.contains('sun') ? 'sun' : 'moon'));
    expect(visibles).toEqual([esperado]);
  });
}
