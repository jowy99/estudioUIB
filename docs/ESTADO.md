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

## Siguiente paso
Petición del 8-12 en issues #58-#64 (milestone «Revisión de juegos»); detalle y capturas descritas en `.equipo/peticiones/2026-12-08-juegos-teoria.md` (local).
Orden elegido: 1) preguntas: #58 test, #59 V/F, #60 Relaciona (empezar por diagnóstico del banco y del selector); 2) #61 Mudo, #62 Encuentra la parte; 3) #63 juegos/navegación, #64 teoría (3 propuestas visuales). Una sesión por bloque.
