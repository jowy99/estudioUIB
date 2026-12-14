// Prueba de accesibilidad WCAG AA con axe-core en claro y oscuro.
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const RUTAS = ['/', '/estudiar', '/asignatura/ce1', '/teoria/t4-1-1', '/esquema/t4', '/esquema/t4?vista=mapa',
  '/juegos', '/juegos?asig=ce1', '/juegos/test', '/juegos/mudo', '/jugar?tipo=test', '/jugar?tipo=vf', '/jugar?tipo=relaciona', '/jugar?tipo=huecos', '/jugar?tipo=clasificar',
  '/jugar?tipo=mudo&diagrama=flor', '/jugar?tipo=explica', '/examenes', '/examen?n=10', '/apuntes', '/apuntes#notas', '/errores', '/semana', '/repaso/5', '/no-existe'];

for (const tema of ['light', 'dark'] as const) {
  for (const ruta of RUTAS) {
    test(`axe ${tema} ${ruta}`, async ({ page }, info) => {
      test.skip(!['390', '1280'].includes(info.project.name));
      await page.addInitScript((t: string) => localStorage.setItem('tema', t), tema);
      await page.goto(ruta);
      await page.locator('main').first().waitFor({ state: 'visible' });
      await page.waitForTimeout(600);
      const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
      const resumen = r.violations.map(v => `${v.id} (${v.impact}): ${v.nodes.slice(0, 3).map(n => n.target.join(' ')).join(' | ')}`);
      expect(resumen).toEqual([]);
    });
  }
}
