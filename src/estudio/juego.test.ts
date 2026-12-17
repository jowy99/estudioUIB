import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import type { Paquete } from '../contenido/esquema.ts';
import type { Actividad } from '../contenido/esquema.ts';
import type { Evento } from '../datos/eventos.ts';
import { actividades, azarDe, conceptos, conSemilla, corregir, disponibles, enlaceFallos, nota, partida, equilibrarVF, historial, opcionesTest, porHistorial, sesionFallos } from './juego.ts';
import type { Visto } from './juego.ts';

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

describe('sesionFallos', () => {
  it('con un error de tipo test y otro vf devuelve los dos', () => {
    const acts = [test('q1', 'a1'), vf('v1', 'a1'), test('q2', 'a1')] as Actividad[];
    const r = sesionFallos(acts, ['q1', 'v1'], 10, conSemilla(1));
    expect(r.map(p => p.actividad.id).sort()).toEqual(['q1', 'v1']);
  });
  it('ignora actividades no falladas', () => {
    const acts = [test('q1', 'a1'), test('q2', 'a1'), test('q3', 'a1')] as Actividad[];
    const r = sesionFallos(acts, ['q2'], 10, conSemilla(1));
    expect(r).toHaveLength(1);
    expect(r[0]!.actividad.id).toBe('q2');
  });
  it('respeta n=1', () => {
    const acts = [test('q1', 'a1'), test('q2', 'a1')] as Actividad[];
    const r = sesionFallos(acts, ['q1', 'q2'], 1, conSemilla(1));
    expect(r).toHaveLength(1);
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

describe('selector con historial', () => {
  it('historial: filtra eventos respuesta y queda con el más reciente por fecha', () => {
    const eventos = [
      { id: 'e1', tipo: 'respuesta' as const, fecha: '2026-12-02T10:00:00Z', dispositivo: 'm', datos: { actividad: 'q1', acierto: false, orden: [3, 2, 1, 0] } } as Evento,
      { id: 'e2', tipo: 'respuesta' as const, fecha: '2026-12-01T10:00:00Z', dispositivo: 'm', datos: { actividad: 'q1', acierto: true, orden: [0, 1, 2, 3] } } as Evento,
      { id: 'e3', tipo: 'sesion' as const, fecha: '2026-12-03T10:00:00Z', dispositivo: 'm', datos: {} } as Evento,
    ];
    const h = historial(eventos);
    expect(h.get('q1')).toEqual({ fecha: '2026-12-02T10:00:00Z', fallo: true, orden: [3, 2, 1, 0] });
    expect(h.size).toBe(1);
  });

  it('porHistorial: no vistas y falladas primero, luego vistas por antigüedad', () => {
    const items = [
      { id: 'a', tipo: 'test' as const, apartado: 's1', conceptos: [], dificultad: 2, origen: 'original' as const, estado: 'aprobado' as const, pregunta: 'a?', correcta: 'x', distractores: ['y'], explicacion: 'x' },
      { id: 'b', tipo: 'test' as const, apartado: 's1', conceptos: [], dificultad: 2, origen: 'original' as const, estado: 'aprobado' as const, pregunta: 'b?', correcta: 'x', distractores: ['y'], explicacion: 'x' },
      { id: 'c', tipo: 'test' as const, apartado: 's1', conceptos: [], dificultad: 2, origen: 'original' as const, estado: 'aprobado' as const, pregunta: 'c?', correcta: 'x', distractores: ['y'], explicacion: 'x' },
      { id: 'd', tipo: 'test' as const, apartado: 's1', conceptos: [], dificultad: 2, origen: 'original' as const, estado: 'aprobado' as const, pregunta: 'd?', correcta: 'x', distractores: ['y'], explicacion: 'x' },
    ] as Actividad[];
    const h = new Map([
      ['b', { fecha: '2026-12-05T00:00:00Z', fallo: true }],
      ['c', { fecha: '2026-12-03T00:00:00Z', fallo: false }],
      ['d', { fecha: '2026-12-01T00:00:00Z', fallo: false }],
    ]);
    const r = porHistorial(items, x => x.id, h, conSemilla(1));
    expect(r.slice(0, 2).map(x => x.id).sort()).toEqual(['a', 'b']);
    expect(r.slice(2, 4).map(x => x.id)).toEqual(['d', 'c']);
  });

  it('opcionesTest nunca repite el orden', () => {
    const a = {
      id: 't1', tipo: 'test' as const, apartado: 's1', conceptos: [], dificultad: 2, origen: 'original' as const, estado: 'aprobado' as const,
      pregunta: '¿?', correcta: 'A', distractores: ['B', 'C', 'D'], explicacion: 'x',
    } as Extract<Actividad, { tipo: 'test' }>;
    for (let s = 1; s <= 200; s++) {
      const r = opcionesTest(a, [0, 1, 2, 3], conSemilla(s));
      expect(r.orden).not.toEqual([0, 1, 2, 3]);
      expect(r.opciones).toEqual(r.orden.map(i => ['A', 'B', 'C', 'D'][i]));
    }
  });

  it('equilibrarVF: equilibra verdaderas, falsas y rebuscadas', () => {
    const falsas: Actividad[] = Array.from({ length: 15 }, (_, i) => ({
      id: `f${i}`, tipo: 'vf' as const, apartado: 's1', conceptos: [], dificultad: 2, origen: 'original' as const, estado: 'aprobado' as const,
      afirmacion: `f${i}`, verdadera: false, explicacion: 'x', rebuscada: i < 3 ? true : undefined,
    }));
    const verdaderas: Actividad[] = Array.from({ length: 5 }, (_, i) => ({
      id: `v${i}`, tipo: 'vf' as const, apartado: 's1', conceptos: [], dificultad: 2, origen: 'original' as const, estado: 'aprobado' as const,
      afirmacion: `v${i}`, verdadera: true, explicacion: 'x', rebuscada: i === 0 ? true : undefined,
    }));
    const lista = [...falsas, ...verdaderas];
    const r = equilibrarVF(lista, 10);
    expect(r).toHaveLength(10);
    expect(r.filter(a => a.tipo === 'vf' && a.verdadera).length).toBe(5);
    expect(r.filter(a => a.tipo === 'vf' && a.rebuscada === true).length).toBe(2);
  });

  it('partida no repite preguntas y respeta historial', () => {
    const acts: Actividad[] = Array.from({ length: 12 }, (_, i) => ({
      id: `q${i}`, tipo: 'test' as const, apartado: 's1', conceptos: [], dificultad: 2, origen: 'original' as const, estado: 'aprobado' as const,
      pregunta: `¿${i}?`, correcta: 'x', distractores: ['y'], explicacion: 'x',
    }));
    const r1 = partida(acts, 'test', 10, [], conSemilla(3));
    const ids1 = r1.map(p => p.actividad.id);
    expect(new Set(ids1).size).toBe(10);

    const h = new Map<string, Visto>();
    for (let i = 0; i < 10; i++) {
      h.set(`q${i}`, { fecha: '2026-12-07T00:00:00Z', fallo: false });
    }
    const r2 = partida(acts, 'test', 2, [], conSemilla(3), h);
    expect(r2.map(p => p.actividad.id)).toEqual(['q10', 'q11']);
  });
});

describe('V/F con el banco real', () => {
  const paquete = JSON.parse(readFileSync('contenido/22123-ciencies-experimentals-1/paquete.json', 'utf8')) as Paquete;
  it('cada partida de 10 trae 5 verdaderas y 2 rebuscadas, sin repetir', () => {
    for (let s = 1; s <= 50; s++) {
      const r = partida(paquete.actividades, 'vf', 10, [], conSemilla(s));
      const vf = r.map(p => p.actividad).filter((a): a is Extract<Actividad, { tipo: 'vf' }> => a.tipo === 'vf');
      expect(vf).toHaveLength(10);
      expect(new Set(vf.map(a => a.id)).size).toBe(10);
      expect(vf.filter(a => a.verdadera).length).toBe(5);
      expect(vf.filter(a => a.rebuscada === true).length).toBe(2);
    }
  });
});

describe('Relaciona con el banco real', () => {
  const paquete = JSON.parse(readFileSync('contenido/22123-ciencies-experimentals-1/paquete.json', 'utf8')) as Paquete;
  const conDefinicion = paquete.conceptos.filter(c => c.estado !== 'borrador' && c.definicion).map(c => c.id).sort();
  it('con tema elegido salen todos sus términos con definición', () => {
    expect(conceptos([paquete], { temas: paquete.temas.map(t => t.id) }).filter(c => c.definicion).map(c => c.id).sort()).toEqual(conDefinicion);
  });
  it('sin tema salen los de todos los temas', () => {
    expect(conceptos([paquete]).filter(c => c.definicion).map(c => c.id).sort()).toEqual(conDefinicion);
  });
});

describe('enlaceFallos', () => {
  it('con un fallo test y otro vf de los temas pedidos devuelve n=2 y el href exacto', () => {
    const p = {
      asignatura: { id: 'ce1' },
      temas: [{ id: 't1', subtemas: [{ id: 't1-1', apartados: [{ id: 'a1' }] }] }],
      conceptos: [],
      actividades: [test('q1', 'a1'), test('q2', 'a1'), vf('v1', 'a1')] as Actividad[],
    } as unknown as Paquete;
    const r = enlaceFallos([p], ['q1', 'v1'], ['t1']);
    expect(r).toEqual({
      href: '/jugar?tipo=test&solo=errores&temas=t1&n=2',
      n: 2,
    });
  });
  it('sin fallos en esos temas devuelve null', () => {
    const p = {
      asignatura: { id: 'ce1' },
      temas: [{ id: 't1', subtemas: [{ id: 't1-1', apartados: [{ id: 'a1' }] }] }],
      conceptos: [],
      actividades: [test('q1', 'a1'), test('q2', 'a1')] as Actividad[],
    } as unknown as Paquete;
    expect(enlaceFallos([p], ['v1'], ['t1'])).toBeNull();
  });
  it('con temas vacío devuelve null', () => {
    const p = {
      asignatura: { id: 'ce1' },
      temas: [{ id: 't1', subtemas: [{ id: 't1-1', apartados: [{ id: 'a1' }] }] }],
      conceptos: [],
      actividades: [test('q1', 'a1')] as Actividad[],
    } as unknown as Paquete;
    expect(enlaceFallos([p], ['q1'], [])).toBeNull();
  });
});
