import { describe, it, expect } from 'vitest';
import { asignaturaDeUrl, asignaturaActual, ultimaJugada } from './asignatura.ts';
import type { Paquete } from '../contenido/esquema.ts';
import type { Evento } from '../datos/eventos.ts';
import type { Eleccion } from './asignatura.ts';

function paquete(id: string, nombre: string, temas: string[] = [], conceptos: string[] = [], actividades: string[] = [], diagramas: string[] = []): Paquete {
  return ({
    formato: 1,
    generado: { por: 'test', fecha: '2026-01-01', fuentes: [] },
    asignatura: {
      id, nombre, nombreCorto: nombre.slice(0, 10), grado: 'Grau', curso: 1, semestre: 1, creditos: 6, idioma: 'ca' as const, icono: 'i-book',
      color: { claro: '#aabbcc', oscuro: '#334455' },
    },
    temas: temas.map((t, i) => ({
      id: `${id}-t${i + 1}`, numero: i + 1, titulo: `Tema ${i + 1}`,
      subtemas: [{ id: `${id}-t${i + 1}-s1`, numero: '1', titulo: 'Subtema 1', apartados: [{ id: `${id}-t${i + 1}-s1-a1`, numero: '1.1', titulo: 'Apartado 1.1', bloques: [{ tipo: 'texto', md: 'texto' }] }] }],
    })),
    conceptos: conceptos.map(c => ({ id: c, termino: c, definicion: `Def de ${c}`, ejemplos: [] })),
    actividades: actividades.map(a => ({ id: a, tipo: 'test' as const, apartado: `${id}-t1-s1-a1`, pregunta: `Pregunta de ${a}`, correcta: 'C', distractores: ['A', 'B'], explicacion: 'Exp' })),
    diagramas: diagramas.map(d => ({ id: d, titulo: d, archivo: `${d}.svg`, partes: [{ id: `${d}-p1`, nombre: 'Parte 1', info: 'Info', x: 0, y: 0 }] })),
  }) as unknown as Paquete;
}

function evento(tipo: string, apartado?: string, fecha: string = '2026-06-01T10:00:00.000Z'): Evento {
  return { id: `evt-${fecha}`, tipo: tipo as Evento['tipo'], fecha, dispositivo: 'test', datos: apartado ? { apartado } : {} };
}

describe('asignaturaActual', () => {
  it('null sin lecturas ni elección', () => {
    const p1 = paquete('ciencies', 'Ciències', ['t']);
    const p2 = paquete('ef', 'Educació Física', ['t']);
    expect(asignaturaActual([p1, p2], [], null)).toBeNull();
  });

  it('una lectura → la de ese paquete', () => {
    const p1 = paquete('ciencies', 'Ciències', ['t']);
    const p2 = paquete('ef', 'Educació Física', ['t']);
    const e = evento('apartado-leido', 'ciencies-t1-s1-a1');
    expect(asignaturaActual([p1, p2], [e], null)).toBe('ciencies');
  });

  it('dos lecturas → gana la más reciente', () => {
    const p1 = paquete('ciencies', 'Ciències', ['t']);
    const p2 = paquete('ef', 'Educació Física', ['t']);
    const antigua = evento('apartado-leido', 'ciencies-t1-s1-a1', '2026-06-01T10:00:00.000Z');
    const nueva = evento('apartado-leido', 'ef-t1-s1-a1', '2026-07-01T10:00:00.000Z');
    expect(asignaturaActual([p1, p2], [antigua, nueva], null)).toBe('ef');
  });

  it('elección posterior a la lectura → la elegida', () => {
    const p1 = paquete('ciencies', 'Ciències', ['t']);
    const p2 = paquete('ef', 'Educació Física', ['t']);
    const e = evento('apartado-leido', 'ciencies-t1-s1-a1', '2026-06-01T10:00:00.000Z');
    const eleccion: Eleccion = { id: 'ef', fecha: '2026-07-01T10:00:00.000Z' };
    expect(asignaturaActual([p1, p2], [e], eleccion)).toBe('ef');
  });

  it('lectura posterior a la elección → la leída', () => {
    const p1 = paquete('ciencies', 'Ciències', ['t']);
    const p2 = paquete('ef', 'Educació Física', ['t']);
    const e = evento('apartado-leido', 'ciencies-t1-s1-a1', '2026-07-01T10:00:00.000Z');
    const eleccion: Eleccion = { id: 'ef', fecha: '2026-06-01T10:00:00.000Z' };
    expect(asignaturaActual([p1, p2], [e], eleccion)).toBe('ciencies');
  });

  it('elección con id que no existe → null (lectura no existe)', () => {
    const p1 = paquete('ciencies', 'Ciències', ['t']);
    const p2 = paquete('ef', 'Educació Física', ['t']);
    const eleccion: Eleccion = { id: 'noexiste', fecha: '2026-07-01T10:00:00.000Z' };
    expect(asignaturaActual([p1, p2], [], eleccion)).toBeNull();
  });

  it('elección con id que no existe + lectura → lectura', () => {
    const p1 = paquete('ciencies', 'Ciències', ['t']);
    const p2 = paquete('ef', 'Educació Física', ['t']);
    const e = evento('apartado-leido', 'ciencies-t1-s1-a1');
    const eleccion: Eleccion = { id: 'noexiste', fecha: '2026-07-01T10:00:00.000Z' };
    expect(asignaturaActual([p1, p2], [e], eleccion)).toBe('ciencies');
  });

  it('un solo paquete → su id', () => {
    const p1 = paquete('ciencies', 'Ciències', ['t']);
    expect(asignaturaActual([p1], [], null)).toBe('ciencies');
  });
});

