import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

describe('theme-color en oscuro = fondo negro (#37)', () => {
  it('tema.js y alternarTema usan #000000, no el azulado antiguo', () => {
    for (const f of ['public/tema.js', 'src/ui/Navegacion.tsx']) {
      const s = readFileSync(f, 'utf8');
      expect(s).not.toContain("'#16181d' : '#f2f2f6'");
      expect(s).toContain("'#000000' : '#f2f2f6'");
    }
  });
});
