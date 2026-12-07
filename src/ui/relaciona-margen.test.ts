import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

/** #39: el texto de Relaciona no queda pegado al borde de su tarjeta (I-01). Decisión del usuario 7-12-2026. */
const css = readFileSync('src/pantallas/relaciona.css', 'utf-8').replace(/\s+/g, ' ');

describe('Relaciona · margen interior de las opciones', () => {
  it('padding 10px 16px en general', () => {
    expect(css).toContain('min-height:56px;padding:10px 16px;');
  });
  it('padding 8px 16px a menos de 380 px', () => {
    expect(css).toContain('@media (max-width:380px){.rl-op{font-size:14px;padding:8px 16px}}');
  });
});
