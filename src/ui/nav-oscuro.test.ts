import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const base = readFileSync('src/ui/base.css', 'utf8');

describe('navegación en oscuro', () => {
  it('el indicador activo usa --accent-soft liso, sin mezcla con blanco ni brillo', () => {
    expect(base).toMatch(/\[data-theme="dark"\] \.tabs::after,\s*\[data-theme="dark"\] \.pill::after\s*\{\s*background:\s*var\(--accent-soft\);\s*box-shadow:\s*none\s*\}/);
  });
  it('el logo usa texto oscuro sobre el acento claro', () => {
    expect(base).toMatch(/\[data-theme="dark"\] \.logo\s*\{\s*color:\s*var\(--on-accent\)\s*\}/);
  });
});
