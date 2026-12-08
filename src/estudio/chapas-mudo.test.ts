import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { colocarAlLado, type Ancla } from './chapas-mudo.ts';

const __dirname = dirname(fileURLToPath(import.meta.url));
const CONTENIDO = join(__dirname, '..', '..', 'contenido', '22123-ciencies-experimentals-1');

/** Extrae todas las partes con archivo de los diagramas del paquete. */
function leerDibujos(): { archivo: string; partes: Ancla[]; vbW: number; vbH: number }[] {
  const pkg = JSON.parse(readFileSync(join(CONTENIDO, 'paquete.json'), 'utf-8')) as {
    diagramas: { archivo: string; partes: { id: string; nombre: string; x: number; y: number }[] }[];
  };
  const svgFiles = ['cel-animal.svg', 'cel-vegetal.svg', 'cel-procariota.svg', 'flor.svg', 'saba.svg', 'bolet.svg'];
  const resultados: { archivo: string; partes: Ancla[]; vbW: number; vbH: number }[] = [];

  for (const d of pkg.diagramas) {
    if (!svgFiles.includes(d.archivo)) continue;
    const svg = readFileSync(join(CONTENIDO, 'diagramas', d.archivo), 'utf-8');
    const m = svg.match(/viewBox="0\s+0\s+(\d+)\s+(\d+)"/);
    if (!m) continue;
    const vbW = Number(m[1]);
    const vbH = Number(m[2]);
    const partes: Ancla[] = d.partes.map((p) => ({ x: p.x, y: p.y, t: 0 }));
    resultados.push({ archivo: d.archivo, partes, vbW, vbH });
  }
  return resultados;
}

const dibujos = leerDibujos();

describe('chapas-mudo · colocación con datos reales', () => {
  it('ninguna chapa se solapa y todas quedan dentro del lienzo', () => {
    for (const d of dibujos) {
      for (const W of [288, 358, 640]) {
        const c = 24;
        const { H, partes } = colocarAlLado(d.partes, d.vbW, d.vbH, W, c);
        // Distancia entre centros ≥ c
        for (let i = 0; i < partes.length; i++)
          for (let j = i + 1; j < partes.length; j++)
            expect(dist(partes[i]!.chapa, partes[j]!.chapa)).toBeGreaterThanOrEqual(c);
        // Dentro del recuadro [c/2, W-c/2] × [c/2, H-c/2]
        for (const p of partes) {
          const ch = p.chapa;
          expect(ch.x).toBeGreaterThanOrEqual(c / 2);
          expect(ch.x).toBeLessThanOrEqual(W - c / 2);
          expect(ch.y).toBeGreaterThanOrEqual(c / 2);
          expect(ch.y).toBeLessThanOrEqual(H - c / 2);
        }
      }
    }
  });

  it('es determinista', () => {
    const d = dibujos[0]!;
    const r1 = colocarAlLado(d.partes, d.vbW, d.vbH, 400, 24);
    const r2 = colocarAlLado(d.partes, d.vbW, d.vbH, 400, 24);
    expect(r1).toEqual(r2);
  });
});

describe('chapas-mudo · encima de la estructura', () => {
  it('ancla grande sin vecinos → chapa encima (linea null)', () => {
    const anclas: Ancla[] = [{ x: 50, y: 50, t: 100 }];
    const { partes } = colocarAlLado(anclas, 100, 100, 300, 24);
    expect(partes[0]!.linea).toBeNull();
    expect(partes[0]!.chapa.x).toBe(150);
    expect(partes[0]!.chapa.y).toBe(150);
  });
});

describe('chapas-mudo · preferente libre', () => {
  it('pref a 30 unidades del ancla se usa como chapa', () => {
    const anclas: Ancla[] = [
      { x: 50, y: 50, t: 10 },
      { x: 200, y: 200, t: 10, pref: { x: 70, y: 70 } },
    ];
    const { partes } = colocarAlLado(anclas, 420, 300, 640, 24);
    // La segunda ancla (ordenada primero por t pequeño + vecinos) usa pref
    const segunda = partes.find((p) => Math.abs(p.ancla.x - 200 * (640 / 420)) < 1);
    const prefEsc = { x: 70 * (640 / 420), y: 70 * (640 / 420) };
    expect(segunda).toBeDefined();
    if (segunda) {
      expect(segunda.chapa.x).toBeCloseTo(prefEsc.x, 0);
      expect(segunda.chapa.y).toBeCloseTo(prefEsc.y, 0);
      expect(segunda.linea).not.toBeNull();
    }
  });
});

describe('chapas-mudo · preferente ocupado', () => {
  it('pref igual a chapa de otra parte → se ignora pref', () => {
    const anclas: Ancla[] = [
      { x: 50, y: 50, t: 10 },
      { x: 200, y: 200, t: 10, pref: { x: 50, y: 50 } },
    ];
    const { partes } = colocarAlLado(anclas, 420, 300, 640, 24);
    const segunda = partes.find((p) => Math.abs(p.ancla.x - 200 * (640 / 420)) < 1);
    const prefEsc = { x: 50 * (640 / 420), y: 50 * (640 / 420) };
    expect(segunda).toBeDefined();
    if (segunda) {
      // La chapa de la segunda NO puede estar en el pref (ocupado por la primera)
      expect(
        Math.abs(segunda.chapa.x - prefEsc.x) > 0.5 || Math.abs(segunda.chapa.y - prefEsc.y) > 0.5,
      ).toBe(true);
    }
  });
});

// Utilidad para tests: distancia euclidiana
const dist = (a: { x: number; y: number }, b: { x: number; y: number }): number =>
  Math.hypot(a.x - b.x, a.y - b.y);
