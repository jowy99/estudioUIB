import { describe, expect, test } from 'vitest';
import { dudosas, malas, type Evento } from './eventos.ts';
import { erroresPendientes } from '../estudio/resumen.ts';
import { actividades, sinMalas } from '../estudio/juego.ts';
import type { Paquete } from '../contenido/esquema.ts';

const e = (id: string, tipo: Evento['tipo'], datos: Record<string, unknown>, min: number): Evento =>
  ({ id, tipo, datos, dispositivo: 'd', fecha: new Date(Date.UTC(2026, 0, 1, 0, min)).toISOString() });
const marcar = e('m', 'marca', { actividad: 'q1', mala: 'errata' }, 2);

describe('preguntas marcadas como mal', () => {
  test('manda la última marca; mala: null la recupera', () => {
    expect([...malas([marcar])]).toEqual(['q1']);
    expect([...malas([marcar, e('n', 'marca', { actividad: 'q1', mala: null }, 3)])]).toEqual([]);
  });

  test('marcar como mal no toca «Dudosa» de otras y la saca de dudosas y de errores', () => {
    const eventos = [
      e('a', 'marca', { actividad: 'q1', dudosa: true }, 0), e('b', 'marca', { actividad: 'q2', dudosa: true }, 0),
      e('c', 'respuesta', { actividad: 'q1', acierto: false }, 1), marcar,
    ];
    expect(dudosas(eventos)).toEqual(['q2']);
    expect(erroresPendientes(eventos)).toEqual([]);
  });

  test('deja de salir en los juegos', () => {
    const paquete = { asignatura: { id: 'x' }, temas: [{ id: 't', subtemas: [{ id: 's', apartados: [{ id: 'ap' }] }] }],
      actividades: ['q1', 'q2'].map(id => ({ id, apartado: 'ap', estado: 'aprobado', tipo: 'vf' })) } as unknown as Paquete;
    expect(actividades(sinMalas([paquete], [marcar])).map(a => a.id)).toEqual(['q2']);
    const igual = [paquete];
    expect(sinMalas(igual, [])).toBe(igual);
  });
});
