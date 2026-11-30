import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach } from 'vitest';
import { BaseDatos, idDispositivo, registrar, todosLosEventos, ajuste, guardarAjuste } from './db.ts';

let b: BaseDatos;
let n = 0;
beforeEach(async () => { b = new BaseDatos(`prueba-${++n}`); await b.open(); });

describe('idDispositivo', () => {
  it('crea un id y la segunda llamada devuelve el mismo', async () => {
    const primerId = await idDispositivo(b);
    const segundoId = await idDispositivo(b);
    expect(primerId).toBeDefined();
    expect(typeof primerId).toBe('string');
    expect(primerId).toBe(segundoId);
  });
});

describe('registrar', () => {
  it('guarda el evento con tipo, datos y dispositivo', async () => {
    const dispositivo = await idDispositivo(b);
    await registrar('apartado-leido', { apartado: 't8-1-3' }, b);
    const eventos = await todosLosEventos(b);
    expect(eventos).toHaveLength(1);
    expect(eventos[0]!.tipo).toBe('apartado-leido');
    expect(eventos[0]!.datos.apartado).toBe('t8-1-3');
    expect(eventos[0]!.dispositivo).toBe(dispositivo);
  });
});

describe('registrar no duplica', () => {
  it('guardar dos veces el mismo evento no lo duplica', async () => {
    const e = {
      id: 'evento-unico',
      tipo: 'apartado-leido' as const,
      fecha: '2026-11-30T10:00:00.000Z',
      dispositivo: 'test',
      datos: { apartado: 't8-1-3' },
    };
    await b.eventos.put(e);
    await b.eventos.put(e);
    const eventos = await todosLosEventos(b);
    expect(eventos).toHaveLength(1);
  });
});

describe('todosLosEventos ordena por fecha', () => {
  it('devuelve los eventos en orden cronológico', async () => {
    await b.eventos.put({
      id: 'e1',
      tipo: 'apartado-leido',
      fecha: '2026-11-30T12:00:00.000Z',
      dispositivo: 'test',
      datos: {},
    });
    await b.eventos.put({
      id: 'e2',
      tipo: 'apartado-leido',
      fecha: '2026-11-30T10:00:00.000Z',
      dispositivo: 'test',
      datos: {},
    });
    await b.eventos.put({
      id: 'e3',
      tipo: 'apartado-leido',
      fecha: '2026-11-30T11:00:00.000Z',
      dispositivo: 'test',
      datos: {},
    });
    const eventos = await todosLosEventos(b);
    expect(eventos).toHaveLength(3);
    expect(eventos[0]!.fecha).toBe('2026-11-30T10:00:00.000Z');
    expect(eventos[1]!.fecha).toBe('2026-11-30T11:00:00.000Z');
    expect(eventos[2]!.fecha).toBe('2026-11-30T12:00:00.000Z');
  });
});

describe('ajuste', () => {
  it('devuelve el valor por defecto si no existe y no lo guarda', async () => {
    const valor = await ajuste('x', 0, b);
    expect(valor).toBe(0);
    const guardado = await b.ajustes.get('x');
    expect(guardado).toBeUndefined();
  });

  it('devuelve el valor guardado tras guardarAjuste', async () => {
    await guardarAjuste('x', 5, b);
    const valor = await ajuste('x', 0, b);
    expect(valor).toBe(5);
  });
});
