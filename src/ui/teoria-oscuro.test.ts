import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const css = readFileSync('src/pantallas/teoria.css', 'utf8');

describe('teoría en oscuro (bloque 3)', () => {
  it('la barra de selección en oscuro usa surface-float con anillo line-strong', () => {
    expect(css).toMatch(/\[data-theme="dark"\] \.sel-barra\s*\{[^}]*background:\s*var\(--surface-float\)[^}]*var\(--line-strong\)/);
  });
  it('sin restos claros en la barra de selección', () => {
    expect(css).not.toContain('[data-theme="dark"] .sel-barra{background:var(--claro)}');
    expect(css).not.toContain('[data-theme="dark"] .sel-barra button{color:var(--oscuro)}');
    expect(css).not.toContain('rgb(0 0 0/.08)');
  });
  it('subrayado de lectura en oscuro con opacidad .26', () => {
    expect(css).toContain('[data-theme="dark"] ::highlight(brot-sub){background-color:rgb(255 214 102/.26)');
  });
});
