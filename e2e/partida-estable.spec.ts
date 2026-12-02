// La partida no se remonta sola (en Safari perdía la respuesta al llegar el re-render tras el clic).
import { expect, test } from '@playwright/test';

for (const ruta of ['/jugar?tipo=test', '/jugar?tipo=vf', '/repaso/5']) {
  test(`Partida estable: ${ruta} se monta una sola vez y la corrección aguanta`, async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { __qc: number };
      w.__qc = 0;
      new MutationObserver(ms => {
        for (const m of ms) for (const n of Array.from(m.addedNodes)) {
          if (n instanceof Element && (n.matches('.qcard') || n.querySelector('.qcard'))) w.__qc++;
        }
      }).observe(document, { childList: true, subtree: true });
    });
    await page.goto(ruta);
    await page.waitForSelector('button.opt');
    await page.waitForTimeout(1200);
    expect(await page.evaluate(() => (window as unknown as { __qc: number }).__qc)).toBe(1);
    await page.locator('button.opt').first().click();
    await page.waitForTimeout(1200);
    await expect(page.locator('.fb.show')).toBeVisible();
    expect(await page.evaluate(() => (window as unknown as { __qc: number }).__qc)).toBe(1);
  });
}
