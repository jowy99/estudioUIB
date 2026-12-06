import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const base = readFileSync('src/ui/base.css', 'utf8');
const juego = readFileSync('src/pantallas/juego.css', 'utf8');
const teoria = readFileSync('src/pantallas/teoria.css', 'utf8');
const buscador = readFileSync('src/ui/buscador.css', 'utf8');

const tras = (css: string, marca: string) => css.slice(css.lastIndexOf(marca));

describe('controles en oscuro (bloque 2)', () => {
  it('el selector segmentado marca la opción activa con superficie elevada y anillo funcional', () => {
    expect(base).toMatch(/\[data-theme="dark"\] \.segmentos button\[aria-pressed="true"\],\s*\[data-theme="dark"\] \.segmentos button\[aria-selected="true"\]\s*\{[^}]*background:\s*var\(--surface-3\)[^}]*var\(--line-strong\)/);
    expect(juego).toMatch(/\[data-theme="dark"\] \.p-juego \.seg button\[aria-pressed="true"\]\s*\{[^}]*background:\s*var\(--surface-3\)[^}]*var\(--line-strong\)/);
    expect(teoria).toMatch(/\[data-theme="dark"\] \.p-teoria \.seg::before\s*\{[^}]*background:\s*var\(--surface-3\)[^}]*var\(--line-strong\)/);
  });
  it('los interruptores apagados tienen borde funcional (≥3:1) y encendidos no', () => {
    expect(base).toMatch(/\[data-theme="dark"\] input\[type="checkbox"\]\[role="switch"\]\s*\{[^}]*border-color:\s*var\(--line-strong\)/);
    expect(base).toMatch(/\[data-theme="dark"\] input\[type="checkbox"\]\[role="switch"\]:checked\s*\{[^}]*border-color:\s*transparent/);
    expect(juego).toMatch(/\[data-theme="dark"\] \.p-juego \.switch input\s*\{[^}]*var\(--line-strong\)/);
    expect(juego).toMatch(/\[data-theme="dark"\] \.p-juego \.switch input:checked\s*\{[^}]*box-shadow:\s*none/);
  });
  it('las reglas oscuras de esos controles van fuera del @scope', () => {
    expect(tras(juego, '@scope (.p-juego)')).toContain('[data-theme="dark"] .p-juego .seg');
    expect(buscador).toMatch(/\[data-theme="dark"\] \.bx-dialogo::backdrop\s*\{\s*background:\s*rgb\(0 0 0 \/ \.6\)/);
  });
});
