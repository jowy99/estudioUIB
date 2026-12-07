import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

/** Modo claro (#39, docs/diseno/light-mode.md): paleta neutra de Apple HIG, sombras discretas y semánticos AA. */
const css = readFileSync(process.env.TOKENS_CSS ?? 'src/ui/tokens.css', 'utf-8');

/** Texto dentro del primer `:root{…}`. */
function claro(): string {
  const i = css.indexOf(':root{');
  if (i === -1) return '';
  return css.slice(i + 6, css.indexOf('}', i));
}

function valor(nombre: string): string | undefined {
  const m = claro().match(new RegExp(`--${nombre}:\\s*(#[0-9a-f]{3,6})\\b`, 'i'));
  if (!m) return undefined;
  const h = m[1]!.toLowerCase();
  return h.length === 4 ? `#${h[1]}${h[1]}${h[2]}${h[2]}${h[3]}${h[3]}` : h;
}

function srgb(c: number): number {
  const a = c / 255;
  return a <= 0.03928 ? a / 12.92 : Math.pow((a + 0.055) / 1.055, 2.4);
}
function luminancia(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * srgb((n >> 16) & 255) + 0.7152 * srgb((n >> 8) & 255) + 0.0722 * srgb(n & 255);
}
function contraste(a: string, b: string): number {
  const [x, y] = [luminancia(a), luminancia(b)].sort((p, q) => p - q);
  return (y! + 0.05) / (x! + 0.05);
}

describe('tokens-claro', () => {
  it('paleta de la especificación', () => {
    const esperado: Record<string, string> = {
      bg: '#f2f2f7', surface: '#ffffff', 'surface-2': '#e5e5ea', 'surface-3': '#d1d1d6', 'surface-float': '#ffffff',
      fg: '#1c1c1e', muted: '#636366', line: '#c6c6c8',
      accent: '#6350d6', 'accent-soft': '#ece8fe', 'on-accent': '#ffffff',
      err: '#d70015', info: '#0066cc', warn: '#946200', 'warn-soft': '#fff4d6',
      oscuro: '#1c1c1e', claro: '#f2f2f7',
    };
    for (const [k, v] of Object.entries(esperado)) expect(valor(k), k).toBe(v);
  });

  it('neutros sin tinte azul ni morado', () => {
    for (const nom of ['bg', 'surface', 'surface-2', 'surface-3', 'surface-float', 'line', 'line-strong', 'fg', 'muted', 'subtle']) {
      const n = parseInt(valor(nom)!.slice(1), 16);
      const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
      expect(Math.max(...c) - Math.min(...c), nom).toBeLessThanOrEqual(8);
    }
  });

  it('contraste AA sobre el fondo y las superficies', () => {
    const req: [string, string, number][] = [
      ['fg', 'bg', 7], ['fg', 'surface', 7],
      ['muted', 'bg', 4.5], ['muted', 'surface-2', 4.5],
      ['subtle', 'surface', 4.5], ['subtle', 'bg', 4.5],
      ['line-strong', 'surface', 3], ['line-strong', 'bg', 3], ['line-strong', 'surface-2', 3],
      ['ok', 'surface', 4.5], ['ok', 'bg', 4.5],
      ['err', 'surface', 4.5], ['err', 'bg', 4.5],
      ['warn', 'surface', 4.5], ['warn', 'warn-soft', 4.5],
      ['info', 'surface', 4.5],
      ['accent', 'accent-soft', 4.5], ['on-accent', 'accent', 4.5],
    ];
    for (const [a, b, min] of req) expect(contraste(valor(a)!, valor(b)!), `${a}/${b}`).toBeGreaterThanOrEqual(min);
  });

  it('sombras discretas: tarjeta y flotante', () => {
    expect(claro()).toContain('--shadow:0 1px 2px rgb(0 0 0/.03),0 4px 16px rgb(0 0 0/.04)');
    expect(claro()).toContain('--shadow-float:0 4px 12px rgb(0 0 0/.06),0 12px 32px rgb(0 0 0/.08)');
  });

  it('theme-color claro igual al fondo', () => {
    for (const f of ['index.html', 'public/tema.js', 'src/ui/Navegacion.tsx']) {
      const s = readFileSync(f, 'utf-8');
      expect(s, f).toContain('#f2f2f7');
      expect(s, f).not.toContain('#f2f2f6');
    }
  });
});
