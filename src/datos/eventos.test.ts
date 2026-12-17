import { describe, it, expect } from 'vitest';
import {
  crearEvento,
  apartadosLeidos,
  marcadorPorConcepto,
  dominioConcepto,
  dominio,
  fusionar,
  dudosas,
  type TipoEvento,
  type Evento,
} from './eventos.ts';

// ── Ayuda para pruebas ────────────────────────────────────────────

const base = new Date('2026-11-30T10:00:00Z');

function e(
  id: string,
  tipo: TipoEvento,
  datos: Record<string, unknown>,
  offsetMin: number,
): Evento {
  return crearEvento(
    tipo,
    datos,
    'prueba',
    new Date(base.getTime() + offsetMin * 60_000),
    id,
  );
}

// ── crearEvento ───────────────────────────────────────────────────

describe('crearEvento', () => {
  it('devuelve la fecha en ISO, el id y los datos dados', () => {
    const ahora = new Date('2026-11-30T12:00:00Z');
    const id = 'u1';
    const r = crearEvento('apartado-leido', { apartado: 't1' }, 'movil', ahora, id);

    expect(r.fecha).toBe('2026-11-30T12:00:00.000Z');
    expect(r.id).toBe(id);
    expect(r.tipo).toBe('apartado-leido');
    expect(r.dispositivo).toBe('movil');
    expect(r.datos).toEqual({ apartado: 't1' });
  });
});

// ── apartadosLeidos ───────────────────────────────────────────────

describe('apartadosLeidos', () => {
  it('devuelve un Set con los apartados de eventos "apartado-leido"', () => {
    const eventos: Evento[] = [
      e('e1', 'apartado-leido', { apartado: 't8-1-1' }, 0),
      e('e2', 'respuesta', { actividad: 'q1', conceptos: ['a'], acierto: true }, 1),
      e('e3', 'apartado-leido', { apartado: 't8-1-2' }, 2),
    ];

    const resultado = apartadosLeidos(eventos);

    expect(resultado.size).toBe(2);
    expect(resultado.has('t8-1-1')).toBe(true);
    expect(resultado.has('t8-1-2')).toBe(true);
  });
});

// ── marcadorPorConcepto ───────────────────────────────────────────

describe('marcadorPorConcepto', () => {
  it('suma aciertos y fallos por concepto', () => {
    const respuestas: Evento[] = [
      e('e1', 'respuesta', {
        actividad: 'q1',
        conceptos: ['a', 'b'],
        acierto: true,
      }, 0),
      e('e2', 'respuesta', {
        actividad: 'q2',
        conceptos: ['a'],
        acierto: false,
      }, 1),
    ];

    const resultado = marcadorPorConcepto(respuestas);

    const a = resultado.get('a')!;
    expect(a.aciertos).toBe(1);
    expect(a.fallos).toBe(1);
    expect(a.ultima).toBe('2026-11-30T10:01:00.000Z');

    const b = resultado.get('b')!;
    expect(b.aciertos).toBe(1);
    expect(b.fallos).toBe(0);
  });
});

// ── dominioConcepto ───────────────────────────────────────────────

describe('dominioConcepto', () => {
  it('devuelve 0 sin respuestas', () => {
    expect(dominioConcepto([], 'x')).toBe(0);
  });

  it('devuelve 75 con 3 aciertos y 1 fallo', () => {
    const eventos: Evento[] = [
      e('e1', 'respuesta', { actividad: 'q1', conceptos: ['x'], acierto: true }, 0),
      e('e2', 'respuesta', { actividad: 'q2', conceptos: ['x'], acierto: true }, 1),
      e('e3', 'respuesta', { actividad: 'q3', conceptos: ['x'], acierto: true }, 2),
      e('e4', 'respuesta', { actividad: 'q4', conceptos: ['x'], acierto: false }, 3),
    ];

    expect(dominioConcepto(eventos, 'x')).toBe(75);
  });

  it('devuelve 100 con 7 respuestas: las 2 primeras fallos y las 5 últimas aciertos', () => {
    const eventos: Evento[] = [
      e('e1', 'respuesta', { actividad: 'q1', conceptos: ['x'], acierto: false }, 0),
      e('e2', 'respuesta', { actividad: 'q2', conceptos: ['x'], acierto: false }, 1),
      e('e3', 'respuesta', { actividad: 'q3', conceptos: ['x'], acierto: true }, 2),
      e('e4', 'respuesta', { actividad: 'q4', conceptos: ['x'], acierto: true }, 3),
      e('e5', 'respuesta', { actividad: 'q5', conceptos: ['x'], acierto: true }, 4),
      e('e6', 'respuesta', { actividad: 'q6', conceptos: ['x'], acierto: true }, 5),
      e('e7', 'respuesta', { actividad: 'q7', conceptos: ['x'], acierto: true }, 6),
    ];

    expect(dominioConcepto(eventos, 'x')).toBe(100);
  });
});

