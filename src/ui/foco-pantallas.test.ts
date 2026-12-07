import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const examenes = readFileSync('src/pantallas/examenes.css', 'utf8');
const buscador = readFileSync('src/ui/buscador.css', 'utf8');

describe('foco de teclado visible en exámenes y buscador', () => {
  it('el botón del historial de exámenes pinta su propio anillo de acento', () => {
    expect(examenes).toMatch(/\.ex-hist-b:focus-visible\{outline:2px solid var\(--accent\);outline-offset:-2px\}/);
  });
  it('el campo del buscador muestra el anillo de acento al enfocar su entrada', () => {
    expect(buscador).toMatch(/\.bx-campo:focus-within\s*\{\s*outline:\s*2px solid var\(--accent\);\s*outline-offset:\s*-2px;?\s*\}/);
  });
});
