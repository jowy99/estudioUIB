import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const css = readFileSync(process.env.TOKENS_CSS ?? 'src/ui/tokens.css', 'utf-8');

/** Texto dentro de `[data-theme="dark"]{…}` (llaves equilibradas). */
function oscuro(): string {
  const i = css.indexOf('[data-theme="dark"]{');
  if (i === -1) return '';
  let prof = 0;
  for (let j = i; j < css.length; j++) {
    if (css[j] === '{') prof++;
    if (css[j] === '}') { prof--; if (prof === 0) return css.slice(i + 21, j); }
  }
  return '';
}

/** Hex en minúsculas de `--nombre:#xxxxxx` dentro del bloque oscuro, o `undefined`. */
function valor(nombre: string): string | undefined {
  const bloq = oscuro();
  const re = new RegExp(`--${nombre}:#([0-9a-f]{6})`, 'i');
  const m = bloq.match(re);
  return m ? `#${m[1]!.toLowerCase()}` : undefined;
}

/* ── Helpers WCAG ─────────────────────────────────────────── */

function srgb(c: number): number {
  const a = c / 255;
  return a <= 0.03928 ? a / 12.92 : Math.pow((a + 0.055) / 1.055, 2.4);
}

function luminancia(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return 0.2126 * srgb(r) + 0.7152 * srgb(g) + 0.0722 * srgb(b);
}

function contraste(a: string, b: string): number {
  const la = luminancia(a);
  const lb = luminancia(b);
  const l1 = Math.max(la, lb);
  const l2 = Math.min(la, lb);
  return (l1 + 0.05) / (l2 + 0.05);
}

/* ── Pruebas ──────────────────────────────────────────────── */

describe('tokens-oscuro', () => {

  it('neutros sin tinte azul', () => {
    for (const nom of ['bg','surface','surface-2','surface-3','surface-float','line','line-strong','fg','muted','subtle']) {
      const v = valor(nom);
      expect(v).toBeDefined();
      const n = parseInt(v!.slice(1), 16);
      const r = (n >> 16) & 255;
      const g = (n >> 8) & 255;
      const b = n & 255;
      expect(Math.max(r, g, b) - Math.min(r, g, b)).toBeLessThanOrEqual(8);
    }
  });

  it('fondo negro', () => {
    expect(valor('bg')).toBe('#000000');
  });

  it('elevación luminancia creciente', () => {
    const vals = ['bg','surface','surface-2','surface-3'].map(n => luminancia(valor(n)!));
    for (let i = 1; i < vals.length; i++) {
      expect(vals[i]!).toBeGreaterThan(vals[i - 1]!);
    }
  });

  it('contraste mínimo', () => {
    const req: [string, string, number][] = [
      ['fg', 'bg', 15],
      ['fg', 'surface', 12],
      ['muted', 'surface-2', 4.5],
      ['subtle', 'surface', 4.5],
      ['err', 'surface-2', 4.5],
      ['info', 'surface', 4.5],
      ['ok', 'surface-2', 4.5],
      ['warn', 'surface', 4.5],
      ['accent', 'accent-soft', 4.5],
      ['on-accent', 'accent', 7],
      ['line-strong', 'surface', 3],
      ['line-strong', 'surface-2', 3],
      ['line-strong', 'bg', 3],
    ];
    for (const [a, b, min] of req) {
      const c = contraste(valor(a)!, valor(b)!);
      expect(c).toBeGreaterThanOrEqual(min);
    }
  });

  it('claro con la paleta de #39', () => {
    expect(css).toContain('--bg:#f2f2f7');
    expect(css).toContain('--surface:#ffffff');
  });

});
