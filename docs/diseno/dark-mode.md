# Modo oscuro · reglas definitivas (#37)

Solo se refina el oscuro: sin cambiar distribución, navegación, tipografías, funciones ni el claro. Tema = `light|dark` (`public/tema.js`); no hay tema Sistema.

## Tokens (`src/ui/tokens.css`, única fuente)
- Fondo `--bg` #000000 (grafito neutro, sin dominante azul). Superficies `--surface` #1C1C1E · `--surface-2` #2C2C2E · `--surface-3` #3A3A3C · flotante `--surface-float` #262628.
- Texto `--fg` #F2F2F7 · secundario #AEAEB2 · `--subtle` #98989F. Acento #B4A8FB; sobre acento `--on-accent`.
- Bordes: `--line` decorativo; `--line-strong` funcional (≥3:1) para identificar controles.
- Semánticos: `--ok` #30D158 · `--err` #FF6165 · `--aviso` #FFD600 (no se toca: `.badge` lleva texto blanco) · `--info` #0091FF.
- Colores de asignatura: cada una trae `--c` (claro) y `--cd` (oscuro). En oscuro, fondos con el color de asignatura usan `--cd` + texto `#111` (`.mono`, `.check`, `.toc .st.ok`, `.jg-mono`, `.jg-ir i`, `.jg-tx.on::after`, `.jg-empezar`, `.jg-rapida`).

## Reglas
1. Profundidad por luminosidad: más elevado = más claro (`--surface` < `--surface-2` < `--surface-3`; flotantes `--surface-float` + anillo `--line-strong`: barra de selección, aviso/toast, chip del Mudo, aviso de corrección `.fb-in`).
2. Foco: anillo global `:focus-visible` 2 px `--accent`, offset 2 px, en ambos temas. Prohibido `outline:none` sin sustituto.
3. Selección/activo: superficie o `--accent-soft`, nunca solo color; selector segmentado activo en `--surface-3` + anillo `--line-strong`; interruptor apagado con borde `--line-strong`.
4. Nada de blanco fijo (`#fff`) como fondo en oscuro ni `color-mix(... white)`; texto sobre fondos de color con contraste ≥4,5:1 (letras `.k` de opción con `--on-accent`).
5. Lectura: subrayado oscuro a .26 (≥7:1 calculado); el lienzo de diagramas (#dcd8cd) es claro a propósito.
6. Las reglas `[data-theme="dark"]` van FUERA de cualquier `@scope` (lo vigila `src/ui/css-oscuro.test.ts`).
7. Cada regla oscura nueva lleva una prueba que falle antes (`src/ui/*-oscuro.test.ts`).

## Decisiones abiertas / sin medir
- `.aviso.ok` sigue claro en oscuro (a decidir por el usuario). `.bx-ic` del buscador usa color inline. `.jg-banner` (blanco sobre morado) sin marcar por la sonda.
- Sin ver: Safari real y PWA instalada (barra de estado, `theme-color`, overscroll); WebKit de Playwright no enfoca enlaces con Tab. Contrastes de subrayado y vidrio traslúcido calculados, no medidos en pantalla.
