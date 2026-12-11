import { expect } from '@playwright/test';
import type { Page } from '@playwright/test';

export const DIAGRAMAS = { flor: 9, saba: 7, bolet: 6, 'cel-procariota': 9, 'cel-vegetal': 11, 'cel-animal': 12 };

export const activas = (page: Page) => page.locator('.mv-opciones .mv-op:not(:disabled)');

export async function acertarTodas(page: Page, N: number) {
  for (let k = 1; k <= N; k++) {
    for (let i = 0; i <= N - k; i++) {
      await activas(page).nth(i).click();
      await page.waitForTimeout(120);
      if (await page.locator('.mv-op.hecha').count() === k) break;
    }
    if (k === N) {
      await expect(page.locator('.mv-total')).toBeVisible();
    } else {
      await expect(page.locator('.mv-op.hecha')).toHaveCount(k);
    }
  }
}
