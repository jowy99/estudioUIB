import { describe, expect, it } from 'vitest';
import type { Actividad, Concepto } from '../contenido/esquema.ts';
import { conceptosDe } from './conceptosDe.ts';

const c = (id: string, termino: string) => ({ id, termino, definicion: `def ${termino}` }) as unknown as Concepto;
const todos = [c('metabolisme', 'metabolisme'), c('paret-cellular', 'paret cel·lular'), c('nucli', 'nucli')];
const test = (extra: Record<string, unknown>) => ({ tipo: 'test', id: 'q1', apartado: 'a1', pregunta: 'Pregunta?', correcta: 'x', distractores: [], explicacion: '', conceptos: [], estado: 'aprobado', ...extra }) as unknown as Actividad;

describe('conceptosDe', () => {
  it('incluye los declarados y los términos que salen en las opciones', () => {
    const r = conceptosDe(test({ conceptos: ['nucli'], correcta: 'La paret cel·lular', distractores: ['Res'] }), todos);
    expect(r.map(x => x.id)).toEqual(['nucli', 'paret-cellular']);
  });
  it('no repite ni mira la explicación', () => {
    const r = conceptosDe(test({ conceptos: ['metabolisme'], correcta: 'metabolisme', explicacion: 'nucli' }), todos);
    expect(r.map(x => x.id)).toEqual(['metabolisme']);
  });
  it('acepta el plural y no confunde palabras parciales', () => {
    expect(conceptosDe(test({ correcta: 'nuclis nuclietic' }), todos).map(x => x.id)).toEqual(['nucli']);
  });
});
