import { describe, it, expect } from 'vitest';
import {
  inicioSemana,
  mismoDia,
  diasEstudiados,
  erroresPendientes,
  ultimoApartado,
  misiones,
  type Misiones,
} from './resumen.ts';
import { crearEvento } from '../datos/eventos.ts';

// ── Ayuda para pruebas ────────────────────────────────────────────

const base = new Date(2026, 10, 30, 10, 0);

// ── inicioSemana ──────────────────────────────────────────────────

describe('inicioSemana', () => {
  it('jueves 3-12-2026 18:00 → lunes 30-11-2026 00:00', () => {
    const jueves = new Date(2026, 11, 3, 18, 0);
    const resultado = inicioSemana(jueves);
    expect(resultado.getFullYear()).toBe(2026);
    expect(resultado.getMonth()).toBe(10);
    expect(resultado.getDate()).toBe(30);
    expect(resultado.getHours()).toBe(0);
    expect(resultado.getMinutes()).toBe(0);
    expect(resultado.getSeconds()).toBe(0);
    expect(resultado.getMilliseconds()).toBe(0);
  });

  it('domingo 6-12-2026 → lunes 30-11-2026 00:00', () => {
    const domingo = new Date(2026, 11, 6, 12, 0);
    const resultado = inicioSemana(domingo);
    expect(resultado.getFullYear()).toBe(2026);
    expect(resultado.getMonth()).toBe(10);
    expect(resultado.getDate()).toBe(30);
  });
});

// ── mismoDia ─────────────────────────────────────────────────────

describe('mismoDia', () => {
  it('mismo día local devuelve true', () => {
    expect(mismoDia(new Date(2026, 10, 30, 8, 0), new Date(2026, 10, 30, 20, 0))).toBe(true);
  });

  it('días diferentes devuelve false', () => {
    expect(mismoDia(new Date(2026, 10, 30, 23, 0), new Date(2026, 11, 1, 1, 0))).toBe(false);
  });
});

// ── diasEstudiados ────────────────────────────────────────────────

describe('diasEstudiados', () => {
  it('lunes y miércoles con estudio, martes con nota, domingo anterior fuera de semana', () => {
    const eventos = [
      crearEvento('respuesta', { actividad: 'q1', conceptos: ['a'], acierto: true }, 'disp', new Date(2026, 10, 30, 10, 0), 'e1'),
      crearEvento('nota', { texto: 'x' }, 'disp', new Date(2026, 11, 1, 10, 0), 'e2'),
      crearEvento('respuesta', { actividad: 'q2', conceptos: ['b'], acierto: true }, 'disp', new Date(2026, 11, 2, 10, 0), 'e3'),
      crearEvento('respuesta', { actividad: 'q3', conceptos: ['c'], acierto: true }, 'disp', new Date(2026, 10, 29, 10, 0), 'e4'),
    ];

    const ahora = new Date(2026, 11, 3, 10, 0);
    expect(diasEstudiados(eventos, ahora)).toEqual([true, false, true, false, false, false, false]);
  });
});

// ── erroresPendientes ─────────────────────────────────────────────

describe('erroresPendientes', () => {
  it('a falla y acierta (no sale), b acierta y falla (sale), c falla dos veces (sale); orden: c, b', () => {
    const eventos = [
      // actividad a: falla luego acierta → no sale
      crearEvento('respuesta', { actividad: 'a', conceptos: ['x'], acierto: false }, 'disp', new Date(2026, 10, 30, 8, 0), 'e1'),
      crearEvento('respuesta', { actividad: 'a', conceptos: ['x'], acierto: true }, 'disp', new Date(2026, 10, 30, 12, 0), 'e2'),
      // actividad b: acierta luego falla → sale
      crearEvento('respuesta', { actividad: 'b', conceptos: ['y'], acierto: true }, 'disp', new Date(2026, 10, 30, 9, 0), 'e3'),
      crearEvento('respuesta', { actividad: 'b', conceptos: ['y'], acierto: false }, 'disp', new Date(2026, 10, 30, 12, 0), 'e4'),
      // actividad c: falla dos veces → sale, más reciente
      crearEvento('respuesta', { actividad: 'c', conceptos: ['z'], acierto: false }, 'disp', new Date(2026, 10, 30, 10, 0), 'e5'),
      crearEvento('respuesta', { actividad: 'c', conceptos: ['z'], acierto: false }, 'disp', new Date(2026, 10, 30, 14, 0), 'e6'),
    ];

    expect(erroresPendientes(eventos)).toEqual(['c', 'b']);
  });
});

// ── ultimoApartado ────────────────────────────────────────────────

describe('ultimoApartado', () => {
  it('sin eventos devuelve null', () => {
    expect(ultimoApartado([])).toBeNull();
  });

  it('devuelve el apartado del evento más reciente aunque esté primero en la lista', () => {
    const eventos: import('../datos/eventos.ts').Evento[] = [
      crearEvento('apartado-leido', { apartado: 't2' }, 'disp', new Date(2026, 10, 30, 14, 0), 'e2'),
      crearEvento('apartado-leido', { apartado: 't1' }, 'disp', new Date(2026, 10, 30, 10, 0), 'e1'),
    ];

    expect(ultimoApartado(eventos)).toBe('t2');
  });
});

// ── misiones ──────────────────────────────────────────────────────

describe('misiones', () => {
  it('3 respuestas hoy, 1 lectura hoy, 2 respuestas ayer, 2 asignaturas esta semana', () => {
    const eventos = [
      // Hoy (lunes 30-11): 3 respuestas
      crearEvento('respuesta', { asignatura: 'ce1', actividad: 'q1', conceptos: ['a'], acierto: true }, 'disp', base, 'e1'),
      crearEvento('respuesta', { asignatura: 'ef', actividad: 'q2', conceptos: ['b'], acierto: false }, 'disp', new Date(2026, 10, 30, 12, 0), 'e2'),
      crearEvento('respuesta', { asignatura: 'ce1', actividad: 'q3', conceptos: ['c'], acierto: true }, 'disp', new Date(2026, 10, 30, 14, 0), 'e3'),
      // Hoy: 1 lectura
      crearEvento('apartado-leido', { asignatura: 'ce1', apartado: 't1' }, 'disp', new Date(2026, 10, 30, 16, 0), 'e4'),
      // Ayer (domingo 29-11): 2 respuestas
      crearEvento('respuesta', { asignatura: 'mu', actividad: 'q4', conceptos: ['d'], acierto: true }, 'disp', new Date(2026, 10, 29, 10, 0), 'e5'),
      crearEvento('respuesta', { asignatura: 'mu', actividad: 'q5', conceptos: ['e'], acierto: false }, 'disp', new Date(2026, 10, 29, 14, 0), 'e6'),
      // Resto de la semana para cubrir días
      crearEvento('respuesta', { asignatura: 'ce1', actividad: 'q6', conceptos: ['f'], acierto: true }, 'disp', new Date(2026, 11, 2, 10, 0), 'e7'),
      crearEvento('apartado-leido', { asignatura: 'ef', apartado: 't2' }, 'disp', new Date(2026, 11, 4, 10, 0), 'e8'),
    ];

    const ahora = new Date(2026, 10, 30, 18, 0); // lunes 30-11, el mismo «hoy» de los eventos
    const resultado = misiones(eventos, ahora);

    expect(resultado).toEqual({ respondidasHoy: 3, leidoHoy: true, asignaturasSemana: 2 } as Misiones);
  });
});
