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
    ['/estudiar', { nombre: 'estudiar' as const }],
    ['/juegos', { nombre: 'juegos' as const }],
    ['/juegos/', { nombre: 'juegos' as const }],
    ['/juegos/test', { nombre: 'juego' as const, tipo: 'test' }],
    ['/juegos/contrarreloj', { nombre: 'juego' as const, tipo: 'contrarreloj' }],
    ['/jugar', { nombre: 'jugar' as const }],
    ['/juegos/Test', { nombre: 'no-encontrada' as const }],
    ['/examenes', { nombre: 'examenes' as const }],
    ['/errores', { nombre: 'errores' as const }],
    ['/apuntes', { nombre: 'apuntes' as const }],
    ['/buscar', { nombre: 'buscar' as const }],
    ['/repaso/10', { nombre: 'repaso' as const, minutos: 10 }],
    ['/repaso/7', { nombre: 'no-encontrada' as const }],
    ['/repaso/abc', { nombre: 'no-encontrada' as const }],
    ['/repaso/5', { nombre: 'repaso' as const, minutos: 5 }],
    ['/repaso/15', { nombre: 'repaso' as const, minutos: 15 }],
  ])('analizar("%s") → %j', (entrada: string, esperado: Ruta) => {
    expect(analizar(entrada)).toEqual(esperado);
  });

  it('analizar("/") devuelve inicio', () => {
    expect(analizar('/')).toEqual({ nombre: 'inicio' });
  });
});
