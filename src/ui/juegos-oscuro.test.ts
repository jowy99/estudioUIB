import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const juego = readFileSync('src/pantallas/juego.css', 'utf8');
const juegos = readFileSync('src/pantallas/juegos.css', 'utf8');

describe('juegos en oscuro (bloque 4)', () => {
  it('la letra de la opción acertada o fallada usa texto oscuro (el blanco sobre verde/amarillo claro no llega a 3:1)', () => {
    expect(juego).toMatch(/\[data-theme="dark"\] \.p-juego \.opt\.right \.k\s*\{[^}]*color:\s*var\(--on-accent\)/);
    expect(juego).toMatch(/\[data-theme="dark"\] \.p-juego \.opt\.wrong \.k\s*\{[^}]*color:\s*var\(--on-accent\)/);
  });
  it('esas reglas van fuera del @scope', () => {
    const fin = juego.indexOf('[data-theme="dark"] .p-juego .opt.right .k');
    expect(fin).toBeGreaterThan(juego.indexOf('@media not all and (min-width:1000px)'));
  });
  it('la tarjeta de juego en oscuro se mezcla con la superficie neutra, no con el azul antiguo', () => {
    expect(juegos).not.toContain('#20242c');
    expect(juegos).toMatch(/\[data-theme="dark"\] \.p-juegos \.jg-tarjeta\s*\{[^}]*color-mix\(in srgb,\s*var\(--c\) 22%,\s*var\(--surface\)\)/);
  });
});
