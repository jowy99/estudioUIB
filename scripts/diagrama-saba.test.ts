import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

type Parte = { id: string; nombre: string; info: string };
const leer = (f: string) => JSON.parse(readFileSync(`contenido/22123-ciencies-experimentals-1/${f}`, 'utf8'));
const saba = (lista: { id: string; partes: Parte[] }[]) => lista.find((d) => d.id === 'saba')!.partes;

describe('diagrama de la saba', () => {
  for (const [archivo, partes] of [
    ['diagramas-t4.json', saba(leer('diagramas-t4.json'))],
    ['paquete.json', saba(leer('paquete.json').diagramas)],
  ] as const) {
    it(`${archivo}: el xilema porta la saba bruta y el floema la elaborada`, () => {
      const de = (id: string) => partes.find((p) => p.id === id)!;
      expect(de('xilema').nombre).toBe('Xilema');
      expect(de('xilema').info).toContain('saba bruta');
      expect(de('floema').nombre).toBe('Floema');
      expect(de('floema').info).toContain('saba elaborada');
    });
  }
});
