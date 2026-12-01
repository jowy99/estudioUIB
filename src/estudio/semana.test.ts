import { describe, expect, it } from 'vitest';
import type { Paquete } from '../contenido/esquema.ts';
import type { Evento } from '../datos/eventos.ts';
import { ics, racha, resumenSemana } from './semana.ts';

// ── Datos ────────────────────────────────────────────────────────

let n = 0;
const leido = (fecha: string): Evento => ({ id: 'e' + n++, tipo: 'apartado-leido', fecha, dispositivo: 'd', datos: { apartado: 'a1' } });
const resp = (fecha: string, conceptos: string[], acierto: boolean): Evento => ({ id: 'e' + n++, tipo: 'respuesta', fecha, dispositivo: 'd', datos: { actividad: 'q', conceptos, acierto } });
const dias = (lunes: string, k: number) => Array.from({ length: k }, (_, i) => leido(new Date(new Date(lunes + 'T10:00:00').getTime() + i * 86400000).toISOString()));
const paquete = { conceptos: [{ id: 'c1', termino: 'Cèl·lula' }, { id: 'c2', termino: 'Nucli' }] } as unknown as Paquete;
const ahora = new Date('2026-12-02T12:00:00');

// ── Pruebas ──────────────────────────────────────────────────────

describe('semana', () => {
  it('racha sin eventos devuelve semanas 0, protegidas 0, estaSemana false', () => {
    expect(racha([], ahora, 4)).toEqual({ semanas: 0, protegidas: 0, estaSemana: false });
  });

  it('tres semanas con 4 días y ninguna en la actual → semanas 3, estaSemana false', () => {
    const evs = [...dias('2026-11-09', 4), ...dias('2026-11-16', 4), ...dias('2026-11-23', 4)];
    expect(racha(evs, ahora, 4)).toEqual({ semanas: 3, protegidas: 0, estaSemana: false });
  });

  it('tres semanas con 4 días más 4 días en la actual → semanas 4, estaSemana true', () => {
    const evs = [...dias('2026-11-09', 4), ...dias('2026-11-16', 4), ...dias('2026-11-23', 4), ...dias('2026-11-30', 4)];
    expect(racha(evs, ahora, 4)).toEqual({ semanas: 4, protegidas: 0, estaSemana: true });
  });

  it('protección: 4 días en 02-11, 09-11, 23-11 y solo 1 en 16-11 → semanas 3, protegidas 1', () => {
    const evs = [...dias('2026-11-02', 4), ...dias('2026-11-09', 4), ...dias('2026-11-16', 1), ...dias('2026-11-23', 4)];
    expect(racha(evs, ahora, 4)).toEqual({ semanas: 3, protegidas: 1, estaSemana: false });
  });

  it('dos semanas malas en el mismo mes rompen la racha → semanas 1', () => {
    const evs = [...dias('2026-11-02', 4), ...dias('2026-11-09', 1), ...dias('2026-11-16', 1), ...dias('2026-11-23', 4)];
    expect(racha(evs, ahora, 4).semanas).toBe(1);
  });

  it('resumenSemana con 2 días, 5 preguntas, 3 aciertos, dominados c1, repasar c2', () => {
    const evs = [...dias('2026-11-30', 2), resp('2026-12-01T10:00:00', ['c1'], true), resp('2026-12-01T10:00:00', ['c1'], true), resp('2026-12-01T10:00:00', ['c1'], true), resp('2026-12-01T11:00:00', ['c2'], false), resp('2026-12-01T11:00:00', ['c2'], false)];
    const resultado = resumenSemana([paquete], evs, ahora);
    expect(resultado.dias).toBe(2);
    expect(resultado.apartados).toBe(1);
    expect(resultado.preguntas).toBe(5);
    expect(resultado.aciertos).toBe(3);
    expect(resultado.dominados.map(d => d.id)).toEqual(['c1']);
    expect(resultado.repasar.map(r => r.id)).toEqual(['c2']);
  });

  it('las respuestas de la semana anterior no cuentan en preguntas', () => {
    const evs = dias('2026-11-30', 2).concat(resp('2026-11-25T10:00:00', ['c1'], true));
    const resultado = resumenSemana([paquete], evs, ahora);
    expect(resultado.preguntas).toBe(0);
  });

  it('ics genera VCALENDAR con DTSTART, DTEND y SUMMARY correctos', () => {
    const salida = ics([{ id: 'x1', titulo: 'Parcial', fecha: '2026-12-18', asignatura: 'a' }], () => 'Ciències', new Date('2026-12-01T00:00:00Z'));
    expect(salida).toContain('DTSTART;VALUE=DATE:20261218');
    expect(salida).toContain('DTEND;VALUE=DATE:20261219');
    expect(salida).toContain('SUMMARY:Parcial · Ciències');
    expect(salida.startsWith('BEGIN:VCALENDAR')).toBe(true);
  });

  it('ics escapa comas en el título', () => {
    const salida = ics([{ id: 'x2', titulo: 'Parcial, tema 4', fecha: '2026-12-18', asignatura: 'a' }], () => 'Ciències', new Date('2026-12-01T00:00:00Z'));
    expect(salida).toContain('Parcial\\, tema 4');
  });
});