// ── dominio ───────────────────────────────────────────────────────

describe('dominio', () => {
  it('calcula la media de dominioConcepto: conceptos con 100 y 50 → 75', () => {
    const eventos: Evento[] = [
      e('e1', 'respuesta', { actividad: 'q1', conceptos: ['a'], acierto: true }, 0),
      e('e2', 'respuesta', { actividad: 'q2', conceptos: ['a'], acierto: true }, 1),
      e('e3', 'respuesta', { actividad: 'q3', conceptos: ['a'], acierto: true }, 2),
      e('e4', 'respuesta', { actividad: 'q4', conceptos: ['a'], acierto: true }, 3),
      e('e5', 'respuesta', { actividad: 'q5', conceptos: ['a'], acierto: true }, 4),
      e('e6', 'respuesta', { actividad: 'q6', conceptos: ['b'], acierto: true }, 5),
      e('e7', 'respuesta', { actividad: 'q7', conceptos: ['b'], acierto: false }, 6),
    ];

    const resultado = dominio(eventos, ['a', 'b']);
    expect(resultado).toBe(75); // (100 + 50) / 2 = 75
  });

  it('devuelve 0 con lista vacía', () => {
    expect(dominio([], [])).toBe(0);
  });
});

// ── fusionar ──────────────────────────────────────────────────────

describe('fusionar', () => {
  it('une sin repetir y ordena por fecha', () => {
    const a: Evento[] = [
      e('e1', 'apartado-leido', { apartado: 't1' }, 0),
      e('e2', 'apartado-leido', { apartado: 't2' }, 1),
    ];
    const b: Evento[] = [
      e('e2', 'apartado-leido', { apartado: 't2' }, 1),
      e('e3', 'apartado-leido', { apartado: 't3' }, 2),
    ];

    const resultado = fusionar(a, b);

    expect(resultado.length).toBe(3);
    expect(resultado[0]!.id).toBe('e1');
    expect(resultado[1]!.id).toBe('e2');
    expect(resultado[2]!.id).toBe('e3');
  });

  it('es idempotente: fusionar(r, b) == r', () => {
    const a: Evento[] = [
      e('e1', 'apartado-leido', { apartado: 't1' }, 0),
      e('e2', 'apartado-leido', { apartado: 't2' }, 1),
    ];
    const b: Evento[] = [
      e('e2', 'apartado-leido', { apartado: 't2' }, 1),
      e('e3', 'apartado-leido', { apartado: 't3' }, 2),
    ];

    const r = fusionar(a, b);
    const r2 = fusionar(r, b);

    expect(r2.length).toBe(3);
    expect(r2[0]!.id).toBe('e1');
    expect(r2[1]!.id).toBe('e2');
    expect(r2[2]!.id).toBe('e3');
  });
});

// ── dudosas ───────────────────────────────────────────────────────

describe('dudosas', () => {
  it('devuelve las actividades marcadas como dudosas', () => {
    const eventos: Evento[] = [
      e('e1', 'marca', { actividad: 'q1', dudosa: true }, 0),
      e('e2', 'respuesta', { actividad: 'q2', conceptos: ['a'], acierto: true }, 1),
      e('e3', 'marca', { actividad: 'q3', dudosa: true }, 2),
    ];

    expect(dudosas(eventos)).toEqual(['q1', 'q3']);
  });

  it('manda la última marca aunque los eventos lleguen desordenados', () => {
    const eventos: Evento[] = [
      e('e1', 'marca', { actividad: 'q1', dudosa: true }, 0),
      e('e2', 'marca', { actividad: 'q1', dudosa: false }, 2),
      e('e3', 'marca', { actividad: 'q2', dudosa: true }, 1),
    ];

    expect(dudosas(eventos)).toEqual(['q2']);
  });

  it('ignora eventos de otro tipo', () => {
    const eventos: Evento[] = [
      e('e1', 'respuesta', { actividad: 'q1', conceptos: ['a'], acierto: false }, 0),
      e('e2', 'apartado-leido', { apartado: 't1' }, 1),
    ];

    expect(dudosas(eventos)).toEqual([]);
  });
});
