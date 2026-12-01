import { describe, expect, it } from 'vitest';
import type { Evento } from '../datos/eventos.ts';
import { limpiarSeleccion, nota, notas, subrayados } from './marcas.ts';

const ev = (id: string, tipo: Evento['tipo'], fecha: string, datos: Record<string, unknown>): Evento => ({ id, tipo, fecha, dispositivo: 'd', datos });
const S = (id: string, fecha: string, apartado: string, texto: string) => ev(id, 'subrayado', fecha, { apartado, texto });
const Q = (id: string, fecha: string, quita: string) => ev(id, 'subrayado', fecha, { quita });
const N = (id: string, fecha: string, apartado: string, texto: string) => ev(id, 'nota', fecha, { apartado, texto });

describe('marcas', () => {
  it('subrayados devuelve el elemento con id y texto correctos', () => {
    const r = subrayados([S('s1', '2026-12-01T10:00:00.000Z', 'a1', 'célula')], 'a1');
    expect(r[0]!.id).toBe('s1');
    expect(r[0]!.texto).toBe('célula');
  });

  it('filtra por apartado y sin apartado devuelve todos', () => {
    const evs = [S('s1', '2026-12-01T10:00:00.000Z', 'a1', 'x1x'), S('s2', '2026-12-01T11:00:00.000Z', 'a2', 'x2x')];
    expect(subrayados(evs, 'a2').length).toBe(1);
    expect(subrayados(evs, 'a2')[0]!.id).toBe('s2');
    expect(subrayados(evs).length).toBe(2);
  });

  it('quita elimina el subrayado', () => {
    const evs = [S('s1', '2026-12-01T10:00:00.000Z', 'a1', 'célula'), Q('q1', '2026-12-01T11:00:00.000Z', 's1')];
    expect(subrayados(evs, 'a1').length).toBe(0);
  });

  it('el orden del array no importa', () => {
    const evs = [Q('q1', '2026-12-01T11:00:00.000Z', 's1'), S('s1', '2026-12-01T10:00:00.000Z', 'a1', 'célula')];
    expect(subrayados(evs, 'a1').length).toBe(0);
  });

  it('duplicados de mismo texto en mismo apartado se reducen a uno (el primero)', () => {
    const evs = [S('s1', '2026-12-01T10:00:00.000Z', 'a1', 'célula'), S('s2', '2026-12-01T11:00:00.000Z', 'a1', 'célula')];
    const r = subrayados(evs, 'a1');
    expect(r.length).toBe(1);
    expect(r[0]!.id).toBe('s1');
  });

  it('ignora texto vacío o solo espacios', () => {
    const r = subrayados([S('s1', '2026-12-01T10:00:00.000Z', 'a1', '   ')], 'a1');
    expect(r.length).toBe(0);
  });

  it('nota devuelve la última nota del apartado', () => {
    const evs = [N('n1', '2026-12-01T10:00:00.000Z', 'a1', 'uno'), N('n2', '2026-12-01T11:00:00.000Z', 'a1', 'dos')];
    expect(nota(evs, 'a1')).toBe('dos');
    const evs2 = [N('n2', '2026-12-01T11:00:00.000Z', 'a1', 'dos'), N('n1', '2026-12-01T10:00:00.000Z', 'a1', 'uno')];
    expect(nota(evs2, 'a1')).toBe('dos');
  });

  it('nota con array vacío devuelve ""', () => {
    expect(nota([], 'a1')).toBe('');
  });

  it('notas devuelve Map con apartados que tienen nota no vacía', () => {
    const evs = [N('n1', '2026-12-01T10:00:00.000Z', 'a1', 'uno'), N('n2', '2026-12-01T10:00:00.000Z', 'a2', 'dos'), N('n3', '2026-12-01T11:00:00.000Z', 'a2', '  ')];
    const r = notas(evs);
    expect(r.size).toBe(1);
    expect(r.get('a1')).toBe('uno');
  });

  it('limpiarSeleccion colapsa espacios, elimina bordes y vacía si es demasiado corto o largo', () => {
    expect(limpiarSeleccion('  la   célula\n eucariota ')).toBe('la célula eucariota');
    expect(limpiarSeleccion('ab')).toBe('');
    expect(limpiarSeleccion('x'.repeat(601))).toBe('');
  });
});
