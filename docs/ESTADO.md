# Estado · estudio-uib
Actualizado: 2026-12-07 noche. El histórico detallado de relevos está en git (`git log -p docs/ESTADO.md`, antes de este commit).

## Dónde estamos
- Publicado y desplegado en producción (https://brot.joelarnaud.com): modo oscuro (#37), modo claro (#39), Mudo (#26), Encuentra la parte (#27), PDF en servidor (#29), foco bajo la barra en móvil (#45). `main` = 5e14402, «Desplegar» en verde.
- Sin issues abiertos. `retries: 1` en CI ya existía (#31). Dependabot (npm + Actions, semanal, hacia `desarrollo`) en el PR #49 (CI en verde, sin fusionar).

## Ramas y publicación
- `desarrollo` recibe los PR (squash). `desarrollo` → `main` con MERGE COMMIT (el squash separa historiales y da conflicto). `main` despliega.
- Predeterminada en GitHub: `main`. `master` y las 12 ramas ya fusionadas, borradas (7-12). Quedan en local `feature/modo-claro` y `fix/api-dev-sin-tope-cuentas` (worktrees con cambios sin commitear del usuario, sin tocar) y `preview-cambios` (sin commits propios).
- Sin push, PR ni fusión sin permiso del usuario.

## Pendiente del usuario
- Probar «Guardar en PDF» en su iPhone real (cualquier `/api/*` sin clave da 401: eso no demuestra la ruta del PDF).
- Ver en pantalla oscuro y claro completos; Safari/PWA en iPhone/iPad (barra de estado, `theme-color`, safe areas).
- Pasar apuntes coloquiales de otros temas (campo `sencillo`; `scripts/aplicar-coloquial.ts <md> <ids> --escribir`).
- API del servidor con usuario sin privilegios (si no admite sandbox de Chromium, el PDF da 503).

## Decisiones abiertas
- Privacidad de los exámenes hechos (sin aclarar).
- «¿Por qué?» en coloquial cuando el término solo está en el técnico.
- Hook `PreToolUse` global «delega a claude-local» (aprobado el 6-12; toca `~/.claude/settings.json`, pide petición expresa en la sesión).
- `.datos-dev` con cuentas basura de pasadas antiguas (sin borrar).

## Cómo se comprueba (ruido conocido)
- `pantallas.mjs` con `PW=node_modules/.pnpm/playwright@1.65.0/node_modules` y rutas como array; servidores vite 5199 y `pnpm api` 8787.
- Ruido aceptado: R-01 en `/jugar` y `/examen` (preguntas al azar), pie solo de escritorio (`pantallas.excepciones.json`), `networkidle` agota 30 s en Chromium. No usar `--zona body` (~300 falsos por elementos fijos y carruseles).
- Reglas de diseño: `docs/diseno/dark-mode.md` y `docs/diseno/light-mode.md`.
- e2e completo en CI tarda ~20 min (19m26s y 19m34s el 7-12).

## Siguiente paso
Rediseño UX/UI del Mudo (prompt del usuario del 7-12, en la sesión). Decisiones tomadas el 7-12:
- Todos los números visibles desde el inicio; el activo en morado (`--accent`), mismo sitio, distinto aspecto.
- Opciones acertadas se quedan en su sitio, deshabilitadas con ✓ (la cuadrícula no se mueve).
- Sin leyenda durante la partida (solo en resultados, lista numerada con estado).
- Idiomas: se deja como está (sin sistema i18n).
- Color del juego: morado de Brot (fuera el #0b7a75); éxito/advertencia con tokens.
- (x, y) = anclaje exacto + campo opcional por parte con posición preferente de la chapa; revisar los 6 dibujos.
- Antes de implementar: 3 variantes lado a lado (claude-local) con el actual; el usuario elige.
- Pruebas con 2-3 SVG solo de prueba (vertical, denso, nombres largos).
Hecho el 7-12/8-12 (sin commit; rama local `feature/50-mudo-rediseno`):
- Issue #50 creado el 8-12 (repo público, con permiso).
- 13 de 54 anclajes no caen en su estructura; corregidos al punto propio más cercano en `propuestas/mudo/datos.js` (ignorado vía `.git/info/exclude`).
- `propuestas/mudo/colocar.js`: variantes A (al lado), B (a los lados), C (arriba y abajo); 0 choques en los 6 dibujos a 288/358/640 px.
- `propuestas/mudo/index.html`: comparación actual + A/B/C (dibujo, partida/resultados, claro/oscuro).
- MUDO-P1 hecho por local el 8-12 (4 intentos; JS revisado por Claude). HTML y CSS = lo dictado. Sonda `propuestas/mudo/sonda.mjs <urls.txt> <ancho>` (dibujo, chapas dentro, choques, scroll): 0 de 36 mal a 320 y 1280.
- MUDO-P2 (local, 1 intento, 8-12): `.mv-op` padding `--s2 --s4`; `.hecha` con `color-mix(--ok 14%, --surface)`; `.mal` con `--warn-soft`/`--warn`. `pantallas.mjs` 36 URLs `--zona ".p-mudo"`: salida 0 (159 s). Señales sin bloquear: palabras partidas por `hyphens:auto` (peptidoglicà, corol, calze), i04 en huecos.
- 8-12: el usuario eligió **A (al lado)** y aprobó implementarla en esta rama (3 encargos). Guionado: `hyphens:manual` (antes partía «corol·la»).
- I1 hecho por Claude (script determinista): 13 anclajes corregidos en `diagramas-celulas.json` (8), `diagramas-t4.json` (5) y `paquete.json` (13); solo cambian x/y; `pnpm validar` OK.
- I2 (local, intento 1, agotó 80 turnos): `src/estudio/chapas-mudo.ts` + `.test.ts` y campo `chapa` opcional en `esquema.ts:115` hechos; FALLA: typecheck (`chapas-mudo.ts:100-101`, `noUncheckedIndexedAccess`) y 1 de 5 pruebas; falta el comentario de `esquema.ts:112`.
- I2 HECHO 8-12 (local intento 2 + 1 import quitado por Claude): vitest 5/5 (la de «preferente» fallaba antes), typecheck 0, `pnpm validar` OK.
- I3 HECHO 8-12 (local intento 3): `Estado` «No encontramos ese dibujo», `tams` como estado, ancho medido una vez, `(fallos ?? 0)`. typecheck 0 (antes TS2578), vitest 354/354. Quedan 10 `d!` innecesarios (sin efecto).
- I4 HECHO 8-12: local agotó 4 intentos (turnos/tiempo); la última línea (`mudo.spec.ts:52`, `toHaveText` con array) con encargo mínimo `.equipo/mudo-i4b.md`. Causas: bucle de `acertarTodas` sin la última opción; 24 px depende del ancho del lienzo (≥600), no del viewport; `expect.poll` tras `setViewportSize`. typecheck 0, sin `.mu-`, e2e mudo×5 a 390+1280: 64/64.
- Verificado 8-12 por Claude: `pantallas.spec.ts` 390/1280 96/96; fidelidad por estilos (script propio, app a media partida vs `variante.html?v=a&d=cel-animal`, Chromium+WebKit, 320/1280/1512, claro/oscuro): idéntico salvo letra de chapas 13 px vs 12 (decidido). `fidelidad.mjs` directo no sirve: la variante está a media partida (estructura distinta). `pantallas.mjs` 8 rutas mudo (+375,768,1920): salida 0, 80 s; señales: `.mv-op` solapado/tapado por `nav.tabs` fija (×29/×4), chapas sobre svg (a01Revisar ×3).
- 8-12: repaso del diff OK; typecheck 0, vitest 354/354, `pnpm validar` 0. Commits aa12c4e (contenido), 926e607 (chapas+esquema), 140752c (Mudo.tsx+css, con el borrado de `mudo-oscuro.test.ts`), cc9bd25 (e2e). PR a `desarrollo` abierto el 8-12 (ver `gh pr list`).
- 8-12 tarde: CI del PR #51 en verde (comprobar 21 s, e2e 15m3s). Lección e2e anotada en `encargo-local.md`. `.datos-dev`: 50 cuentas vacías borradas (queda `brot-3jhw5j5wcg`, la única con datos; copia en el scratchpad de la sesión) y `pnpm api` relanzado.
Siguiente:
1. HECHO 8-12: local quitó los 5 `d!` (1 intento, diff +5/-5 exacto, typecheck 0); commit en la rama, falta push al PR #51 (con permiso).
2. Con permiso: fusionar #51 a `desarrollo` (squash) y luego `desarrollo` → `main` (merge commit).
