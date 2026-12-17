import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const juegos = readFileSync('src/pantallas/Juegos.tsx', 'utf8');
const selector = readFileSync('src/ui/SelectorAsignatura.tsx', 'utf8');
const src = juegos + selector;
const OSCURO: Record<string, string> = {
  '#5b63c7': '#a9b3ff', '#c2571b': '#ffb48f', '#8e3d8a': '#e3a6df', '#a87a00': '#f0c75e',
  '#2e7d32': '#86cc90', '#0b7a75': '#7fd3cc', '#3d6fb0': '#9cc0f0', '#b03a48': '#f0a3ad', '#7a5c12': '#e0c07a',
};

describe('Juegos.tsx da --cd en oscuro (#37)', () => {
  it('cada juego de JUEGOS tiene cd con su par oscuro', () => {
    const filas = [...src.matchAll(/\{ id: '[a-z]+',[^\n]*?c: '(?:light-dark\(#[0-9a-f]{6}, )?(#[0-9a-f]{6})\)?', (?:cd: '(#[0-9a-f]{6})', )?t: /g)];
    expect(filas.length).toBe(8);
    for (const f of filas) expect(f[2], f[0]).toBe(OSCURO[f[1]!]);
  });
  it('cada style con --c lleva también --cd', () => {
    const estilos = [...src.matchAll(/style=\{\{ '--c': ([^,]+), ([^}]*)\}\}/g)];
    expect(estilos.length).toBe(13); // 9 de juegos + 4 del selector de asignatura (portada, tarjeta, botón y filas del menú)
    for (const e of estilos) {
      const fijo = /^'(?:light-dark\(#[0-9a-f]{6}, )?(#[0-9a-f]{6})\)?'$/.exec(e[1]!);
      const cd = /'--cd': ([^,]+?)\s*(?:,|$)/.exec(e[2]!);
      expect(cd, e[0]).not.toBeNull();
      if (fijo) expect(cd![1], e[0]).toBe(`'${OSCURO[fijo[1]!]}'`);
    }
  });
});
