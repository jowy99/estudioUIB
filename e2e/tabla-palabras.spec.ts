// Las tablas no parten palabras a media letra ni se salen de la columna.
import { expect, test } from '@playwright/test';

for (const id of ['ef-t1-1-6', 'ef-t4-4-9', 'ef-t6-6-1-3', 't4-8-1', 'ef-t6-6-1-5', 'ef-t6-6-1-8', 'ef-t6-6-4-2']) {
  test(`${id}: ninguna palabra partida ni desborde en las tablas`, async ({ page }) => {
    await page.goto(`/teoria/${id}`);
    await page.locator('main table').first().waitFor();
    await page.evaluate(() => document.fonts.ready);
    const malas = await page.evaluate(() => {
      const out: string[] = [];
      for (const t of document.querySelectorAll('main table')) {
        // `anywhere` deja partir una palabra en cuanto la fuente es algo más ancha (CI en Linux).
        if (innerWidth < 700 && !t.classList.contains('fichas') && [...t.querySelectorAll('tbody th, tbody td')].some(c => getComputedStyle(c).overflowWrap === 'anywhere')) out.push('anywhere');
        const walker = document.createTreeWalker(t, NodeFilter.SHOW_TEXT);
        let n: Node | null;
        while ((n = walker.nextNode())) for (const m of (n as Text).data.matchAll(/[\p{L}\p{N}%]+/gu)) {
          const r = document.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length);
          if (new Set([...r.getClientRects()].filter(c => c.width > 0).map(c => Math.round(c.top))).size > 1) out.push(m[0]);
        }
        const caja = t.parentElement!.getBoundingClientRect();
        if (t.getBoundingClientRect().right > caja.right + 1) out.push('desborda');
        // Margen para fuentes más anchas (en Linux, con 4 px de holgura, la tabla se salía a 320).
        if (innerWidth < 360 && !t.classList.contains('fichas')) {
          const el = t as HTMLElement; el.style.width = 'min-content';
          const holgura = caja.width - el.offsetWidth; el.style.width = '';
          if (holgura < 16) out.push(`holgura ${Math.round(holgura)}`);
        }
      }
      return out;
    });
    expect(malas).toEqual([]);
  });
}

test('teoría declara el idioma del contenido', async ({ page }) => {
  await page.goto('/teoria/ef-t1-1-1');
  await expect(page.locator('main .prose')).toHaveAttribute('lang', 'ca');
});
