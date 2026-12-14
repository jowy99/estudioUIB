import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import ef from '../../contenido/22121-educacio-fisica/paquete.json';
import { dibujoDe } from './dibujos.ts';

const tema = (id: string) => ef.temas.find(t => t.id === id)!;
const iconos = readFileSync('src/ui/Iconos.tsx', 'utf8');

describe('tarjetas de Educació Física', () => {
  it('divide el tema 1 en 7 tarjetas sin perder apartados', () => {
    const grupos = tema('ef-t1').subtemas.map(s => s.apartados.map(a => a.numero).join(' '));
    expect(grupos).toEqual(['1.1 1.2', '1.3 1.4', '1.5 1.6', '1.7 1.8', '1.9 1.12', '1.10 1.11', '1.13']);
    expect(tema('ef-t1').subtemas.map(s => s.id)).toEqual([1, 2, 3, 4, 5, 6, 7].map(n => `ef-t1-${n}`));
  });

  it('da un dibujo distinto y existente a cada tarjeta de los temas 1 y 6', () => {
    const usados = [...tema('ef-t1').subtemas, ...tema('ef-t6').subtemas].map(s => dibujoDe('ef', s.id, 0));
    expect(new Set(usados).size).toBe(11);
    for (const id of usados) expect(iconos).toContain(`<symbol id="${id}"`);
  });

  it('deja sin dibujo los temas sin decidir y no cambia Ciències', () => {
    expect(dibujoDe('ef', 'ef-t2-1', 0)).toBeUndefined();
    expect(dibujoDe('ce1', 't1-1', 8)).toBe('d-1');
  });
});
