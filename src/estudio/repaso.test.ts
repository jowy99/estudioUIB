import { describe, expect, it } from 'vitest';
import type { Actividad } from '../contenido/esquema.ts';
import type { Evento } from '../datos/eventos.ts';
import { conSemilla } from './juego.ts';
import { estadoRepaso, sesionRepaso, tarjetas, POR_MINUTO } from './repaso.ts';

const t = (id: string) => ({ tipo: 'test', id, apartado: 'a1', conceptos: [], dificultad: 2, origen: 'original', estado: 'aprobado', pregunta: id, correcta: 'sí', distractores: ['no', 'quizá'], explicacion: 'x' }) as unknown as Actividad;
const o = (id: string) => ({ tipo: 'ordenar', id, apartado: 'a1', conceptos: [], dificultad: 2, origen: 'original', estado: 'aprobado', enunciado: id, pasos: ['1', '2', '3'], explicacion: 'x' }) as unknown as Actividad;
const r = (actividad: string, fecha: string, acierto: boolean, id = actividad + fecha): Evento => ({ id, tipo: 'respuesta', fecha, dispositivo: 'd', datos: { actividad, conceptos: [], acierto } });

const DIA = '2026-12-01T10:00:00.000Z';
const ahora = new Date('2026-12-01T10:05:00.000Z');

describe('repaso', () => {
  it('tarjetas([]) devuelve un Map vacío', () => {
    expect(tarjetas([]).size).toBe(0);
  });

  it('Con una respuesta acertada de q1 en DIA, tarjetas(...) tiene q1 y su due es posterior a ahora', () => {
    const tds = tarjetas([r('q1', DIA, true)]);
    expect(tds.has('q1')).toBe(true);
    expect(tds.get('q1')!.due.getTime()).toBeGreaterThan(ahora.getTime());
  });

  it('Una actividad nunca respondida aparece en nuevas y no en pendientes', () => {
    const acts = [t('q1'), t('q2')];
    const { pendientes, nuevas } = estadoRepaso(acts, [r('q1', DIA, true)], ahora);
    expect(nuevas.map(a => a.id)).toContain('q2');
    expect(pendientes.map(a => a.id)).not.toContain('q2');
  });

  it('Una actividad acertada en DIA NO está en pendientes con ahora, pero SÍ lo está con 2027-06-01', () => {
    const acts = [t('q1')];
    const { pendientes: p1 } = estadoRepaso(acts, [r('q1', DIA, true)], ahora);
    expect(p1.map(a => a.id)).not.toContain('q1');
    const { pendientes: p2 } = estadoRepaso(acts, [r('q1', DIA, true)], new Date('2027-06-01T00:00:00.000Z'));
    expect(p2.map(a => a.id)).toContain('q1');
  });

  it('Una actividad fallada en DIA está en pendientes con 2026-12-03', () => {
    const acts = [t('q1')];
    const { pendientes } = estadoRepaso(acts, [r('q1', DIA, false)], new Date('2026-12-03T00:00:00.000Z'));
    expect(pendientes.map(a => a.id)).toContain('q1');
  });

  it('Las actividades de tipo ordenar no aparecen ni en pendientes ni en nuevas', () => {
    const acts = [o('ord1')];
    const { pendientes, nuevas } = estadoRepaso(acts, [], ahora);
    expect(pendientes).toHaveLength(0);
    expect(nuevas).toHaveLength(0);
  });

  it('Orden de pendientes: q1 fallada en DIA y q2 fallada en DIA+2h; con 2027-01-01, pendientes es [q1,q2]', () => {
    const acts = [t('q1'), t('q2')];
    const { pendientes } = estadoRepaso(acts, [r('q1', DIA, false), r('q2', '2026-12-01T12:00:00.000Z', false)], new Date('2027-01-01T00:00:00.000Z'));
    expect(pendientes.map(a => a.id)).toEqual(['q1', 'q2']);
  });

  it('sesionRepaso con 1 minuto devuelve como mucho POR_MINUTO actividades', () => {
    const acts = Array.from({ length: 20 }, (_, i) => t(`q${i}`));
    const sesion = sesionRepaso(acts, [], 1);
    expect(sesion.length).toBeLessThanOrEqual(POR_MINUTO);
  });

  it('sesionRepaso con q1 fallada y semilla 1 devuelve q1 como primer elemento', () => {
    const acts = [t('q1'), t('q2'), t('q3'), t('q4')];
    const sesion = sesionRepaso(acts, [r('q1', DIA, false)], 1, new Date('2026-12-05T00:00:00.000Z'), conSemilla(1));
    expect(sesion[0]!.id).toBe('q1');
  });

  it('El orden de los eventos en el array no cambia el resultado', () => {
    const e1 = r('act', DIA, false);
    const e2 = r('act', '2026-12-02T10:00:00.000Z', true);
    const t1 = tarjetas([e1, e2]);
    const t2 = tarjetas([e2, e1]);
    expect(t1.get('act')!.due.getTime()).toBe(t2.get('act')!.due.getTime());
  });
  it('al añadir respuestas nuevas, el cálculo incremental da lo mismo que recalcular todo', () => {
    const a = [r('q1', DIA, false), r('q2', DIA, true), r('q1', '2026-12-02T10:00:00.000Z', true)];
    tarjetas(a);
    const b = [...a, r('q2', '2026-12-03T10:00:00.000Z', false), r('q3', '2026-12-03T11:00:00.000Z', true)];
    const incremental = tarjetas(b);
    const completo = tarjetas([...b].reverse());   // otra lista, no es prolongación: se recalcula entero
    for (const id of ['q1', 'q2', 'q3']) expect(incremental.get(id)!.due.getTime()).toBe(completo.get(id)!.due.getTime());
  });
});
