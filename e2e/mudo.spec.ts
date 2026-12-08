// Mudo (variante A): todos los números a la vista; al acertar, la opción queda marcada con ✓ y avanza el número activo.
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const activas = (page: Page) => page.locator('.mv-opciones .mv-op:not(:disabled)');
const DIAGRAMAS = { flor: 9, saba: 7, bolet: 6, 'cel-procariota': 9, 'cel-vegetal': 11, 'cel-animal': 12 };

async function acertarTodas(page: Page, N: number) {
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

test('Mudo: todos los números se ven desde el inicio, el 1 está activo y un fallo no avanza', async ({ page }) => {
  await page.goto('/jugar?tipo=mudo&diagrama=flor');
  await expect(page.locator('.mv-zona .mv-chapa')).toHaveCount(DIAGRAMAS.flor);
  await expect(page.locator('.mv-chapa.act')).toHaveText('1');
  await expect(page.locator('.mv-op')).toHaveCount(DIAGRAMAS.flor);
  await expect(page.locator('.or-comprobar')).toHaveCount(0);
  await activas(page).first().click();
  if (await page.locator('.mv-op.hecha').count() === 0) {
    await expect(page.locator('.mv-chapa.act')).toHaveText('1');
    await expect(page.locator('.mv-aviso')).toContainText('No es');
    await expect(page.locator('.mv-op.mal')).toHaveCount(1);
    await expect(activas(page)).toHaveCount(DIAGRAMAS.flor);
  } else {
    await expect(page.locator('.mv-chapa.act')).toHaveText('2');
    await expect(activas(page)).toHaveCount(DIAGRAMAS.flor - 1);
  }
});

for (const [diagrama, N] of Object.entries(DIAGRAMAS)) {
  test(`Mudo ${diagrama}: acertar todas deja los N números en el dibujo, sin pisarse, y la lista de resultados`, async ({ page }) => {
    await page.goto(`/jugar?tipo=mudo&diagrama=${diagrama}`);
    await page.locator('.mv-chapa.act').waitFor();
    await acertarTodas(page, N);
    await expect(page.locator('.mv-total')).toBeVisible();
    await expect(page.locator('.mv-opciones')).toHaveCount(0);
    await expect(page.locator('.mv-chapa.act')).toHaveCount(0);
    await expect(page.locator('.count')).toHaveText(new RegExp(`/${N}$`));
    await expect(page.locator('.mv-lista li')).toHaveCount(N);
    await expect(page.locator('.mv-zona .mv-chapa')).toHaveCount(N);
    await expect(page.locator('.mv-zona .mv-chapa')).toHaveText(Array.from({ length: N }, (_, i) => String(i + 1)));
    const chapas = await page.locator('.mv-zona .mv-chapa').evaluateAll(es =>
      es.map(e => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom }; })
    );
    expect(chapas).toHaveLength(N);
    const pisadas: string[] = [];
    for (let i = 0; i < chapas.length; i++) for (let j = i + 1; j < chapas.length; j++) {
      const a = chapas[i]!, b = chapas[j]!;
      if (a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t) pisadas.push(`${i + 1}-${j + 1}`);
    }
    expect(pisadas).toEqual([]);
    const zona = await page.locator('.mv-zona').evaluate(e => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom }; });
    for (const c of chapas) {
      expect(c.l).toBeGreaterThanOrEqual(zona.l - 1);
      expect(c.r).toBeLessThanOrEqual(zona.r + 1);
      expect(c.t).toBeGreaterThanOrEqual(zona.t - 1);
      expect(c.b).toBeLessThanOrEqual(zona.b + 1);
    }
  });
}
