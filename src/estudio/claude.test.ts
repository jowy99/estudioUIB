import { describe, expect, it } from 'vitest';
import type { Actividad, Bloque } from '../contenido/esquema.ts';
import { preguntaActividad, preguntaApartado } from './claude.ts';

const t = { tipo: 'test', id: 'q', apartado: 'a1', conceptos: [], dificultad: 2, origen: 'original', estado: 'aprobado', pregunta: 'Què és un **bacteri**?', correcta: 'Un *procariota*', distractores: ['x', 'y'], explicacion: 'e' } as unknown as Actividad;
const v = { tipo: 'vf', id: 'v', apartado: 'a1', conceptos: [], dificultad: 2, origen: 'original', estado: 'aprobado', afirmacion: 'Els fongs fan fotosíntesi', verdadera: false, explicacion: 'e' } as unknown as Actividad;
const bloques = [{ tipo: 'texto', md: 'La [[cel|cèl·lula]] és **la unitat**.' }, { tipo: 'tabla', columnas: ['a'], filas: [] }] as unknown as Bloque[];

describe('claude', () => {
  it('preguntaActividad con respuesta: texto plano, idioma y respuesta propia', () => {
    const r = preguntaActividad(t, 'Ciències', '1.1 Conceptes', 'ca', 'x');
    expect(r).toContain('Pregunta: Què és un bacteri?');
    expect(r).toContain('Respuesta correcta: Un procariota');
    expect(r).toContain('Yo respondí: x');
    expect(r).toContain('en catalán');
    expect(r).not.toContain('**');
  });

  it('preguntaActividad sin respuesta propia no incluye "Yo respondí"', () => {
    const r = preguntaActividad(t, 'A', 'B', 'ca');
    expect(r).not.toContain('Yo respondí');
  });

  it('preguntaActividad vf con verdadera=false da "Falso" en castellano', () => {
    const r = preguntaActividad(v, 'A', 'B', 'es');
    expect(r).toContain('Respuesta correcta: Falso');
    expect(r).toContain('en castellano');
  });

  it('preguntaApartado: quita [[, quita negritas, incluye "Mi duda es:"', () => {
    const r = preguntaApartado('Ciències', '1.1 Conceptes', bloques, 'ca');
    expect(r).toContain('La cèl·lula és la unitat.');
    expect(r).toContain('Mi duda es:');
    expect(r).not.toContain('[[');
  });

  it('preguntaApartado con texto largo truncado a 1500 y "…"', () => {
    const r = preguntaApartado('A', 'B', [{ tipo: 'texto', md: 'a'.repeat(3000) }], 'es');
    expect(r).toContain('…');
    expect(r.length).toBeLessThan(2000);
  });
});
