import { describe, expect, it } from 'vitest';
import { apartar, cabe, colocarChapas, pisadas, type Caja } from './etiquetas.ts';

const solapes = (cajas: Caja[], c: { x: number; y: number }[]): number => {
  let n = 0;
  for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) {
    const ox = (cajas[i]!.w + cajas[j]!.w) / 2 - Math.abs(c[j]!.x - c[i]!.x);
    const oy = (cajas[i]!.h + cajas[j]!.h) / 2 - Math.abs(c[j]!.y - c[i]!.y);
    if (ox > 0 && oy > 0) n++;
  }
  return n;
};

describe('apartar', () => {
  it('separa cajas amontonadas sin que se pisen', () => {
    const cajas: Caja[] = [[100, 100], [110, 104], [105, 98], [180, 100], [186, 106], [60, 60]].map(([x, y]) => ({ x: x!, y: y!, w: 90, h: 24 }));
    const c = apartar(cajas, 400, 300);
    expect(c).toHaveLength(6);
    expect(solapes(cajas, c)).toBe(0);
  });
  it('deja quietas las cajas que ya no se pisan', () => {
    const cajas: Caja[] = [{ x: 50, y: 50, w: 40, h: 20 }, { x: 200, y: 150, w: 40, h: 20 }];
    expect(apartar(cajas, 400, 300)).toEqual([{ x: 50, y: 50 }, { x: 200, y: 150 }]);
  });
  it('mantiene las cajas dentro del lienzo', () => {
    const cajas: Caja[] = [{ x: 2, y: 2, w: 60, h: 20 }, { x: 398, y: 298, w: 60, h: 20 }];
    const c = apartar(cajas, 400, 300);
    expect(c[0]!.x).toBeGreaterThanOrEqual(30); expect(c[0]!.y).toBeGreaterThanOrEqual(10);
    expect(c[1]!.x).toBeLessThanOrEqual(370); expect(c[1]!.y).toBeLessThanOrEqual(290);
  });
  it('no modifica la entrada', () => {
    const cajas: Caja[] = [{ x: 10, y: 10, w: 50, h: 20 }, { x: 12, y: 11, w: 50, h: 20 }];
    const copia = JSON.parse(JSON.stringify(cajas));
    apartar(cajas, 400, 300);
    expect(cajas).toEqual(copia);
  });
  it('no mueve las cajas fijas y aparta a las demás', () => {
    const cajas: Caja[] = [{ x: 100, y: 100, w: 60, h: 24 }, { x: 104, y: 102, w: 30, h: 30 }];
    const c = apartar(cajas, 400, 300, 3, new Set([1]));
    expect(c[1]).toEqual({ x: 104, y: 102 });
    expect(solapes(cajas, c)).toBe(0);
  });
});

describe('pisadas', () => {
  it('cuenta las parejas que se solapan', () => {
    const cajas: Caja[] = [{ x: 10, y: 10, w: 20, h: 20 }, { x: 20, y: 10, w: 20, h: 20 }, { x: 200, y: 10, w: 20, h: 20 }];
    expect(pisadas(cajas, cajas)).toBe(1);
  });
  it('dos cajas que solo se tocan no se pisan', () => {
    const cajas: Caja[] = [{ x: 10, y: 10, w: 20, h: 20 }, { x: 30, y: 10, w: 20, h: 20 }];
    expect(pisadas(cajas, cajas)).toBe(0);
  });
});

describe('cabe', () => {
  const puntos = (xs: number[]): Caja[] => xs.map(x => ({ x, y: 100, w: 30, h: 30 }));
  it('es verdadero si hay sitio de sobra en todos los pasos', () => {
    const nombres: Caja[] = [100, 200, 300].map(x => ({ x, y: 100, w: 60, h: 24 }));
    expect(cabe(nombres, puntos([100, 200, 300]), 600, 300)).toBe(true);
  });
  it('es falso si las etiquetas no caben en el lienzo', () => {
    const nombres: Caja[] = [100, 105, 110, 115].map(x => ({ x, y: 50, w: 180, h: 24 }));
    expect(cabe(nombres, puntos([100, 105, 110, 115]), 200, 60)).toBe(false);
  });
});

describe('colocarChapas', () => {
  const dentro = (c: { x: number; y: number }, w: number, h: number, t: number) => c.x - t / 2 >= 0 && c.x + t / 2 <= w && c.y - t / 2 >= 0 && c.y + t / 2 <= h;
  it('la chapa nunca tapa su propio punto: el primer sitio libre es (+30, 0)', () => {
    expect(colocarChapas([{ x: 100, y: 100 }], 300, 200, 22)).toEqual([{ x: 130, y: 100 }]);
  });
  it('si el primer sitio se sale del lienzo, usa el siguiente que quepa', () => {
    expect(colocarChapas([{ x: 280, y: 100 }], 300, 200, 22)).toEqual([{ x: 250, y: 100 }]);
  });
  it('dos puntos juntos no reciben chapas que se pisen', () => {
    const c = colocarChapas([{ x: 100, y: 100 }, { x: 104, y: 100 }], 300, 200, 22);
    expect(Math.abs(c[0]!.x - c[1]!.x) >= 25 || Math.abs(c[0]!.y - c[1]!.y) >= 25).toBe(true);
  });
  it('ninguna chapa cae sobre un punto de las demás partes', () => {
    const pts = [{ x: 100, y: 100 }, { x: 118, y: 82 }];
    const c = colocarChapas(pts, 300, 200, 22);
    for (const q of pts) expect(Math.abs(c[0]!.x - q.x) >= 18 || Math.abs(c[0]!.y - q.y) >= 18).toBe(true);
  });
  it('mantiene todas las chapas dentro del lienzo cuando hay sitio', () => {
    const pts = [{ x: 40, y: 12 }, { x: 260, y: 12 }, { x: 40, y: 188 }, { x: 260, y: 188 }, { x: 150, y: 100 }];
    for (const c of colocarChapas(pts, 300, 200, 22)) expect(dentro(c, 300, 200, 22)).toBe(true);
  });
  it('no modifica la entrada y devuelve una chapa por punto', () => {
    const pts = [{ x: 50, y: 50 }, { x: 60, y: 50 }];
    const copia = JSON.parse(JSON.stringify(pts));
    expect(colocarChapas(pts, 300, 200, 24)).toHaveLength(2);
    expect(pts).toEqual(copia);
  });
});
