import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const toast = readFileSync('src/ui/toast.css', 'utf8');
const bx = readFileSync('src/ui/buscador.css', 'utf8');
const bxTsx = readFileSync('src/ui/Buscador.tsx', 'utf8');
const juegos = readFileSync('src/pantallas/juegos.css', 'utf8');
const fuera = (css: string) => css.slice(css.lastIndexOf('\n}') + 2);

describe('remate del modo oscuro (#37)', () => {
  it('el aviso de acierto no queda como píldora clara en oscuro', () => {
    expect(toast).not.toMatch(/\[data-theme="dark"\] \.aviso\.ok\{background:var\(--claro\)/);
    expect(toast).toMatch(/\[data-theme="dark"\] \.aviso\.ok\{box-shadow:inset 0 0 0 1\.5px var\(--ok\),var\(--shadow\)\}/);
  });
  it('los iconos del buscador no llevan el color en línea y se adaptan en oscuro', () => {
    expect(bxTsx).not.toMatch(/class="bx-ic" style=/);
    expect(fuera(bx)).toMatch(/\[data-theme="dark"\] \.bx-ic\{[^}]*color:#111/);
  });
  it('el banner de Juegos tiene texto blanco con contraste AA en oscuro', () => {
    expect(juegos).toMatch(/\[data-theme="dark"\] \.p-juegos \.jg-banner\{background:linear-gradient\(120deg,#5a47cc,#6a58dc\)/);
  });
});
