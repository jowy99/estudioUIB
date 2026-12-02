// Guardia: una llave sin cerrar en un CSS anida y anula todas las reglas que le siguen (pasó en apuntes.css).
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const archivos = (dir: string): string[] => readdirSync(dir).flatMap(n => {
  const ruta = join(dir, n);
  return statSync(ruta).isDirectory() ? archivos(ruta) : ruta.endsWith('.css') ? [ruta] : [];
});

describe('CSS', () => {
  it.each(archivos('src'))('%s tiene las llaves equilibradas', ruta => {
    const texto = readFileSync(ruta, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, '""');
    expect(texto.split('{').length).toBe(texto.split('}').length);
  });
});
