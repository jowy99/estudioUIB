// Bloque 6 (4-12-2026): juegos de preguntas. Definiciones, corrección visible, volver atrás y enlace a la teoría.
import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { pasajePlano } from '../src/estudio/porque.ts';

const PASAJES: Record<string, string> = JSON.parse(readFileSync('docs/pasajes.json', 'utf8'));

async function empezar(page: Page): Promise<void> {
  await page.goto('/jugar?tipo=test&n=4');
  await page.waitForSelector('button.opt');
}

test('Definiciones se apaga al pasar a la siguiente pregunta', async ({ page }) => {
  await empezar(page);
  await page.locator('.g-def').click();
  await expect(page.locator('.g-def input')).toBeChecked();
  await page.locator('button.opt').first().click();
  await page.getByRole('button', { name: /Siguiente/ }).click();
  await expect(page.locator('.ghead .count')).toContainText('2/');
  await expect(page.locator('.g-def input')).not.toBeChecked();
});

test('tras responder, la correcta y la elegida siguen a la vista hasta pulsar Siguiente', async ({ page }) => {
  await empezar(page);
  await page.locator('button.opt').first().click();
  await page.waitForTimeout(1500);
  await page.locator('button.opt.right').scrollIntoViewIfNeeded();
  const r = await page.evaluate(() =>
    [...document.querySelectorAll('button.opt.right, button.opt.wrong')].map(o => {
      const b = o.getBoundingClientRect();
      const c = document.elementFromPoint(b.x + b.width / 2, b.y + Math.min(b.height / 2, 12));
      return { cls: o.className, libre: !!c && o.contains(c) };
    }));
  expect(r.some(x => x.cls.includes('right'))).toBe(true);
  for (const x of r) expect(x.libre, x.cls).toBe(true);
});

test('«← Anterior» abre la pregunta anterior ya respondida, solo para verla', async ({ page }) => {
  await empezar(page);
  await expect(page.getByRole('button', { name: /Anterior/ })).toBeDisabled();
  await page.locator('button.opt').first().click();
  await page.getByRole('button', { name: /Siguiente/ }).click();
  await expect(page.locator('.ghead .count')).toContainText('2/');
  await expect(page.locator('button.opt.right')).toHaveCount(0);
  await page.getByRole('button', { name: /Anterior/ }).click();
  await expect(page.locator('.ghead .count')).toContainText('1/');
  await expect(page.locator('button.opt.right')).toHaveCount(1);
  for (const o of await page.locator('button.opt').all()) await expect(o).toBeDisabled();
  await page.getByRole('button', { name: /Siguiente/ }).click();
  await expect(page.locator('.ghead .count')).toContainText('2/');
  await expect(page.locator('button.opt').first()).toBeEnabled();
});

test('«¿Por qué?» salta al fragmento de la teoría y lo resalta', async ({ page }) => {
  test.setTimeout(150_000);
  let probadas = 0;
  for (let k = 0; k < 12; k++) {
    await empezar(page);
    await page.locator('button.opt').first().click();
    const enlace = page.locator('a.linkish', { hasText: 'Por qué' }).first();
    await expect(enlace).toBeVisible();
    const href = (await enlace.getAttribute('href')) ?? '';
    if (!new URL(href, 'http://x').searchParams.has('resaltar')) continue;
    await enlace.click();
    await expect(page).toHaveURL(/\/teoria\//);
    const c = new URL(href, 'http://x').searchParams.get('c') ?? '';
    const termino = new URL(href, 'http://x').searchParams.get('resaltar') ?? '';
    // Esperado según el contenido real: si el texto del apartado nombra el término, DEBE resaltarse (el aviso no vale);
    // si no lo nombra (hay conceptos sin texto en su apartado), DEBE salir el recuadro con la definición y ningún resaltado.
    await expect(page.locator('.prose')).toBeVisible();
    const hayTexto = await page.evaluate((t) => {
      const norm = (x: string) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
      return norm(document.querySelector('.prose')?.textContent ?? '').includes(norm(t));
    }, termino);
    if (!hayTexto) {
      // Sin el término en el texto: con pasaje de la actividad se resalta ese pasaje; sin pasaje sale el recuadro.
      const actSin = new URL(href, 'http://x').searchParams.get('a') ?? '';
      if (PASAJES[actSin]) {
        await expect(page.locator('.frag-resaltado'), href).toHaveCount(1, { timeout: 6000 });
        continue;
      }
      await expect(page.locator('.porque-panel'), href).toBeVisible({ timeout: 4000 });
      await expect(page.locator('.avisos')).not.toContainText('No he encontrado');
      await expect(page.locator('.frag-resaltado'), href).toHaveCount(0);
      continue;
    }
    probadas++;
    await expect(page.locator('.frag-resaltado'), href).toHaveCount(1, { timeout: 6000 });
    await expect(page.locator('.avisos')).not.toContainText('No he encontrado');
    const actId = new URL(href, 'http://x').searchParams.get('a') ?? '';
    const pasaje = PASAJES[actId] ? pasajePlano(PASAJES[actId]) : '';
    const r = await page.evaluate(({ id, t, ps }) => {
      const f = document.querySelector('.frag-resaltado')!;
      const norm = (x: string) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
      const marcados = id ? [...document.querySelectorAll(`.term[data-concepto="${CSS.escape(id)}"]`)] : [];
      return {
        fondo: getComputedStyle(f).backgroundColor,
        hayTerm: marcados.length > 0,
        conTerm: marcados.some(e => f.contains(e)),
        conTexto: norm(f.textContent ?? '').includes(norm(t)),
        conPasaje: ps ? norm(f.textContent ?? '').includes(norm(ps).slice(0, 40)) : false,
        pasajeEnTexto: !!ps && [...document.querySelectorAll('.prose :is(p, li, td)')].some(e => norm(e.textContent ?? '').includes(norm(ps).slice(0, 40))),
      };
    }, { id: c, t: termino, ps: pasaje });
    await expect.poll(() => page.evaluate(() => { const b = document.querySelector('.frag-resaltado')!.getBoundingClientRect(); return b.top >= 0 && b.top < innerHeight; }), { timeout: 4000, message: href }).toBe(true);
    expect(r.fondo, href).not.toBe('rgba(0, 0, 0, 0)');
    // Con pasaje fijado y presente en el apartado, el resaltado es el pasaje (manda sobre el término).
    if (r.pasajeEnTexto) expect(r.conPasaje, `el resaltado debe ser el pasaje de ${actId}`).toBe(true);
    // Si no, y la teoría marca ese concepto con un .term, el resaltado debe ser SU bloque.
    else if (r.hayTerm) expect(r.conTerm, `?c=${c}: el resaltado debe contener su .term`).toBe(true);
    else expect(r.conTexto, `«${termino}» debe estar en el fragmento resaltado`).toBe(true);
  }
  expect(probadas).toBeGreaterThan(0);
});
