import { describe, expect, it } from 'vitest';
import type { Concepto } from '../contenido/esquema.ts';
import { destinoPorQue, pasajePlano } from './porque.ts';

const c = (id: string, termino: string, apartado?: string) => ({ id, termino, definicion: `def ${termino}`, apartado }) as unknown as Concepto;

describe('destinoPorQue', () => {
  it('concepto con apartado propio', () => {
    const r = destinoPorQue({ id: 'q1', apartado: 'a1', conceptos: ['pc'] }, [c('pc', 'paret cel·lular', 'a7')]);
    expect(r).toBe('/teoria/a7?resaltar=paret%20cel%C2%B7lular&c=pc&a=q1');
  });

  it('concepto sin apartado propio', () => {
    const r = destinoPorQue({ id: 'q2', apartado: 'a3', conceptos: ['nucli'] }, [c('nucli', 'nucli')]);
    expect(r).toBe('/teoria/a3?resaltar=nucli&c=nucli&a=q2');
  });

  it('sin concepto en la lista', () => {
    const r = destinoPorQue({ id: 'q3', apartado: 'a4', conceptos: [] }, [c('x', 'x')]);
    expect(r).toBe('/teoria/a4?a=q3');
  });

  it('primer concepto desconocido', () => {
    const r = destinoPorQue({ id: 'q4', apartado: 'a5', conceptos: ['no-existe', 'nucli'] }, [c('nucli', 'nucli')]);
    expect(r).toBe('/teoria/a5?resaltar=nucli&c=nucli&a=q4');
  });

  it('con volver', () => {
    const r = destinoPorQue({ id: 'q5', apartado: 'a6', conceptos: [] }, [], '/jugar?tipo=test&reanudar=1');
    expect(r).toBe('/teoria/a6?a=q5&volver=%2Fjugar%3Ftipo%3Dtest%26reanudar%3D1');
  });
});

describe('pasajePlano', () => {
  it('quita negritas', () => {
    expect(pasajePlano('**Ciliats.** Tenen **cilis**, prolongacions')).toBe('Ciliats. Tenen cilis, prolongacions');
  });

  it('quita enlaces con alias', () => {
    expect(pasajePlano('Els [[fotosíntesi|la fotosíntesis]] i [[nucli]]')).toBe('Els la fotosíntesis i nucli');
  });

  it('sin marcas deja el texto igual', () => {
    expect(pasajePlano('Sense marcas.')).toBe('Sense marcas.');
  });
});
