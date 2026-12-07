import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const css = readFileSync('src/pantallas/clasifica.css', 'utf8');
const regla = /\[data-theme="dark"\] \.p-clasifica \.mu-etq:not\(\.mu-solo\),\s*\[data-theme="dark"\] \.p-clasifica \.mu-med\s*\{([^}]*)\}/;

describe('etiquetas del Mudo en oscuro (bloque 4)', () => {
  it('el chip usa grafito flotante con texto del tema y anillo funcional, no blanco', () => {
    const r = regla.exec(css);
    expect(r).not.toBeNull();
    expect(r![1]).toContain('background:var(--surface-float)');
    expect(r![1]).toContain('color:var(--fg)');
    expect(r![1]).toContain('var(--line-strong)');
  });
  it('la regla va fuera del @scope', () => {
    expect(css.indexOf('[data-theme="dark"] .p-clasifica .mu-etq')).toBeGreaterThan(css.lastIndexOf('\n}\n'));
  });
});
