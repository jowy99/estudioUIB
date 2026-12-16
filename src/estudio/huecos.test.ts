import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import type { Paquete } from '../contenido/esquema.ts';
import { huecos } from './huecos.ts';

const paquete = {
  temas: [{ id: 't4', subtemas: [{ id: 's', apartados: [{ id: 'a1', bloques: [
    { tipo: 'texto', md: 'Els **[[fong|fongs]]** són organismes eucariotes heteròtrofs. El cos està format per [[hifa|hifes]] i el conjunt és el [[miceli|miceli]]. Curt [[x|x]].' },
    { tipo: 'tabla', titulo: 't', columnas: [], filas: [] },
  ] }] }] }],
} as unknown as Paquete;

describe('huecos', () => {
  const h = huecos([paquete]);
  it('saca una frase por enlace con el término oculto', () => {
    const fongs = h.find(x => x.concepto === 'fong')!;
    expect(fongs.antes).toBe('Els ');
    expect(fongs.despues).toBe(' són organismes eucariotes heteròtrofs.');
    expect(fongs.correcta).toBe('fongs');
  });
  it('usa como opciones otros términos del mismo subtema, sin repetir la correcta', () => {
    const hifa = h.find(x => x.concepto === 'hifa')!;
    expect(hifa.opciones[0]).toBe('hifes');
    expect(hifa.opciones.slice(1)).not.toContain('hifes');
    expect(hifa.opciones).toContain('fongs');
  });
  it('descarta frases demasiado cortas', () => { expect(h.some(x => x.concepto === 'x')).toBe(false); });
  it('filtra por tema', () => { expect(huecos([paquete], ['otro'])).toEqual([]); });
});

describe('Educació Física enlaza su vocabulario como Ciències', () => {
  const ef = JSON.parse(readFileSync('contenido/22121-educacio-fisica/paquete.json', 'utf8')) as Paquete;
  it('hay frases para «Completa los huecos» en los temas 2 a 6', () => {
    for (let n = 2; n <= 6; n++) expect(huecos([ef], [ef.temas[n - 1]!.id]).length, ef.temas[n - 1]!.id).toBeGreaterThanOrEqual(3);
  });
  it('ningún enlace rompe una dirección ni queda anidado', () => {
    const s = JSON.stringify(ef.temas);
    expect(s).not.toMatch(/https?:\/\/[^\s"]*\[\[/);
    expect(s).not.toMatch(/\[\[[^\]]*\[\[/);
  });
});
