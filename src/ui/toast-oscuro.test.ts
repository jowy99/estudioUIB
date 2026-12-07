import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const toast = readFileSync('src/ui/toast.css', 'utf8');

describe('aviso (toast) en oscuro', () => {
  it('usa la superficie flotante neutra con borde funcional, no el azulado --oscuro', () => {
    expect(toast).toMatch(/\[data-theme="dark"\] \.aviso\{background:var\(--surface-float\);box-shadow:inset 0 0 0 1px var\(--line-strong\),var\(--shadow\)\}/);
  });
  it('la regla va antes de .aviso.error para no pisarlo', () => {
    expect(toast.indexOf('[data-theme="dark"] .aviso{')).toBeGreaterThan(-1);
    expect(toast.indexOf('[data-theme="dark"] .aviso{')).toBeLessThan(toast.indexOf('.aviso.error{'));
  });
});
