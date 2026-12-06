import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const css = readFileSync('src/pantallas/juego.css', 'utf8');
const m = /\[data-theme="dark"\] \.fb-in\s*\{([^}]*)\}/.exec(css);

describe('aviso de corrección (.fb-in) en oscuro (bloque 4)', () => {
  it('usa superficie flotante con anillo funcional', () => {
    expect(m).not.toBeNull();
    expect(m![1]).toContain('background:var(--surface-float)');
    expect(m![1]).toContain('var(--line-strong)');
  });
  it('va fuera del @scope', () => {
    expect(css.indexOf('[data-theme="dark"] .fb-in')).toBeGreaterThan(css.lastIndexOf('\n}\n'));
  });
});
