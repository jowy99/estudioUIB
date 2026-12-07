import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

/** Modo claro, bloque 4 (#39): los cambios del claro no deben alterar el oscuro (valores de bdd81a2). */
const leer = (p: string) => readFileSync(p, 'utf-8').replace(/\s+/g, ' ');
const tokens = leer('src/ui/tokens.css');
const ini = tokens.indexOf('[data-theme="dark"]{');
const oscuro = tokens.slice(ini, tokens.indexOf('}', ini));

describe('modo claro · oscuro intacto', () => {
  it('Relaciona: --c nuevo solo en claro', () => {
    const t = leer('src/pantallas/Relaciona.tsx');
    expect(t.split("'--c': 'light-dark(#29742e, #2e7d32)'").length - 1).toBe(2);
    expect(t).not.toContain("'--c': '#29742e'");
  });

  it('Examen: --c nuevo solo en claro', () => {
    const t = leer('src/pantallas/Examen.tsx');
    expect(t.split("'--c': 'light-dark(#6352c9, #6d5dd3)'").length - 1).toBe(2);
    expect(t).not.toContain("'--c': '#6352c9'");
  });

  it('--oscuro y --claro conservan en oscuro los valores anteriores', () => {
    expect(oscuro).toContain('--oscuro:#1d1e29; --claro:#f2f2f6;');
  });
});
