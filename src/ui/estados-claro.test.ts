import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

/** Modo claro, bloque 2 (#39, docs/diseno/light-mode.md): navegación, vidrio y estados. Solo claro; el oscuro no cambia. */
const tokens = readFileSync(process.env.TOKENS_CSS ?? 'src/ui/tokens.css', 'utf-8');
const base = readFileSync(process.env.BASE_CSS ?? 'src/ui/base.css', 'utf-8').replace(/\s+/g, ' ');

function bloque(css: string, inicio: string): string {
  const i = css.indexOf(inicio);
  if (i === -1) return '';
  return css.slice(i + inicio.length, css.indexOf('}', i));
}
const claro = bloque(tokens, ':root{');
const oscuro = bloque(tokens, '[data-theme="dark"]{');

describe('modo claro · estados y vidrio', () => {
  it('tokens de estado de la especificación', () => {
    for (const t of ['--hover:#ebebf0', '--pressed:#e0e0e5', '--accent-hover:#5845c5', '--accent-pressed:#4d3bb5'])
      expect(claro).toContain(t);
  });

  it('aviso más oscuro en claro (texto blanco ≥4,5:1) y el oscuro conserva el anterior', () => {
    expect(claro).toContain('--aviso:#bc5419');
    expect(oscuro).toContain('--aviso:#c2571b');
  });

  it('vidrio solo en navegación, sin cristal sobre cristal y con alternativa opaca', () => {
    expect(base).toContain('[data-theme="light"] .tabs{background:var(--glass)');
    expect(base).toContain('[data-theme="light"] .pill{background:rgb(255 255 255/.85);-webkit-backdrop-filter:none;backdrop-filter:none');
    expect(base).toMatch(/@media \(prefers-reduced-transparency:reduce\)\{ ?\[data-theme="light"\] \.top\{background:var\(--bg\)/);
    expect(base).toContain('@supports not ((backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px)))');
  });

  it('hover y pulsado distintos en botones, chips y navegación', () => {
    expect(base).toContain('[data-theme="light"] .btn.primary:hover{background:var(--accent-hover)}');
    expect(base).toContain('[data-theme="light"] .btn.primary:active{background:var(--accent-pressed);transform:none}');
    expect(base).toContain('[data-theme="light"] .chip:hover{background:var(--pressed);color:var(--fg)}');
    expect(base).toContain('[data-theme="light"] .pill a:not([aria-current="page"]):hover{background:var(--hover)}');
  });

  it('interruptor apagado con borde funcional (≥3:1)', () => {
    expect(base).toContain('[data-theme="light"] input[type="checkbox"][role="switch"]{border-color:var(--line-strong)}');
  });
});
