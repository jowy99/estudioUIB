import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

/** Modo claro, bloque 3 (#39, docs/diseno/light-mode.md): lectura, resaltados, fondos semánticos y colores de juego. Solo claro; el oscuro no cambia. */
const leer = (p: string) => readFileSync(p, 'utf-8').replace(/\s+/g, ' ');
const tokens = leer('src/ui/tokens.css');
const claro = tokens.slice(tokens.indexOf(':root{'), tokens.indexOf('}', tokens.indexOf(':root{')));
const teoria = leer('src/pantallas/teoria.css');
const apuntes = leer('src/pantallas/apuntes.css');
const diagrama = leer('src/ui/diagrama.css');
const juego = leer('src/pantallas/juego.css');

describe('modo claro · lectura y contenido', () => {
  it('fondos suaves semánticos de la especificación', () => {
    for (const t of ['--ok-soft:#e8f5e9', '--err-soft:#fdebec', '--info-soft:#e8f2ff']) expect(claro).toContain(t);
  });

  it('acierto en claro sobre --ok-soft (texto --ok ≥4,5:1), fuera del @scope', () => {
    expect(juego).toContain('[data-theme="light"] .opt.right{background:var(--ok-soft)}');
    expect(teoria).toContain('[data-theme="light"] .p-teoria .opt.right{background:var(--ok-soft)}');
    expect(diagrama).toContain('[data-theme="light"] .diagrama .dg-reto.acierto, [data-theme="light"] .diagrama .dg-lista button.hecho{background:var(--ok-soft)}');
  });

  it('resaltado en amarillo de la paleta con barra --warn', () => {
    expect(teoria).toContain('[data-theme="light"] .frag-resaltado{background:var(--hl-y);box-shadow:-6px 0 0 var(--warn);animation-name:resalta-claro}');
    expect(teoria).toContain('@keyframes resalta-claro');
    expect(apuntes).toContain('[data-theme="light"] .p-apuntes .rs-ap mark{background:var(--hl-y)}');
  });

  it('lienzo del diagrama neutro (sin crema) y el oscuro conserva el suyo', () => {
    expect(diagrama).not.toContain('#f7f5ef');
    expect(diagrama).toContain('[data-theme="dark"] .diagrama .dg-lienzo { background: #dcd8cd; }');
  });

  it('colores de juego en claro ≥4,5:1 también sobre su pastel; el oscuro (--cd) no cambia', () => {
    const juegos = readFileSync('src/pantallas/Juegos.tsx', 'utf-8');
    for (const viejo of ["c: '#c2571b'", "c: '#a87a00'", "c: '#2e7d32'", "'--c': '#c2571b'"]) expect(juegos).not.toContain(viejo);
    for (const nuevo of ["c: 'light-dark(#b04e19, #c2571b)'", "c: 'light-dark(#8c6600, #a87a00)'", "c: 'light-dark(#29742e, #2e7d32)'", "'--c': 'light-dark(#b04e19, #c2571b)'"]) expect(juegos).toContain(nuevo);
    expect(readFileSync('src/pantallas/Relaciona.tsx', 'utf-8')).toContain("'--c': 'light-dark(#29742e, #2e7d32)', '--cd': '#86cc90'");
    expect(readFileSync('src/pantallas/Examen.tsx', 'utf-8')).toContain("'--c': 'light-dark(#6352c9, #6d5dd3)', '--cd': '#c4bbff'");
  });
});
