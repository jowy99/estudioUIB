import { afterEach, describe, expect, it, vi } from 'vitest';

import { definicionDe, guardarRegistro, leerRegistro } from './registro.ts';

describe('registro', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function stubLocalStorage(map: Map<string, string>) {
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => map.get(key) ?? null,
      setItem: (key: string, value: string) => { map.set(key, value); },
    });
  }

  it("leerRegistro() sin nada guardado → 'coloquial'", () => {
    const map = new Map<string, string>();
    stubLocalStorage(map);
    expect(leerRegistro()).toBe('coloquial');
  });

  it("tras guardarRegistro('tecnico') → leerRegistro() da 'tecnico'", () => {
    const map = new Map<string, string>();
    stubLocalStorage(map);
    guardarRegistro('tecnico');
    expect(leerRegistro()).toBe('tecnico');
  });

  it("tras guardarRegistro('coloquial') → leerRegistro() da 'coloquial'", () => {
    const map = new Map<string, string>();
    stubLocalStorage(map);
    guardarRegistro('coloquial');
    expect(leerRegistro()).toBe('coloquial');
  });

  it('sin localStorage definido → leerRegistro() devuelve coloquial', () => {
    // Sin stub: localStorage no existe
    expect(leerRegistro()).toBe('coloquial');
  });

  it('sin localStorage definido → guardarRegistro no lanza', () => {
    expect(() => guardarRegistro('tecnico')).not.toThrow();
  });

  it("definicionDe({definicion:'T', sencilla:'S'}, 'coloquial') → 'S'", () => {
    expect(definicionDe({ definicion: 'T', sencilla: 'S' }, 'coloquial')).toBe('S');
  });

  it("definicionDe({definicion:'T', sencilla:'S'}, 'tecnico') → 'T'", () => {
    expect(definicionDe({ definicion: 'T', sencilla: 'S' }, 'tecnico')).toBe('T');
  });

  it("definicionDe({definicion:'T'}, 'coloquial') sin sencilla → 'T'", () => {
    expect(definicionDe({ definicion: 'T' }, 'coloquial')).toBe('T');
  });

  it("definicionDe({definicion:'T', sencilla:''}, 'coloquial') → 'T' (sencilla vacía)", () => {
    expect(definicionDe({ definicion: 'T', sencilla: '' }, 'coloquial')).toBe('T');
  });
});
