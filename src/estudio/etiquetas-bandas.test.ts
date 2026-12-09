import { describe, expect, it } from 'vitest';
import { repartirBandas, repartirMixto, type Punto } from './etiquetas-bandas.ts';

describe('repartirBandas', () => {
  it('reparte 5 puntos en arriba y abajo', () => {
    const partes: Punto[] = [
      { id: 'a', x: 10, y: 50 },
      { id: 'b', x: 90, y: 10 },
      { id: 'c', x: 50, y: 90 },
      { id: 'd', x: 30, y: 20 },
      { id: 'e', x: 70, y: 60 },
    ];
    expect(repartirBandas(partes)).toEqual({ arriba: ['a', 'd', 'b'], abajo: ['c', 'e'] });
  });

  it('vacío devuelve dos listas vacías', () => {
    expect(repartirBandas([])).toEqual({ arriba: [], abajo: [] });
  });

  it('1 punto va a arriba', () => {
    const partes: Punto[] = [{ id: 'x', x: 0, y: 0 }];
    expect(repartirBandas(partes)).toEqual({ arriba: ['x'], abajo: [] });
  });

  it('no modifica la entrada', () => {
    const partes: Punto[] = [
      { id: 'a', x: 10, y: 50 },
      { id: 'b', x: 90, y: 10 },
      { id: 'c', x: 50, y: 90 },
    ];
    const copia = partes.map(p => ({ ...p }));
    repartirBandas(partes);
    expect(partes).toEqual(copia);
  });
});

describe('repartirMixto', () => {
  it('reparte con maxLado 1 y ancho 100', () => {
    const partes: Punto[] = [
      { id: 'a', x: 5, y: 0 },
      { id: 'b', x: 50, y: 0 },
      { id: 'c', x: 97, y: 0 },
      { id: 'd', x: 30, y: 0 },
    ];
    expect(repartirMixto(partes, 100, 1)).toEqual({ lados: ['c', 'a'], centro: ['b', 'd'] });
  });

  it('maxLado 5 con 3 puntos va todo a lados', () => {
    const partes: Punto[] = [
      { id: 'a', x: 10, y: 0 },
      { id: 'b', x: 20, y: 0 },
      { id: 'c', x: 30, y: 0 },
    ];
    expect(repartirMixto(partes, 100, 5)).toEqual({ lados: ['a', 'b', 'c'], centro: [] });
  });

  it('vacío devuelve dos listas vacías', () => {
    expect(repartirMixto([], 100, 3)).toEqual({ lados: [], centro: [] });
  });
});
