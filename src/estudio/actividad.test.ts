import { describe, expect, it } from 'vitest';
import type { Paquete } from '../contenido/esquema.ts';
import type { Evento } from '../datos/eventos.ts';
import { paraRepasar, partidas, progresoJuego, record, semana } from './actividad.ts';

let n = 0;
const ev = (tipo: string, fecha: string, datos: Record<string, unknown>): Evento => ({ id: `e${n++}`, tipo, fecha, dispositivo: 'd', datos } as Evento);
const resp = (fecha: string, acierto: boolean, conceptos: string[] = []) => ev('respuesta', fecha, { actividad: 'a', conceptos, acierto });
const ahora = new Date(2026, 10, 30, 18);   // lunes 30-11-2026

describe('actividad', () => {
  const eventos = [
    resp('2026-11-27T10:00:00Z', true),                       // semana anterior
    resp('2026-11-30T09:00:00Z', true, ['hifa']), resp('2026-11-30T09:01:00Z', false, ['hifa']), resp('2026-11-30T09:02:00Z', false, ['hifa']),
    resp('2026-11-30T09:03:00Z', false, ['miceli']), resp('2026-11-30T09:04:00Z', true, ['miceli']),
    ev('sesion', '2026-11-29T10:00:00Z', { juego: 'contrarreloj', aciertos: 9, total: 12 }),
    ev('sesion', '2026-11-30T10:00:00Z', { juego: 'contrarreloj', aciertos: 14, total: 16 }),
    ev('sesion', '2026-11-30T11:00:00Z', { juego: 'test', aciertos: 8, total: 10 }),
  ];
  it('cuenta la semana desde el lunes', () => { expect(semana(eventos, ahora)).toEqual({ preguntas: 5, aciertos: 40 }); });
  it('lista las partidas de la más reciente a la más antigua', () => { expect(partidas(eventos).map(p => p.juego)).toEqual(['test', 'contrarreloj', 'contrarreloj']); });
  it('récord y progreso por juego', () => {
    expect(record(eventos, 'contrarreloj')).toBe(14);
    expect(record(eventos, 'vf')).toBeNull();
    expect(progresoJuego(eventos, 'contrarreloj')).toBe(82);
  });
  it('para repasar: solo los que fallas más de lo que aciertas', () => {
    const p = { conceptos: [{ id: 'hifa', termino: 'Hifa' }, { id: 'miceli', termino: 'Miceli' }] } as unknown as Paquete;
    expect(paraRepasar([p], eventos)).toEqual([{ id: 'hifa', termino: 'Hifa', fallos: 2 }]);
  });
});
