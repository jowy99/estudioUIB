import { describe, it, expect } from 'vitest';
import type { Ruta } from './router.ts';
import { analizar } from './router.ts';

describe('analizar', () => {
  it.each([
    ['/asignatura/ce1', { nombre: 'asignatura' as const, id: 'ce1' }],
    ['/asignatura/ce1/', { nombre: 'asignatura' as const, id: 'ce1' }],
    ['/teoria/t8-1-3', { nombre: 'teoria' as const, apartado: 't8-1-3' }],
    ['/asignatura/CE1', { nombre: 'no-encontrada' as const }],
    ['/asignatura/', { nombre: 'no-encontrada' as const }],
    ['//', { nombre: 'no-encontrada' as const }],
    ['/teoria/a/b', { nombre: 'no-encontrada' as const }],
    ['/x', { nombre: 'no-encontrada' as const }],
  ])('analizar("%s") → %j', (entrada: string, esperado: Ruta) => {
    expect(analizar(entrada)).toEqual(esperado);
  });

  it('analizar("/") devuelve inicio', () => {
    expect(analizar('/')).toEqual({ nombre: 'inicio' });
  });
});
