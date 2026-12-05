import { describe, expect, it } from 'vitest';
import type { Paquete } from '../contenido/esquema.ts';
import { actividades, azarDe, conSemilla, corregir, disponibles, nota, partida } from './juego.ts';

const test = (id: string, apartado: string, estado = 'aprobado') => ({ tipo: 'test', id, apartado, conceptos: ['c1'], dificultad: 2, origen: 'original', estado, pregunta: `¿${id}?`, correcta: 'sí', distractores: ['no', 'quizá'], explicacion: 'x' });
const vf = (id: string, apartado: string) => ({ tipo: 'vf', id, apartado, conceptos: [], dificultad: 2, origen: 'original', estado: 'aprobado', afirmacion: id, verdadera: true, explicacion: 'x' });
const paquete = {
  asignatura: { id: 'ce1' },
  temas: [
    { id: 't1', subtemas: [{ id: 't1-1', apartados: [{ id: 'a1' }, { id: 'a2' }] }] },
    { id: 't2', subtemas: [{ id: 't2-1', apartados: [{ id: 'b1' }] }] },
  ],
  conceptos: [{ id: 'c1', termino: 'Uno', definicion: 'd', estado: 'aprobado' }],
  actividades: [test('q1', 'a1'), test('q2', 'a2'), test('q3', 'a1'), test('q4', 'b1'), test('q5', 'a1', 'borrador'), vf('v1', 'b1'), vf('v2', 'b1')],
} as unknown as Paquete;

describe('juego', () => {
  it('filtra por tema y deja fuera los borradores', () => {
    expect(actividades([paquete], { temas: ['t1'] }).map(a => a.id)).toEqual(['q1', 'q2', 'q3']);
  });
  it('solo ofrece los juegos con contenido suficiente', () => {
    const d = disponibles([paquete], { temas: ['t1'] });
    expect(d.test).toBe(3);
    expect(d.vf).toBe(0);          // 0 en el tema 1
    expect(d.ordenar).toBe(0);
    expect(disponibles([paquete], { temas: ['t2'] }).test).toBe(0);   // solo 1, no llega a 3
  });
  it('prepara la partida con los fallados primero y opciones barajadas', () => {
    const p = partida(actividades([paquete]), 'test', 3, ['q4'], conSemilla(1));
    expect(p).toHaveLength(3);
    expect(p[0]!.actividad.id).toBe('q4');
    expect([...p[0]!.opciones!].sort()).toEqual(['no', 'quizá', 'sí']);
  });
  it('corrige test, verdadero o falso y ordenar', () => {
    const [q1, , , , , v1] = paquete.actividades;
    expect(corregir(q1!, 'sí')).toBe(true);
    expect(corregir(q1!, 'no')).toBe(false);
    expect(corregir(v1!, true)).toBe(true);
    expect(corregir({ tipo: 'ordenar', pasos: ['a', 'b', 'c'] } as never, ['a', 'b', 'c'])).toBe(true);
    expect(corregir({ tipo: 'ordenar', pasos: ['a', 'b', 'c'] } as never, ['b', 'a', 'c'])).toBe(false);
  });
  it('pone nota sobre 10 con penalización y sin bajar de 0', () => {
    expect(nota(8, 2, 10)).toBe(7.5);
    expect(nota(10, 0, 10)).toBe(10);
    expect(nota(0, 10, 10)).toBe(0);
  });
});

describe('azarDe', () => {
  it('con la misma semilla da la misma secuencia', () => {
    const a = azarDe(new URLSearchParams('semilla=7'));
    const b = azarDe(new URLSearchParams('semilla=7'));
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });
  it('con semillas distintas da secuencias distintas', () => {
    const a = azarDe(new URLSearchParams('semilla=7'));
    const b = azarDe(new URLSearchParams('semilla=8'));
    expect([a(), a(), a()]).not.toEqual([b(), b(), b()]);
  });
  it('sin semilla o con una no numérica usa Math.random', () => {
    expect(azarDe(new URLSearchParams(''))).toBe(Math.random);
    expect(azarDe(new URLSearchParams('semilla='))).toBe(Math.random);
    expect(azarDe(new URLSearchParams('semilla=abc'))).toBe(Math.random);
  });
});
