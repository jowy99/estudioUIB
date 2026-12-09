# Estado · estudio-uib
Actualizado: 2026-12-08 noche. El histórico detallado de relevos está en git (`git log -p docs/ESTADO.md`).

## Dónde estamos
- En producción (https://brot.joelarnaud.com) desde el 8-12: rediseño del Mudo (#51, variante A «al lado», cierra #50) y Dependabot (#49). `main` = 61cccd6 (PR #52, merge commit), «Desplegar» en verde; los archivos `Mudo-*.js/css` servidos ya llevan `mv-opciones`.
- Sin issues abiertos.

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

## Cómo se comprueba (ruido conocido)
- `pantallas.mjs` con `PW=node_modules/.pnpm/playwright@1.65.0/node_modules` y rutas como array; servidores vite 5199 y `pnpm api` 8787.
- Ruido aceptado: R-01 en `/jugar` y `/examen` (preguntas al azar), pie solo de escritorio (`pantallas.excepciones.json`), `networkidle` agota 30 s en Chromium. No usar `--zona body` (~300 falsos por elementos fijos y carruseles).
- Reglas de diseño: `docs/diseno/dark-mode.md` y `docs/diseno/light-mode.md`.
- e2e completo en CI tarda ~20 min (19m26s y 19m34s el 7-12).

### Bloque 1 (en curso, rama `feature/58-selector-preguntas`)
- Diagnóstico 8-12: un solo tema (t4); banco 61 test, 29 V/F (4 V / 25 F), 144 términos (14 sin apartado ni pregunta → no salían en Relaciona; ya asignados en `paquete.json`). Selección antes: `barajar` sin historial.
- Decidido por el usuario: 32 V/F nuevas escritas por Claude y revisadas por el usuario (`.equipo/contenido/vf-nuevas.md`); rebuscada = matiz o trampa (campo `rebuscada`); Relaciona 10 por partida priorizando no vistos/fallados; en test basta con que cambie el orden entero.
- Encargos hechos (8-12, sin commit): `58-selector.md` (verde al intento 3: el reparto voraz de `equilibrarVF` que dicté fallaba; ahora 4 colas VR/VN/FR/FN alternando rebuscadas) y `58-pantallas.md` (Partida y Relaciona usan `historial`/`porHistorial`/`opcionesTest` y guardan `orden`). `pnpm typecheck` 0 errores, `vitest src/estudio` 136/136. Sin pasar aún `pantallas.mjs` ni prueba en navegador.
- Relaciona (#60, 8-12): los 76 R-01 a 320 eran del azar (Relaciona ignoraba `?semilla`); arreglado (3eee27d) y prueba de recuento con el banco real (falla con el banco anterior). En móvil «Siguiente» queda 30 px sobre las pestañas.
- V/F: el usuario pidió que las revisara yo («no pueden estar mal»). Contrastadas con los apuntes; corregidas 5 (vf17 «en general autòtrofes», vf24 adultos fijos/larvas nadan, vf28 cadena respiratoria, vf30 flores «en sentido propio» como en los apuntes, vf32 «la majoria en colònies»). Añadidas a `paquete.json` (63 V/F: 31 V, 11 rebuscadas) y prueba con el banco real (`58-vf-real.md`): falla con el banco anterior (4≠5) y pasa ahora; suite 360/360.
- Examen y simulacro (decidido por el usuario: dentro de #58): `58-simulacro.md` verde; `prepararExamen` usa `porHistorial` + `opcionesTest` y guarda `orden`; su prueba falla con el código anterior.
- Examen (b728c9d): `?semilla` reproducible; la barra fija tapaba 40 px de la pregunta en móvil y 2 px de las pestañas: arreglado (16 px libres en móvil, 24 en escritorio).
- Cierre del bloque: typecheck 0, vitest 363/363; `pantallas.mjs` test, V/F, Relaciona (`--zona main`) y examen (`--zona ".p-examen .screen.on"`: la barra fija se sale de `main` por ser fija) a 320/375/768/1280/1512/1920, ambos motores, claro y oscuro: sin fallos. Falta: el usuario lo mira, PR a `desarrollo` (sin permiso aún) y cerrar #58-#60.

### Bloque 2 (en curso, 8-12 tarde)
- Rama `feature/62-encuentra-parte`, sacada de `feature/58-selector-preguntas` (usa `azarDe`/`barajar` del bloque 1; si el PR de #58 cambia, rebasar).
- #62 hecho (3c93266, rama `feature/62-encuentra-parte`): e2e `parte-juego` 21/21 a 1280 y 320 (local intento 3: el test leía la parte activa antes del useEffect; ahora espera `.num.res[data-n=N]`). Con el código anterior fallan «completarlo» y «?semilla» siempre y «empieza en 1» 4 de 5 (acierta por azar 1/12). typecheck 0.
- #61: rama `feature/61-mudo` (sin commit). El usuario eligió la A (9-12). Aplicada como pantalla normal (sin `?variante`, B y C fuera; encargos `61-aplicar-a.md` intento 2 y `61-contraste-oscuro.md`). Comprobado: typecheck 0, vitest src/estudio 140/140, `fidelidad.mjs` y estados (inicial/fallo/acierto) idénticos a la A elegida, `pantallas.mjs` (+375/768/1920) sin fallos, axe Mudo 8/8. Corrección de color que ve el usuario: en oscuro la opción fallada y el aviso salían con fondo casi blanco y texto blanco (ilegible; captura del usuario); ahora `--ok-soft/--err-soft` oscuros en `mudo.css`.
  e2e actualizados (9-12, local intento 1; fallaban 13 con el código nuevo): `mudo-util.ts` compartido, al inicio 1 chapa y al terminar N. Mudo + accesibilidad-mudo: 245 passed, 70 skipped; typecheck 0. Commit hecho; falta PR a `desarrollo` (sin permiso aún).
- #63 coloquial (decidido por el usuario 8-12: Claude las escribe y el usuario revisa): ningún concepto tenía `sencilla`. Escritas las 144 en `.equipo/contenido/coloquial-revisar.md` (técnica al lado) y `coloquial.json` (id → texto). Falta revisión del usuario; después, meterlas en `paquete.json` y programar el interruptor en los juegos. La vuelta a Juegos (#63) y la navegación de #64 comparten 3 propuestas.

- PR abiertos (9-12, permiso del usuario, sin fusionar), apilados: #65 (#58-#60 → desarrollo), #66 (#62 → #65), #67 (#61 → #66). Al fusionar uno, cambiar la base del siguiente a `desarrollo`.
- #63/#64 navegación (rama `feature/64-navegacion`, sin commit): ronda 1 (migas/barra/píldora, `.equipo/64-nav-propuestas.md`) NO gustó: eran la misma idea y el usuario dice que también falla «lo que se tocaba» (quizá la barra global). Ronda 2 (`.equipo/64-nav-propuestas-v2.md`: A barra superior con flecha en lugar del logo, B chips de sección, C botón flotante, `?nav=a|b|c`, página `propuestas/navegacion/index.html`) typecheck en 0 (9-12: local agotó 80 turnos en el reintento 2 y Claude cerró el resto: `actual: false` en Mudo/Parte porque no están en `JUEGOS`). `pantallas.mjs` (`--zona main`, `?nav=a|b|c` en `/juegos/mudo` y `/teoria/t4-1-1`) NO está limpio: 236 fallos en 25 grupos, casi todos de diseño (A y C son `fixed` y salen de `main`; los chips de B desbordan en su propio scroll horizontal; A tapa el logo «brot» a 320 → R-01). Falta: sonda con zona/excepciones propias para las propuestas y enseñarlas al usuario. Causas y arreglo exactos: `Juegos.tsx:198` y `:233` comparan `tipo` con 'mudo'/'parte' y TS lo estrecha → usar el literal en `items` (`actual: j.id === 'mudo'` / `'parte'`); `NavContexto.tsx:24,41,53` pasa `style` a `<Icono>` que solo admite `id` y `clase` → usar `clase` y CSS. La comprobación `! grep NOMBRE` del encargo era errónea (`NOMBRE` existe legítimamente en `Juegos.tsx:60`): usar solo `pnpm typecheck`. Siguiente: reintento 2 con esos fallos, `pantallas.mjs` (con comillas en las URL con `?`), enseñar al usuario. Si tampoco gustan, preguntarle qué falla.
- #63/#64 vuelta (9-12): descartadas las rondas 1 y 2 (6 propuestas: no al logo tapado, chips ni botón flotante). Ronda 3 (`.equipo/64-nav-v3.md`): el usuario ELIGIÓ la A «Botón suave» (píldora `--accent-soft` con flecha y destino, en el sitio del `.volver`). Aplicada como única (`NavContexto({href,texto})`, sin `?nav`; `propuestas/navegacion/` borrada) en Juegos (3 sitios) y Teoría; modo concentrado la oculta (`teoria.css`). HECHO `64-vuelta-resto.md` (intento 1 cortado por tiempo agotado, pero con el resultado completo: typecheck 0 y sin `.volver`; el aviso de «fuera de alcance» fue por editar yo ESTADO.md durante el encargo): Asignatura x2, Semana y Esquema usan `NavContexto`; ya no queda `class="volver"`. `pantallas.mjs` (+375/768/1920, `--zona main`) en mudo, parte, test, t4-1-1, asignatura/ce1, semana, esquema/t4: 316 fallos/13 grupos, 0 de `nvc`; sin clasificar si `dm-rejilla`, `es-conceptos` y `div.lectura` ya estaban antes (comparar con `git worktree`).
  Comprobado 9-12: typecheck 0; `pantallas.mjs` (+375/768/1920, `--zona main`, 6 rutas) igual en HEAD limpio (worktree) y con el cambio: 292 fallos/12 grupos idénticos, 0 de `nvc` → los 12 son anteriores (dg-chip a 320/375 en t4-1-1, `div.lectura`, `dm-rejilla`/`dm-ficha`, `es-conceptos`; casi todos carruseles/scroll propio, no clasificados). `fidelidad.mjs` no se puede pasar: la A elegida (propuestas/navegacion) ya está borrada; las medidas de `.nvc-a` coinciden con el encargo de ronda 3.
- Fallo conocido de #64 a arreglar (no de las propuestas): 4 `dg-chip` de dibujos de Teoría se salen de la zona a 320 px en `/teoria/t4-1-1`.
- Lección: `claude-local` dio por hecho un cambio que no había hecho (3 intentos hasta que se le dictó `Edit` con old/new exactos).

- #64 dibujos de Teoría (9-12, rama `feature/64-navegacion`, sin commit de esto): el usuario descartó las 3 primeras propuestas (A lista, B chips, C nombre sobre dibujo). Quiere: nombres directamente en el dibujo sin solapar nada (ni imagen ni entre sí), sin lista debajo (se alarga), y al tocar uno se marca y se quitan los demás. Diseño decidido por Claude: dos columnas de nombres a los lados con línea guía; `?dg=a|b|c` (A resto al 12 % y nombres ocultos, B resto oculto y sin botón «Quitar», C resto atenuado con nombres a 40 %). Hecho y comprobado: `src/estudio/etiquetas-margen.ts` + test (4/4, typecheck 0; sin commit). Diagramas: 6-12 partes, nombres hasta 31 caracteres. HECHO 9-12 (sin commit): `64-margen-2.md` aplicado (EtiquetasMargen.tsx + etiquetas-margen.css + Diagrama.tsx; intento 1, y un arreglo mío de tipos `RefObject<HTMLDivElement | null>`); typecheck 0; página `propuestas/dibujos/` actualizada (http://localhost:5199/propuestas/dibujos/index.html). `pantallas.mjs` (`--zona .diagrama`, +375/768, `?dg=a|b|c`) solo falla por I-01: `button.em-et` padding 8 horizontal / 6 vertical (base pide 16/8) y `.dg-lienzo` 7<8 vertical a 320/375 en oscuro; sin desbordes ni R-01. Falta: que el usuario mire A/B/C y elija; decidir el padding (con 16 px de lado la columna de ~80 px a 320 deja ~48 px de texto: o columnas más anchas, o etiquetas sin caja/borde). Después aplicar la elegida como única (sin `?dg`) y borrar propuestas.
- #64 dibujos, ronda 4 (9-12, sin commit; encargos `64-sin-caja.md` y `64-ronda4.md`, verdes, typecheck 0): panel de definición arreglado (`.dg-info` block; «Quitar selección» en su línea). Probadas y DESCARTADAS por el usuario: A, B, C, D (sin caja: el nombre no cabe en la píldora), E (`?dg=e`, dibujo grande y nombre al tocar: buena pinta pero cuesta tocar y los nombres no se ven para estudiar) y F (`?dg=f`, columnas anchas: dibujo demasiado pequeño). Quitar selección: variantes `?q=a|b|c` (✕ junto al título, solo tocar otra vez, barra con nombre y ✕) sin elegir aún. Página: `propuestas/dibujos/index.html` (selector Quitar).
  PEDIDO NUEVO: 3 formas más y una 4.ª: nombres puestos de manera disimulada, sin solaparse ni tapar el dibujo (no como F ni las anteriores) + abajo una lista desplegable con número y nombre y la selección se hace tocando la lista. Ojo: los nombres directamente visibles para estudiar; números sobre partes ya dieron problemas (#26/#27). Claude dicta las 3 primeras y la 4.ª; las enseña lado a lado.
- Saltos entre términos subrayados (#64): causa probable `.term` es un `<button>` (inline-block, no parte líneas; `teoria.css:89`). Arreglo a probar: `display:inline` + subrayado con `text-decoration`/`box-decoration-break: clone`; medir con `getClientRects()` en WebKit y Chromium.
- Ronda 5 dibujos (9-12, sin commit): G lados finos sin caja, H arriba/abajo, I mixta, J lista con puntos de 24 px (`?dg=g|h|i|j`). HECHO: encargos r5-1..r5-7 (r5-4 fue un error mío: pisaba el padding horizontal de `.dg-margen`; la causa real era `.em-et` de G con padding vertical 0 → `--s3`, r5-5/6). Comprobado: typecheck 0, vitest src/estudio 151/151, `pantallas.mjs --zona .diagrama` (+375/768/1920) sin fallos en G, H, I y J. Página: http://localhost:5199/propuestas/dibujos/index.html. Tras la captura del usuario (la mixta le gusta, pero no se leían y se solapaban): r5-8 (en oscuro el lienzo claro lleva `--fg/--accent` oscuros propios; columnas acotadas al alto del svg) y r5-9 (`div.dg-svg` con `min-height` hasta el final de la columna más larga; a 320 el dibujo mide ~85 px). Sonda propia (solapes, fuera del lienzo y contraste ≥4,5; G/H/I, claro/oscuro, 320-1512, Chromium y WebKit): sin marcas; typecheck 0; `pantallas.mjs` G e I sin fallos. Falta: que el usuario mire (sobre todo a 320) y elija G/H/I/J y «Quitar selección» `?q=a|b|c`. Lección: el lienzo de dibujos es claro en oscuro; todo texto sobre él necesita colores propios. `claude-local` puede seguir generando tras acabar: comprobar el archivo y cortarlo.

## Siguiente paso
HECHO 9-12: dibujos de Teoría = variante I mixta única (`64-aplicar-i.md`, `64-css-i.md`; sin `?dg`/`?q`, ✕ en lila, nombres 13 px/600; `propuestas/dibujos/` borrada). typecheck 0, vitest src/estudio 151/151, `pantallas.mjs` (`--zona .diagrama`, +375/768/1920) sin fallos.
Nombres partidos a 320/375: puestos `lang="ca"` en `.em-et`/`.eb-et` (el guionado corta con guion; medido en Chromium y WebKit). Con 48-60 px de columna palabras como «Citoesquelet» no caben enteras; Chromium las corta peor («Citoesq-uelet») que WebKit. Posible mejora: `hyphenate-limit-chars` o columnas más anchas; que el usuario mire a 320.
HECHO 9-12 (7d9caa3): `.term` pasó de `<button>` (siempre inline-block: no se parte y su borde agranda la línea 2 px) a `<span role=button tabIndex=0>` con Enter/Espacio y subrayado `text-decoration` (`64-term-span.md`, local intento 1 con «tiempo agotado» pero completo). Verificado: typecheck 0; `e2e/teoria-term.spec.ts` falla en HEAD anterior (`inline-block`) y pasa ahora (9 anchos); `pantallas.mjs` (+375/768/1920) idéntico antes y después (12 fallos, solo `div.lectura`, anterior). Sin ver por el usuario; ningún término real se parte en 2 líneas (10 términos, 3 rutas, 320 px), el caso largo solo con texto de sonda (118→87 px). Luego: #63 (interruptor coloquial tras revisión de `.equipo/contenido/coloquial-revisar.md`).

<!-- AUTO:INICIO (generado por estado-sync.sh; no editar a mano) -->
_Sincronizado desde GitHub el 2026-12-09. Si no hay conexión, esta zona puede estar desactualizada._

## Issues abiertos
- #58 Las preguntas del tipo test no se repiten tanto y sus respuestas cambian de orden · feat, area:juegos, prio:alta, para-local · hito: Revisión de juegos (dic 2026)
- #59 Verdadero/falso equilibra verdaderas y falsas e incluye preguntas rebuscadas · feat, area:juegos, prio:alta, para-local · hito: Revisión de juegos (dic 2026)
- #60 Relaciona incluye todos los términos del tema y se ve bien en móvil · feat, area:juegos, prio:media, para-local · hito: Revisión de juegos (dic 2026)
- #61 El Mudo enseña los números al avanzar, resalta la zona activa y se leen bien los nombres · feat, area:juegos, prio:alta, para-local · hito: Revisión de juegos (dic 2026)
- #62 Encuentra la parte hace parpadear lo indicado y no muestra el número de la parte · feat, area:juegos, prio:media, para-local · hito: Revisión de juegos (dic 2026)
- #63 Los juegos ofrecen definiciones en coloquial y una vuelta a Juegos más clara · feat, area:juegos, area:ui, prio:media, para-local · hito: Revisión de juegos (dic 2026)
- #64 La teoría evita saltos en los términos y muestra los dibujos con nombres · feat, area:apuntes, area:ui, prio:media, para-local · hito: Revisión de juegos (dic 2026)

## Cerrados recientes (10)
- #25 Relaciona: botones Anterior/Siguiente para leer las definiciones sin que cambie sola · feat, area:juegos, prio:media, para-local · hito: Revisión de juegos (dic 2026)
- #26 Dibujo mudo: los números tapan las partes y las etiquetas se solapan en móvil · bug, area:juegos, prio:alta · hito: Revisión de juegos (dic 2026)
- #27 Encuentra la parte: los números tapan la parte y el resto del dibujo · bug, area:juegos, prio:alta · hito: Revisión de juegos (dic 2026)
- #28 Cruz de cerrar un juego poco cuidada · chore, area:ui, prio:media · hito: Revisión de juegos (dic 2026)
- #29 Resumen de apuntes: guardar en PDF no funciona en iPhone como en escritorio · bug, area:apuntes, prio:media · hito: Revisión de juegos (dic 2026)
- #33 El buscador no se reabre con Ctrl+K si se pulsa justo después de cerrarlo con Escape · bug, area:ui, prio:media, para-local · hito: Revisión de juegos (dic 2026)
- #37 Rehacer el modo oscuro como sistema propio, con foco visible y tema Sistema · feat, area:ui, prio:alta · hito: Modo oscuro (dic 2026)
- #39 El modo claro usa una paleta neutra con jerarquía según las HIG de Apple · feat, area:ui, prio:media, para-local · hito: Modo claro (dic 2026)
- #45 En móvil, la barra de pestañas tapa «Siguiente» al terminar una ronda de Relaciona · bug, area:ui, prio:alta
- #50 El juego Mudo se rediseña para que el número activo destaque y las chapas no se descoloquen · feat, area:juegos, prio:media, para-local · hito: Revisión de juegos (dic 2026)

## Aprendizajes recientes (10)
- (ninguno)
<!-- AUTO:FIN -->
