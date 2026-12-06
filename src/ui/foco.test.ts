import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const base = readFileSync('src/ui/base.css', 'utf8');
const diagrama = readFileSync('src/ui/diagrama.css', 'utf8');

describe('foco de teclado visible', () => {
  it('base.css define un anillo global en :focus-visible', () => {
    expect(base).toMatch(/:focus-visible\s*\{\s*outline:\s*2px solid var\(--accent\);\s*outline-offset:\s*2px\s*\}/);
  });
  it('ninguna regla :focus-visible de base.css quita el contorno', () => {
    const malas = base.split('\n').filter(l => /:focus-visible[^{]*\{\s*outline:\s*none/.test(l));
    expect(malas).toEqual([]);
  });
  it('las partes del diagrama no quitan el contorno', () => {
    expect(diagrama).not.toMatch(/\[data-parte\]\s*\{[^}]*outline:\s*none/);
  });
});
