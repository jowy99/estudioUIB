import { describe, expect, it } from 'vitest';
import { repartir, type Anc } from './etiquetas-margen.ts';

describe('repartir', () => {
  it('reparte la mitad a cada lado', () => {
    const anclas: Anc[] = [
      { id: 'a', x: 10, y: 10 },
      { id: 'b', x: 20, y: 20 },
      { id: 'c', x: 30, y: 30 },
      { id: 'd', x: 40, y: 40 },
      { id: 'e', x: 50, y: 50 },
    ];
    const alto: Record<string, number> = { a: 30, b: 30, c: 30, d: 30, e: 30 };
    const resultado = repartir(anclas, alto, 400, 6);

    const izq = resultado.filter(r => r.lado === 'i');
    const der = resultado.filter(r => r.lado === 'd');
    expect(izq.length).toBe(3);
    expect(der.length).toBe(2);
    expect(izq.map(r => r.id)).toEqual(['a', 'b', 'c']);
    expect(der.map(r => r.id)).toEqual(['d', 'e']);
  });

  it('no se solapan y ninguna queda por encima de 0', () => {
    const anclas: Anc[] = Array.from({ length: 12 }, (_, i) => ({
      id: `a${i}`,
      x: i * 10,
      y: 100,
    }));
    const alto: Record<string, number> = Object.fromEntries(
      anclas.map(a => [a.id, 40]),
    );
    const resultado = repartir(anclas, alto, 200, 6);

    for (const r of resultado) {
      expect(r.top).toBeGreaterThanOrEqual(0);
    }

    const lados: Map<string, typeof resultado> = new Map();
    for (const r of resultado) {
      const arr = lados.get(r.lado) ?? [];
      arr.push(r);
      lados.set(r.lado, arr);
    }

    for (const [, lista] of lados) {
      const ordenada = [...lista].sort((a, b) => a.top - b.top);
      for (let i = 0; i < ordenada.length - 1; i++) {
        expect(ordenada[i + 1]!.top).toBeGreaterThanOrEqual(
          ordenada[i]!.top + 40 + 6 - 0.001,
        );
      }
    }
  });

  it('respeta el lugar cuando cabe', () => {
    const anclas: Anc[] = [
      { id: 'a', x: 10, y: 100 },
      { id: 'b', x: 90, y: 200 },
    ];
    const alto: Record<string, number> = { a: 20, b: 20 };
    const resultado = repartir(anclas, alto, 400, 6);

    const a = resultado.find(r => r.id === 'a')!;
    const b = resultado.find(r => r.id === 'b')!;
    expect(a.top).toBe(90);
    expect(b.top).toBe(190);
  });

  it('sube las que se salen por abajo', () => {
    const anclas: Anc[] = [
      { id: 'a', x: 10, y: 390 },
      { id: 'b', x: 20, y: 390 },
      { id: 'c', x: 30, y: 390 },
    ];
    const alto: Record<string, number> = { a: 40, b: 40, c: 40 };
    const resultado = repartir(anclas, alto, 400, 6);

    const izq = resultado.filter(r => r.lado === 'i').sort((a, b) => a.top - b.top);

    // Último top + 40 <= 400
    const ultimo = izq[izq.length - 1]!;
    expect(ultimo.top + 40).toBeLessThanOrEqual(400.001);

    // No se solapan
    for (let i = 0; i < izq.length - 1; i++) {
      expect(izq[i + 1]!.top).toBeGreaterThanOrEqual(
        izq[i]!.top + 40 + 6 - 0.001,
      );
    }
  });
});
