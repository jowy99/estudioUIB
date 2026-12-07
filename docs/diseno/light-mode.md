# Modo claro · especificación del usuario (6-12-2026, issue #39)

Orden: se hace DESPUÉS de cerrar el modo oscuro (#37). Solo el claro; el oscuro no cambia visualmente. Misma arquitectura de tokens (`src/ui/tokens.css`), sin paleta aparte. Sin rediseño, sin tocar distribución, navegación, tipografías, tamaños, funciones ni contenido. Sin despliegue sin permiso.

## Paleta de referencia (ajustes menores solo con razón de contraste; validar sobre el fondo renderizado)
- Fondos: agrupado #F2F2F7 · lectura/tarjetas/paneles/elevadas #FFFFFF · secundaria #E5E5EA · terciaria #D1D1D6 · interior sutil #F2F2F7 · separador decorativo #C6C6C8 · borde funcional #8E8E93 · hover #EBEBF0 · pressed #E0E0E5 · selección #E5E5EA.
- Texto: principal #1C1C1E · secundario #636366 · terciario #767680 · sobre acento #FFFFFF.
- Acento Brot: #6350D6 · sutil #ECE8FE · hover #5845C5 · pressed #4D3BB5 · foco #6350D6.
- Semánticos (texto/fondo): éxito #248A3D/#E8F5E9 · error #D70015/#FDEBEC · aviso #946200/#FFF4D6 · info #0066CC/#E8F2FF.
- Resaltados: amarillo #FFF0A8 · verde #D6F5D8 · rosa #FDE0EE (comprobar contraste del texto).
- Superficies neutras sin dominante azul/morada.

## Reglas
1. **Profundidad**: luminosidad + sombras discretas + agrupación + espaciado + materiales. Gris #F2F2F7 para contenido agrupado; blanco para tarjetas y lectura; contenido continuo sin tarjetas extra. Evitar: todo blanco sin jerarquía, tarjetas grises, bordes en todo, sombras oscuras, tarjetas dentro de tarjetas, aspecto de dashboard genérico.
2. **Sombras** (orientativas): tarjeta `0 1px 2px rgb(0 0 0/3%), 0 4px 16px rgb(0 0 0/4%)`; flotante `0 4px 12px rgb(0 0 0/6%), 0 12px 32px rgb(0 0 0/8%)`. No a todo; listas agrupadas con separadores y superficie compartida; distinguir borde decorativo de funcional.
3. **Lectura**: texto cercano al negro, secundarios no demasiado claros, AAA (7:1) en lectura larga, colores del contenido educativo conservados.
4. **Identidad**: morado solo para acción principal, enlaces, navegación activa, selección, progreso, controles activos y foco. Colores de asignatura adaptados uno a uno (iconos, fondos pastel, textos, progreso, selección, bordes); sin pastel como texto sin contraste. Mismo significado semántico que en oscuro.
5. **Liquid Glass** (solo navegación, controles flotantes y algunos menús): blanco translúcido 75-90 %, desenfoque 16-24 px, saturación moderada, borde interior discreto, sombra suave; sin cristal sobre cristal; tarjetas y lectura opacas; alternativa opaca si no hay soporte o por accesibilidad.
6. **Estados** coherentes en todos los componentes: default, hover (oscurece un poco, sin saltos), pressed (distinto del hover), selected, active, focus-visible, disabled, loading (skeleton neutro, respeta reduced-motion), success, warning, error.
7. **Controles**: primario = acento; secundario = superficie neutra; terciario = transparente; destructivo = error. Formularios (fondos, bordes, etiquetas, placeholder, error, autofill, foco) reconocibles sin bordes oscuros. Switches/checkbox/selectores: solo colores y estados, misma estructura.
8. **Alcance**: TODA la app (Inicio, asignaturas, teoría, apuntes, glosarios, resaltados, flashcards, exámenes, simulacros, minijuegos, estadísticas, gráficos, planificador, buscador, formularios, modales, menús, tooltips, avisos, tablas, diagramas, vacíos, cargas, iconos/SVG, canvas, PWA).
9. **Accesibilidad**: WCAG 2.2 AA (4,5:1 texto, 3:1 grande y funcionales), AAA en lectura; medir sobre el fondo renderizado, no solo en tabla.
10. **Verificación final**: móvil, tablet y escritorio, estados interactivos, pruebas existentes, Safari y PWA, oscuro intacto (`fidelidad.mjs`), documentar reglas definitivas aquí, rondas de revisión hasta cerrar.

## Reglas definitivas (#39, 7-12-2026)
- **Tokens** (`src/ui/tokens.css`, `:root`): los de la paleta, con tres ajustes por contraste medido: `--subtle` #6C6C73, `--line-strong` #7C7C80 (≥3:1 sobre #F2F2F7) y `--ok` #1F7A35 (≥4,5:1 sobre `--ok-soft`). `--aviso` #BC5419 en claro (blanco encima 4,75:1). `theme-color` #F2F2F7.
- **Sombras**: `--shadow` (tarjeta) y `--shadow-float` (flotantes) con los valores orientativos de la regla 2.
- **Estados**: `--hover`, `--pressed`, `--accent-hover`, `--accent-pressed`; reglas `[data-theme="light"]` al final de `base.css`, fuera de cualquier `@scope`.
- **Vidrio**: `--glass` (blanco al 80 %) + `--glass-line` solo en `.tabs`, `.pill` y cabecera; el resto, opaco.
- **Lectura y contenido**: fondos `--ok-soft`/`--err-soft`/`--info-soft` en aciertos y avisos; resaltado `--hl-y` con barra `--warn`; lienzo de diagramas `--surface` en claro (el oscuro conserva el suyo); colores de juego con `light-dark(claro, oscuro)`.
- **Relaciona**: `.rl-op` con padding 10px 16px (8px 16px a <380 px) para que el texto no toque el borde.
- **Oscuro intacto**: `fidelidad.mjs` contra la rama del #37 (`bdd81a2`), 7 rutas: 0 diferencias en oscuro. PENDIENTE: `--c` de Relaciona/Examen y `--oscuro`/`--claro` cambian también en oscuro (revisión 7-12); se arreglan con `light-dark()` y redefiniendo en el bloque oscuro.
- **Relaciona en ambos temas**: el padding de `.rl-op` se aplica en claro y oscuro (el I-01 salía en los dos).
- **Pruebas**: cada regla clara lleva una prueba que falló antes (`src/ui/*-claro.test.ts`, `relaciona-margen.test.ts`).

## Sin ver o sin medir
- Safari real y PWA instalada en iPhone/iPad (barra de estado, `theme-color`, overscroll). WebKit de Playwright no basta.
- Contraste del texto sobre el vidrio traslúcido: calculado, no medido por la sonda.
