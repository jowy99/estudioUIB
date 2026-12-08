import { describe, expect, it } from 'vitest';
import type { Actividad } from '../contenido/esquema.ts';
import { conSemilla, type Visto } from './juego.ts';
import { calificar, duracion, penalizacion, prepararExamen, type PreguntaExamen } from './simulacro.ts';

const t = (id: string) => ({ tipo: 'test', id, apartado: 'a1', conceptos: [], dificultad: 2, origen: 'original', estado: 'aprobado', pregunta: id, correcta: 'sí', distractores: ['no', 'quizá', 'nunca'], explicacion: 'x' }) as unknown as Actividad;
const v = (id: string) => ({ tipo: 'vf', id, apartado: 'a1', conceptos: [], dificultad: 2, origen: 'original', estado: 'aprobado', afirmacion: id, verdadera: true, explicacion: 'x' }) as unknown as Actividad;
const ab = (id: string) => ({ tipo: 'abierta', id, apartado: 'a1', conceptos: [], dificultad: 2, origen: 'original', estado: 'aprobado', pregunta: id, respuestaModelo: 'm', rubrica: ['r1', 'r2'], palabrasClave: [] }) as unknown as Actividad;
const P = (a: Actividad): PreguntaExamen => a.tipo === 'test' ? { actividad: a, opciones: ['sí', 'no', 'quizá', 'nunca'] } : { actividad: a };

describe('simulacro', () => {
  it('penalizacion: test 1/3, vf 1', () => {
    expect(penalizacion(P(t('q')))).toBe(1 / 3);
    expect(penalizacion(P(v('q')))).toBe(1);
  });

  it('todo bien: nota 10, 2 aciertos', () => {
    const r = calificar([P(t('a')), P(v('b'))], ['sí', true]);
    expect(r.nota).toBe(10);
    expect(r.aprobado).toBe(true);
    expect(r.aciertos).toBe(2);
  });

  it('un test fallado resta 1/3: nota 5.56, 1 fallo', () => {
    const r = calificar([P(t('a')), P(t('b')), P(t('c'))], ['sí', 'sí', 'no']);
    expect(r.nota).toBeCloseTo(5.56, 2);
    expect(r.fallos).toBe(1);
  });

  it('en blanco no resta: nota 5, 1 blanca', () => {
    const r = calificar([P(t('a')), P(t('b'))], ['sí', undefined]);
    expect(r.nota).toBe(5);
    expect(r.blancas).toBe(1);
    expect(r.detalle).toEqual(['bien', 'blanca']);
  });

  it('la nota nunca baja de 0', () => {
    const r = calificar([P(v('a')), P(v('b'))], [false, false]);
    expect(r.nota).toBe(0);
    expect(r.aprobado).toBe(false);
  });

  it('abierta con la mitad de la rúbrica: nota 5, 0.5 abiertas', () => {
    const r = calificar([P(ab('a'))], [[0]]);
    expect(r.nota).toBe(5);
    expect(r.abiertas).toBe(0.5);
    expect(r.detalle).toEqual(['abierta']);
  });

  it('índices repetidos no cuentan dos veces: nota 5', () => {
    const r = calificar([P(ab('a'))], [[1, 1]]);
    expect(r.nota).toBe(5);
  });

  it('prepararExamen sin simulacro: 3 preguntas, ninguna abierta', () => {
    const r = prepararExamen([t('1'), t('2'), v('3'), ab('4')], 3, false, conSemilla(2));
    expect(r.length).toBe(3);
    expect(r.every(p => p.actividad.tipo !== 'abierta')).toBe(true);
  });

  it('prepararExamen con simulacro: 10 preguntas, exactamente 2 abiertas', () => {
    const acts = [
      t('0'), t('1'), t('2'), t('3'), t('4'), t('5'), t('6'), t('7'), t('8'), t('9'),
      ab('x'), ab('y')
    ];
    const r = prepararExamen(acts, 10, true, conSemilla(3));
    expect(r.length).toBe(10);
    expect(r.filter(p => p.actividad.tipo === 'abierta').length).toBe(2);
  });

  it('cada test preparado tiene 4 opciones e incluye sí', () => {
    const r = prepararExamen([t('1'), t('2')], 2, false, conSemilla(2));
    expect(r.filter(p => p.actividad.tipo === 'test').every(p => p.opciones!.length === 4)).toBe(true);
    expect(r.filter(p => p.actividad.tipo === 'test').every(p => p.opciones!.includes('sí'))).toBe(true);
  });

  it('duracion: 2 cerradas + 1 abierta = 7', () => {
    expect(duracion([P(t('a')), P(v('b')), P(ab('c'))])).toBe(7);
  });
  it('reglas de la asignatura: sin penalización y aprobado con 6', () => {
    const c = calificar([P(t('a')), P(t('b')), P(t('c'))], ['sí', 'sí', 'no'], { aprobado: 6, penaliza: false });
    expect(c.nota).toBeCloseTo(6.67, 2);
    expect(c.aprobado).toBe(true);
    expect(calificar([P(t('a')), P(t('b'))], ['sí', 'no'], { aprobado: 6, penaliza: false }).aprobado).toBe(false);
  });

  it('prepararExamen: con historial elige primero lo no visto y no repite el orden de las opciones', () => {
    const acts = Array.from({ length: 12 }, (_, i) => t(`q${i}`));
    const h = new Map<string, Visto>(Array.from({ length: 10 }, (_, i) => [`q${i}`, { fecha: `2026-12-0${i % 9 + 1}T00:00:00Z`, fallo: false, orden: [0, 1, 2, 3] }]));
    for (let s = 1; s <= 30; s++) {
      const ps = prepararExamen(acts, 4, false, conSemilla(s), h);
      expect(ps.map(p => p.actividad.id)).toEqual(expect.arrayContaining(['q10', 'q11']));
      for (const p of ps) if (h.has(p.actividad.id)) expect(p.orden).not.toEqual([0, 1, 2, 3]);
    }
  });
});
