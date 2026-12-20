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

  it('reparte los temas 2 a 5 en tarjetas sin perder apartados', () => {
    for (const [id, tarjetas, total] of [['ef-t2', 4, 8], ['ef-t3', 5, 12], ['ef-t4', 5, 11], ['ef-t5', 5, 14]] as const) {
      const subtemas = tema(id).subtemas;
      expect(subtemas.map(s => s.id)).toEqual(Array.from({ length: tarjetas }, (_, i) => `${id}-${i + 1}`));
      expect(new Set(subtemas.flatMap(s => s.apartados.map(a => a.id))).size).toBe(total);
    }
  });

  it('da un dibujo distinto y existente a cada tarjeta de todos los temas', () => {
    const subtemas = ef.temas.flatMap(t => t.subtemas);
    const usados = subtemas.map(s => dibujoDe('ef', s.id, 0));
    expect(usados.filter(Boolean).length).toBe(subtemas.length);
    expect(new Set(usados).size).toBe(subtemas.length);
    for (const id of usados) expect(iconos).toContain(`<symbol id="${id}"`);
  });

  it('la tarjeta de técnica con material propio usa el aro y el cono', () => {
    expect(dibujoDe('ef', 'ef-t1-6', 0)).toBe('d-ef-aros');
  });

  it('no inventa dibujo para tarjetas desconocidas y no cambia Ciències', () => {
    expect(dibujoDe('ef', 'ef-t9-1', 0)).toBeUndefined();
    expect(dibujoDe('ce1', 't4-1', 8)).toBe('d-1');
  });
});

describe('tarjetas de Biología, tema 1', () => {
  it('usa la Tierra, el ammonites y el reloj de arena', () => {
    const usados = ['t1-1', 't1-2', 't1-3'].map((id, i) => dibujoDe('ce1', id, i));
    expect(usados).toEqual(['d-bio-tierra', 'd-bio-ammonites', 'd-bio-reloj']);
    for (const id of usados) expect(iconos).toContain(`<symbol id="${id}"`);
  });
});
