import { describe, expect, it } from 'vitest';
import type { Evento } from '../datos/eventos.ts';
import { dominioConceptos, dominioDe } from './dominio.ts';
import { mazo, idTarjeta } from './mazo.ts';
import { plan } from './plan.ts';

const ev = (fecha: string, datos: Record<string, unknown>): Evento => ({ id: fecha + JSON.stringify(datos), tipo: 'respuesta', fecha, dispositivo: 'x', datos });

describe('dominio', () => {
  it('clasifica por las últimas respuestas', () => {
    const m = dominioConceptos([1, 2, 3].map(i => ev(`2026-12-0${i}T10:00:00Z`, { conceptos: ['a'], acierto: true })).concat(ev('2026-12-01T10:00:00Z', { conceptos: ['b'], acierto: false })));
    expect(dominioDe(m, 'a').estado).toBe('domina'); expect(dominioDe(m, 'b').estado).toBe('flojo'); expect(dominioDe(m, 'c').estado).toBe('nuevo');
  });
});
describe('mazo', () => {
  it('incluye todas: vencidas, nuevas y aprendidas', () => {
    const e = [ev('2026-11-01T10:00:00Z', { actividad: idTarjeta('a'), acierto: false }), ev('2026-12-01T10:00:00Z', { actividad: idTarjeta('b'), acierto: true })];
    const r = mazo(['b', 'c', 'a'], e, new Date('2026-12-01T11:00:00Z'));
    expect(r.map(x => x.id)).toEqual(['a', 'c', 'b']); expect(r.map(x => x.estado)).toEqual(['toca', 'nueva', 'aprendida']);
  });
});
describe('plan', () => {
  const temas = [{ id: 't', titulo: 'T', apartados: ['1', '2', '3', '4', '5'], asignatura: 'x' }];
  it('reparte lo pendiente y deja el último día para repasar', () => {
    const p = plan({ id: 's', asignatura: 'x', titulo: 's', fecha: '2026-12-05' }, temas, new Set(['1']), new Date(2026, 11, 1, 9));
    expect(p.map(d => d.apartados.length)).toEqual([2, 1, 1, 0]); expect(p.at(-1)!.repaso).toBe(true);
  });
  it('vacío si el simulacro ya pasó', () => { expect(plan({ id: 's', asignatura: 'x', titulo: 's', fecha: '2026-11-01' }, temas, new Set(), new Date(2026, 11, 1))).toEqual([]); });
  it('sin temas marcados: solo los de la asignatura del simulacro', () => {
    const temasXY = [
      { id: 'tx', titulo: 'Tx', apartados: ['1', '2'], asignatura: 'x' },
      { id: 'ty', titulo: 'Ty', apartados: ['3', '4', '5'], asignatura: 'y' },
    ];
    const p = plan({ id: 's', asignatura: 'x', titulo: 's', fecha: '2026-12-05' }, temasXY, new Set(), new Date(2026, 11, 1, 9));
    expect(p.flatMap(d => d.apartados)).toEqual(['1', '2']);
  });
  it('con temas marcados: manda la lista aunque haya temas de otra asignatura', () => {
    const temasXY = [
      { id: 'tx', titulo: 'Tx', apartados: ['1', '2'], asignatura: 'x' },
      { id: 'ty', titulo: 'Ty', apartados: ['3', '4', '5'], asignatura: 'y' },
    ];
    const p = plan({ id: 's', asignatura: 'x', titulo: 's', fecha: '2026-12-05', temas: ['ty'] }, temasXY, new Set(), new Date(2026, 11, 1, 9));
    expect(p.flatMap(d => d.apartados)).toEqual(['3', '4', '5']);
  });
});

import { confusiones } from './confusiones.ts';
describe('confusiones', () => {
  it('cuenta pares repetidos en cualquier orden', () => {
    const f = (a: string, b: string, i: number): Evento => ({ id: `c${i}`, tipo: 'respuesta', fecha: `2026-12-0${i}T10:00:00Z`, dispositivo: 'x', datos: { conceptos: [a], confundido: b, acierto: false } });
    expect(confusiones([f('hifa', 'miceli', 1), f('miceli', 'hifa', 2), f('quitina', 'llavor', 3)])).toEqual([{ a: 'hifa', b: 'miceli', veces: 2 }]);
  });
});
