import { describe, expect, it } from 'vitest';
import ce1 from '../../contenido/22123-ciencies-experimentals-1/paquete.json';
import ef from '../../contenido/22121-educacio-fisica/paquete.json';

type P = { temas: { id: string; subtemas: { id: string; apartados: { id: string }[] }[] }[]; conceptos: { id: string }[]; actividades: { id: string }[] };
const ids = (p: P) => [
  ...p.temas.flatMap(t => [t.id, ...t.subtemas.flatMap(s => [s.id, ...s.apartados.map(a => a.id)])]),
  ...p.conceptos.map(c => c.id), ...p.actividades.map(a => a.id),
];

describe('paquetes de contenido', () => {
  it('no comparten ningún identificador entre asignaturas', () => {
    const deCe1 = new Set(ids(ce1 as unknown as P));
    expect(ids(ef as unknown as P).filter(i => deCe1.has(i))).toEqual([]);
  });
});
