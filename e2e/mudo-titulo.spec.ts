// El título del juego Mudo se lee entero (hasta dos líneas), sin «…».
import { expect, test } from '@playwright/test';

for (const diagrama of ['flor', 'saba', 'bolet', 'cel-procariota', 'cel-vegetal', 'cel-animal']) {
  test(`Mudo ${diagrama}: el título no se corta`, async ({ page }, info) => {
    test.skip(!['320', '390'].includes(info.project.name));
    await page.goto(`/jugar?tipo=mudo&diagrama=${diagrama}`);
    const t = page.locator('.mv-titulo');
    await expect(t).toBeVisible();
    const r = await t.evaluate(e => ({ sw: e.scrollWidth, cw: e.clientWidth, sh: e.scrollHeight, ch: e.clientHeight }));
    expect(r.sw).toBeLessThanOrEqual(r.cw + 1);
    expect(r.sh).toBeLessThanOrEqual(r.ch + 1);
  });
}