describe('asignaturaDeUrl', () => {
  const p1 = paquete('ciencies', 'Ciències', ['ciencies-t1'], ['c-concepto1'], ['c-act1'], ['c-diag1']);
  const p2 = paquete('ef', 'Educació Física', ['ef-t1'], ['ef-concepto1'], ['ef-act1'], ['ef-diag1']);

  it('por asig', () => {
    expect(asignaturaDeUrl([p1, p2], new URLSearchParams('asig=ciencies'))).toBe('ciencies');
    expect(asignaturaDeUrl([p1, p2], new URLSearchParams('asig=ef'))).toBe('ef');
    expect(asignaturaDeUrl([p1, p2], new URLSearchParams('asig=noexiste'))).toBeNull();
  });

  it('por temas', () => {
    expect(asignaturaDeUrl([p1, p2], new URLSearchParams('temas=ciencies-t1'))).toBe('ciencies');
    expect(asignaturaDeUrl([p1, p2], new URLSearchParams('temas=ef-t1'))).toBe('ef');
  });

  it('por concepto', () => {
    expect(asignaturaDeUrl([p1, p2], new URLSearchParams('concepto=c-concepto1'))).toBe('ciencies');
    expect(asignaturaDeUrl([p1, p2], new URLSearchParams('concepto=ef-concepto1'))).toBe('ef');
  });

  it('por ids (actividad)', () => {
    expect(asignaturaDeUrl([p1, p2], new URLSearchParams('ids=c-act1'))).toBe('ciencies');
    expect(asignaturaDeUrl([p1, p2], new URLSearchParams('ids=ef-act1'))).toBe('ef');
    expect(asignaturaDeUrl([p1, p2], new URLSearchParams('ids=noexiste'))).toBeNull();
    expect(asignaturaDeUrl([p1, p2], new URLSearchParams('ids=c-act1,ef-act1'))).toBe('ciencies');
  });

  it('por apartado', () => {
    expect(asignaturaDeUrl([p1, p2], new URLSearchParams('apartado=ciencies-t1-s1-a1'))).toBe('ciencies');
    expect(asignaturaDeUrl([p1, p2], new URLSearchParams('apartado=ef-t1-s1-a1'))).toBe('ef');
  });

  it('sin parámetros → null', () => {
    expect(asignaturaDeUrl([p1, p2], new URLSearchParams(''))).toBeNull();
  });

  it('por conceptos (lista)', () => {
    expect(asignaturaDeUrl([p1, p2], new URLSearchParams('conceptos=c-concepto1,ef-concepto1'))).toBe('ciencies');
    expect(asignaturaDeUrl([p1, p2], new URLSearchParams('conceptos=ef-concepto1,c-concepto1'))).toBe('ciencies');
    expect(asignaturaDeUrl([p1, p2], new URLSearchParams('conceptos=noexiste'))).toBeNull();
  });
});

describe('ultimaJugada', () => {
  const paquete = (id: string) => ({ asignatura: { id }, temas: [{ id: `${id}-t1`, subtemas: [] }], conceptos: [{ id: `${id}-c1` }], actividades: [{ id: `${id}-q1` }] }) as unknown as Paquete;
  const ps = [paquete('ce1'), paquete('ef')];
  const ev = (tipo: string, fecha: string, datos: Record<string, unknown>) => ({ tipo, fecha, datos }) as unknown as Evento;

  it('es la de la respuesta o partida más reciente', () => {
    expect(ultimaJugada(ps, [ev('respuesta', '2026-12-02', { actividad: 'ef-q1' }), ev('respuesta', '2026-12-01', { actividad: 'ce1-q1' })])).toBe('ef');
    expect(ultimaJugada(ps, [ev('respuesta', '2026-12-02', { actividad: 'ef-q1' }), ev('sesion', '2026-12-03', { juego: 'test', temas: ['ce1-t1'] })])).toBe('ce1');
    expect(ultimaJugada(ps, [ev('respuesta', '2026-12-04', { concepto: 'ef-c1' })])).toBe('ef');
  });

  it('es null si no se ha jugado, aunque se haya leído teoría', () => {
    expect(ultimaJugada(ps, [ev('apartado-leido', '2026-12-05', { apartado: 'ef-1' })])).toBeNull();
  });
});
