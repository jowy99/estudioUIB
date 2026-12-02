import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

/** Todos los .css bajo una carpeta. */
function css(dir: string): string[] {
  return readdirSync(dir).flatMap(n => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? css(p) : p.endsWith('.css') ? [p] : [];
  });
}

/** Líneas (1-based) con una regla [data-theme="dark"] escrita dentro de un bloque @scope. */
function oscuroDentroDeScope(texto: string): number[] {
  const malas: number[] = [];
  let profundidad = 0;
  let inicio: number | null = null;
  texto.split('\n').forEach((linea, i) => {
    if (linea.startsWith('@scope')) inicio = profundidad;
    if (inicio !== null && profundidad > inicio && /^\s*\[data-theme=/.test(linea)) malas.push(i + 1);
    profundidad += (linea.match(/\{/g) ?? []).length - (linea.match(/\}/g) ?? []).length;
    if (inicio !== null && profundidad <= inicio && !linea.startsWith('@scope')) inicio = null;
  });
  return malas;
}

describe('CSS: tema oscuro y @scope', () => {
  it('ninguna regla [data-theme="dark"] queda dentro de un @scope', () => {
    const fallos = css('src').flatMap(f => oscuroDentroDeScope(readFileSync(f, 'utf8')).map(n => `${f}:${n}`));
    expect(fallos).toEqual([]);
  });
});
