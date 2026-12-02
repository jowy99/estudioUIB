// axe (WCAG AA) con el Mudo a medias, con un fallo y terminado, en claro y oscuro.
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const AXE = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const nombres = (page: import('@playwright/test').Page) => page.locator('.mu-nombres .mu-nombre');

async function revisar(page: import('@playwright/test').Page): Promise<string[]> {
  await page.waitForTimeout(300);
  const r = await new AxeBuilder({ page }).withTags(AXE).analyze();
  return r.violations.map(v => `${v.id} (${v.impact}): ${v.nodes.slice(0, 3).map(n => n.target.join(' ')).join(' | ')}`);
}

for (const tema of ['light', 'dark'] as const) {
  for (const diagrama of ['flor', 'cel-animal']) {
    test(`axe Mudo ${diagrama} ${tema}: a medias, con fallo y terminado`, async ({ page }, info) => {
      test.skip(!['390', '1280'].includes(info.project.name));
      await page.addInitScript((t: string) => localStorage.setItem('tema', t), tema);
      await page.goto(`/jugar?tipo=mudo&diagrama=${diagrama}`);
      await nombres(page).first().waitFor();
      const N = await nombres(page).count();
      const acertar = async (k: number) => {
        await expect(nombres(page)).toHaveCount(N + 1 - k);
        for (let i = 0; i < N + 1 - k; i++) { await nombres(page).nth(i).click(); await page.waitForTimeout(120); if (await page.locator('.mu-etq').count() === k) break; }
      };
      for (let k = 1; k <= 3; k++) await acertar(k);
      expect(await revisar(page)).toEqual([]);                       // a medias
      // fallo: se pulsa un nombre hasta que salga el aviso (rojo) y se revisa en ese momento
      for (let i = 0; i < await nombres(page).count(); i++) {
        await nombres(page).nth(i).click();
        if (await page.locator('.mu-nombre.mal').count()) { expect(await revisar(page)).toEqual([]); break; }
        if (await page.locator('.mu-etq').count() === 4) break;
      }
      for (let k = Math.max(4, await page.locator('.mu-etq').count() + 1); k <= N; k++) await acertar(k);
      await expect(page.locator('.mu-total')).toBeVisible();
      expect(await revisar(page)).toEqual([]);                       // terminado
    });
  }
}
