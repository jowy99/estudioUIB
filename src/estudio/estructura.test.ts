import { describe, expect, it } from 'vitest';
import type { Paquete } from '../contenido/esquema.ts';
import { arbol, circulo, enlaces } from './estructura.ts';

const texto = (md: string) => ({ tipo: 'texto', md });
const paquete = {
  temas: [{ id: 't1', numero: 1, titulo: 'Tema', subtemas: [
    { id: 's1', numero: '1', titulo: 'Uno', ideas: ['idea'], apartados: [
      { id: 'a1', numero: '1.1', titulo: 'A1', bloques: [texto('La [[celula|cèl·lula]] i el [[nucli|nucli]].')] },
      { id: 'a2', numero: '1.2', titulo: 'A2', bloques: [texto('Altra vegada la [[celula|cèl·lula]] i la [[paret|paret]].')] },
    ] },
    { id: 's2', numero: '2', titulo: 'Dos', apartados: [
      { id: 'a3', numero: '2.1', titulo: 'A3', bloques: [texto('El [[fantasma|res]] no existeix i el [[esborrany|x]] tampoc.')] },
    ] },
  ] }],
  conceptos: [
    { id: 'celula', termino: 'Cèl·lula', definicion: 'd', estado: 'aprobado' },
    { id: 'nucli', termino: 'Nucli', definicion: 'd', estado: 'aprobado' },
    { id: 'paret', termino: 'Paret', definicion: 'd', estado: 'aprobado' },
    { id: 'esborrany', termino: 'E', definicion: 'd', estado: 'borrador' },
  ],
} as unknown as Paquete;

describe('estructura', () => {
  it('enlaces con texto plano', () => {
    expect(enlaces('a [[x|X]] b [[y-2|Y]] c [[x|X]]')).toEqual(['x', 'y-2']);
  });

  it('enlaces con objeto y arrays', () => {
    expect(enlaces({ a: ['[[uno|1]]'], b: '[[dos|2]]' })).toEqual(['uno', 'dos']);
  });

  it('arbol con tema inexistente devuelve null', () => {
    expect(arbol(paquete, 'no')).toBeNull();
  });

  it('arbol con tema valido tiene 2 subtemas y sus ideas', () => {
    const ar = arbol(paquete, 't1')!;
    expect(ar.subtemas).toHaveLength(2);
    expect(ar.subtemas[0]!.ideas).toEqual(['idea']);
    expect(ar.subtemas[1]!.ideas).toEqual([]);
  });

  it('conceptos del apartado a1', () => {
    const ar = arbol(paquete, 't1')!;
    expect(ar.subtemas[0]!.apartados[0]!.conceptos.map(c => c.id)).toEqual(['celula', 'nucli']);
  });

  it('en a2 la celula no se repite', () => {
    const ar = arbol(paquete, 't1')!;
    expect(ar.subtemas[0]!.apartados[1]!.conceptos.map(c => c.id)).toEqual(['paret']);
  });

  it('conceptos del subtema s1', () => {
    const ar = arbol(paquete, 't1')!;
    expect(ar.subtemas[0]!.conceptos.map(c => c.id)).toEqual(['celula', 'nucli', 'paret']);
  });

  it('en a3 no entran inexistentes ni borradores', () => {
    const ar = arbol(paquete, 't1')!;
    expect(ar.subtemas[1]!.apartados[0]!.conceptos.map(c => c.id)).toEqual([]);
  });

  it('circulo(4, 0, 0, 10) da 4 puntos con primero y segundo correctos', () => {
    const pts = circulo(4, 0, 0, 10);
    expect(pts).toHaveLength(4);
    expect(pts[0]).toEqual({ x: 0, y: -10 });
    expect(pts[1]).toEqual({ x: 10, y: 0 });
  });

  it('circulo(0, 5, 5, 3) es []', () => {
    expect(circulo(0, 5, 5, 3)).toEqual([]);
  });
});
