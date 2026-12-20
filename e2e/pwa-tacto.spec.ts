// 48 px con dedo; 44 px mínimo con ratón.
import { expect, test } from '@playwright/test';

const casos: [string, string][] = [
  ['/', '.racha'], ['/', '.iconbtn'], ['/asignatura/ef', '.tema-vistas a'], ['/asignatura/ef', '.sel-toggle'],
  ['/apuntes', '.segmentos button'], ['/teoria/ef-t1-1-1', '.readbar button[aria-label="Concentración"]'], ['/teoria/ef-t1-1-1', '.vista-btn'],
  ['/teoria/ef-t1-1-1', '.readbar .mid'], ['/examenes', '.ex-modos button.cx'], ['/examenes', '.segmentos button'],
  ['/semana', '.se-dias button'], ['/repaso/5', '.cerrar'],
];

test.describe('dedo', () => {
  test.use({ hasTouch: true, isMobile: true });
  for (const [ruta, sel] of casos) test(`48 px ${ruta} ${sel}`, async ({ page }, info) => {
    test.skip(info.project.name !== '390', 'solo móvil');
    await page.goto(ruta);
    const el = page.locator(sel).filter({ visible: true }).first();
    await el.waitFor();
    expect((await el.boundingBox())!.height).toBeGreaterThanOrEqual(47.5);
  });
});

for (const [ruta, sel] of [['/apuntes', '.segmentos button'], ['/examenes', '.segmentos button']] as const) {
  test(`44 px ${ruta} ${sel}`, async ({ page }, info) => {
    test.skip(info.project.name !== '1280', 'solo portátil');
    await page.goto(ruta);
    const el = page.locator(sel).filter({ visible: true }).first();
    await el.waitFor();
    expect((await el.boundingBox())!.height).toBeGreaterThanOrEqual(43.5);
  });
}
