import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const css = readFileSync('src/pantallas/juegos.css', 'utf8');
const fuera = css.slice(css.lastIndexOf('\n}\n'));
const sel = (s: string) => new RegExp(s.replace(/[.[\]()]/g, '\\$&') + '[^{]*\\{([^}]*)\\}').exec(fuera);

describe('colores de asignatura en Juegos, oscuro (bloque 5)', () => {
  for (const s of ['.jg-mono', '.jg-ir i', '.jg-tx.on::after', '.jg-empezar']) {
    it(`${s} usa el color oscuro de la asignatura con texto #111`, () => {
      const r = sel(`[data-theme="dark"] .p-juegos ${s}`);
      expect(r).not.toBeNull();
      expect(r![1]).toContain('background:var(--cd)');
      expect(r![1]).toContain('color:#111');
    });
  }
  it('.jg-rapida usa --cd y texto #111', () => {
    const r = sel('[data-theme="dark"] .p-juegos .jg-rapida');
    expect(r).not.toBeNull();
    expect(r![1]).toContain('var(--cd)');
    expect(r![1]).toContain('color:#111');
  });
});
