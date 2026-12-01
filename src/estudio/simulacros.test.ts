import { describe, expect, it } from 'vitest';
import type { Evento } from '../datos/eventos.ts';
import { sugerencias, CONFIG_SIMULACROS } from './simulacros.ts';
import { minutosPorDia } from './tiempo.ts';

const ev = (tipo: Evento['tipo'], fecha: string, datos: Record<string, unknown>): Evento => ({ id: fecha + tipo, tipo, fecha, dispositivo: 'x', datos });
const temas = [{ id: 't1', titulo: 'Tema 1', apartados: ['a', 'b'] }, { id: 't2', titulo: 'Tema 2', apartados: ['c'] }];
const hoy = new Date(2026, 11, 1, 12);

describe('sugerencias de simulacro', () => {
  it('sugiere a los 3 días de terminar un tema', () => {
    const s = sugerencias([ev('apartado-leido', new Date(2026, 11, 1, 9).toISOString(), { apartado: 'a' }), ev('apartado-leido', new Date(2026, 11, 1, 10).toISOString(), { apartado: 'b' })], temas, [], hoy);
    expect(s).toEqual([{ temas: ['t1'], fecha: '2026-12-04', motivo: 'Has terminado Tema 1', atrasada: false }]);
  });
  it('no sugiere si el tema no está leído entero', () => {
    expect(sugerencias([ev('apartado-leido', hoy.toISOString(), { apartado: 'a' })], temas, [], hoy)).toEqual([]);
  });
  it('tras un aprobado espera 7 días; tras un suspenso, 2', () => {
    const base = [ev('apartado-leido', new Date(2026, 10, 1).toISOString(), { apartado: 'c' })];
    const ok = sugerencias([...base, ev('sesion', new Date(2026, 10, 5).toISOString(), { juego: 'examen', nota: 8, temas: ['t2'] })], temas, [], hoy);
    expect(ok[0]!.fecha).toBe('2026-12-01'); expect(ok[0]!.atrasada).toBe(true);
    const mal = sugerencias([...base, ev('sesion', new Date(2026, 10, 30).toISOString(), { juego: 'simulacro', nota: 4, temas: ['t2'] })], temas, [], hoy);
    expect(mal[0]!.fecha).toBe('2026-12-02'); expect(mal[0]!.motivo).toContain('Repetir');
  });
  it('no repite lo ya planificado y se puede desactivar', () => {
    const e = [ev('apartado-leido', hoy.toISOString(), { apartado: 'c' })];
    expect(sugerencias(e, temas, [{ id: 'p', asignatura: 'x', titulo: 'y', fecha: '2026-12-10', temas: ['t2'] }], hoy)).toEqual([]);
    expect(sugerencias(e, temas, [], hoy, { ...CONFIG_SIMULACROS, activo: false })).toEqual([]);
  });
});

describe('minutos de estudio', () => {
  it('suma huecos cortos y cuenta 1 min por evento suelto', () => {
    const d = (h: number, m: number) => new Date(2026, 11, 1, h, m).toISOString();
    const m = minutosPorDia([ev('respuesta', d(10, 0), {}), ev('respuesta', d(10, 3), {}), ev('respuesta', d(10, 5), {}), ev('respuesta', d(18, 0), {})]);
    expect(m.get('2026-12-01')).toBe(1 + 3 + 2 + 1);
  });
});
