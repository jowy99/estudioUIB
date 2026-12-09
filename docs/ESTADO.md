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

## Siguiente paso
Sesión nueva (`/orquestador sigue`): terminar la ronda 2 de navegación (reintento 2, ver arriba), después #64 (saltos entre términos y nombres en dibujos) y #63 (interruptor coloquial tras la revisión del usuario de `.equipo/contenido/coloquial-revisar.md`).
