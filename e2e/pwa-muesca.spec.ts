// En apaisado, con muesca simulada de 59 px por lado, nada interactivo queda debajo.
import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });

for (const ruta of ['/', '/asignatura/ef', '/teoria/ef-t1-1-1', '/examenes']) {
  test(`muesca: ${ruta}`, async ({ page }, info) => {
    test.skip(info.project.name !== '390', 'una sola vez');
    await page.goto(ruta);
    await page.locator('main h1').first().waitFor();
    await page.addStyleTag({ content: ':root{--sal:59px!important;--sar:59px!important}' });
    const fuera = await page.evaluate(() => [...document.querySelectorAll('a[href],button,h1')].filter(e => {
      const c = e.getBoundingClientRect();
      if (!c.width || !c.height || getComputedStyle(e).visibility === 'hidden') return false;
      return c.left < 58.5 || c.right > innerWidth - 58.5;
    }).map(e => e.tagName + '.' + e.className));
    expect(fuera).toEqual([]);
  });
}
