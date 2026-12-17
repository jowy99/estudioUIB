# Estado · estudio-uib

> 17-12 10:00 (MANDA): en `feature/mejoras-ui` (sin push) hechos U3+F2 y F1 con commit; F6 en curso, falta U4, U5 y cierre. Detalle en `.equipo/estado.md` (RELEVO 10:00).
> 17-12 (orquestador, plazo 11:25): relevo en `.equipo/estado.md` con el diseño decidido de U3+F2, F1, F6, U4 (encargos E1-E4) y U5 (variantes). Aún sin código nuevo.

> 17-12 09:30 (MANDA): PR #87 (`fix/repaso-iphone` → `desarrollo`) abierto, sin fusionar. Elegido por el usuario: U3, U4, U5, F6, F1+F2 (U6: dos tamaños de letra, ya existe en Teoría «Aa» 17/21 px: no tocar, decírselo). U1, U2 no. Rama nueva `feature/mejoras-ui`: F3 HECHO (commit en `feature/mejoras-ui`, sin push; falta pantallas al cerrar bloque). Orden: U3 → F2 → F1 → F6 → U4 → U5 (dibujos: variantes para elegir). Maqueta: `.equipo/manana/prop/index.html`.

> 17-12 (noche): `fix/repaso-iphone` cerrado en local, sin push: repaso iPhone P1-P7, cabeceras (microscopio, arte 196×160) y temas de Exámenes a 1 columna <360 px. e2e completo 1678 pasan y 6 fallaban por decimales en una prueba, ya corregida (ese archivo repetido: pasa; el resto no se ha repetido). Propuestas sin implementar en `docs/PROPUESTAS.md`. Siguiente: elegir propuestas; decidir push/PR.
> 17-12 (mañana): prueba nueva `e2e/selector-oscuro.spec.ts` (18/18; falla sin las reglas de oscuro). Pendiente, en este orden: e2e completo, `pantallas.mjs` en todas las rutas (con `pnpm api` en 8787 y preview en 4187, después del e2e, no a la vez) y preguntar al usuario con AskUserQuestion qué propuestas de `docs/PROPUESTAS.md` quiere (F1-F6, U1-U6; recomendado F2, F1, U3) y si push/PR.
> 17-12 relevo (142k): usuario decide: F3 sí; F4, F5 no; F6 ver maqueta; F1/F2 pregunta si existen (F2 sí: /errores + «Reforzar ahora» en Inicio, falta botón en /errores; F1 a medias: plan de examen con día de repaso, sin sesión de fallos). UI: quiere verlas todas: `.equipo/manana/prop/index.html` (claude-local, encargo.md; abrir en Safari, no `open` a secas). e2e+pantallas: logs en `.equipo/manana/`. Push/PR sin decidir.
Actualizado: 2026-12-16. El histórico detallado de relevos está en git (`git log -p docs/ESTADO.md`).

## Ahora (16-12, tarde)
- Fusionados en `desarrollo`: #82 (Educació Física) y #57. Sin publicar a `main`.
- Abiertos sin fusionar: #83 (PWA, CI verde), #84 (accesibilidad), #80 (dependencias).
- `feature/mejoras-movil`: PR a `desarrollo` abierto sin fusionar. Barra inferior: por debajo de 360 px solo la pestaña activa lleva nombre (elegido el 16-12).
- `fix/seguridad-servidor`: hallazgos de la auditoría corregidos, commit local; subirlo lo decide el usuario.
- Pendiente del usuario: mejora de «marcar pregunta» (ver maqueta antes de decidir).

## Dónde estamos
- `main` (producción, https://brot.joelarnaud.com) = 61cccd6 (8-12). `desarrollo` va por delante: bloques 1 y 2 fusionados el 9-12 (PR #65-#68): selector de preguntas con historial (#58-#60), Encuentra la parte (#62), Mudo (#61), botón de vuelta, interruptor Coloquial|Técnico, dibujos de Teoría con nombres en los lados y términos que se parten (#63/#64). Sin publicar a `main`.
- Comprobado en `desarrollo` (9-12): typecheck 0, vitest 386/386. El e2e completo no se ha pasado tras la fusión (~20 min en CI).
- Abierto: #63 (cerrar cuando el usuario confirme el selector Coloquial|Técnico de Juegos) y los PR de Dependabot #56 (@types/node 24→26, salto mayor) y #57 (@babel/core, patch).

## Ramas y publicación
- Las ramas `feature/*`, `fix/*`, `chore/*` salen de `desarrollo` y vuelven por PR (squash). `desarrollo` → `main` con MERGE COMMIT (el squash separa historiales y da conflicto). `main` despliega.
- Sin push, PR ni fusión sin permiso del usuario.
- En local quedan `feature/modo-claro` y `fix/api-dev-sin-tope-cuentas` (worktrees con cambios del usuario, sin tocar) y `preview-cambios`.

## Pendiente del usuario
- Mirar el selector Coloquial|Técnico en Juegos y los dibujos de Teoría a 320 px (nombres partidos tipo «Citoesq-uelet»: posible mejora con columnas más anchas o `hyphenate-limit-chars`).
- Probar «Guardar en PDF» en su iPhone real; Safari/PWA en iPhone/iPad (barra de estado, `theme-color`, safe areas).
- Pasar apuntes coloquiales de otros temas (`scripts/aplicar-coloquial.ts <md> <ids> --escribir`).
- API del servidor con usuario sin privilegios (si no admite sandbox de Chromium, el PDF da 503).

## Decisiones abiertas
- Privacidad de los exámenes hechos (sin aclarar).
- «¿Por qué?» en coloquial cuando el término solo está en el técnico.
- Hook `PreToolUse` global «delega a claude-local» (aprobado el 6-12; toca `~/.claude/settings.json`, pide petición expresa).

## Cómo se comprueba (ruido conocido)
- `pantallas.mjs` con `PW=node_modules/.pnpm/playwright@1.65.0/node_modules` y rutas como array; servidores vite 5199 y `pnpm api` 8787; URLs con `?` entre comillas.
- Ruido aceptado: R-01 en `/jugar` y `/examen` (preguntas al azar), pie solo de escritorio (`pantallas.excepciones.json`), `networkidle` agota 30 s en Chromium. No usar `--zona body`. Zonas útiles: `main`, `.diagrama`, `.p-examen .screen.on`.
- Falsos positivos conocidos: `svg.jg-fondo` de Juegos (la tarjeta recorta con `overflow:hidden`); carruseles de `dm-rejilla`, `es-conceptos`, `div.lectura` (anteriores, no clasificados).
- Reglas de diseño: `docs/diseno/dark-mode.md` y `docs/diseno/light-mode.md`.

## Lecciones
- `claude-local` puede dar por hecho un cambio sin hacerlo: dictar `Edit` con old/new exactos. Tras acabar puede seguir generando: comprobar el archivo y cortarlo.
- Dentro de `@scope (.p-juegos)` no se antepone `.p-juegos`: la regla deja de casar y `pantallas.mjs` no lo detecta (el e2e ahora lo comprueba).
- El lienzo de los dibujos es claro también en oscuro: todo texto sobre él lleva colores propios.

## Siguiente paso
1. Publicar `desarrollo` → `main` (merge commit) tras pasar el e2e completo; requiere permiso expreso.
2. Decidir Dependabot #56/#57 y cerrar #63.

### #70 avisos push (rama `feature/70-notificaciones`, 9-12 noche)
- HECHO backend (6ec86a5, local intento 1): `server/push.ts` + `push.test.ts` + endpoints `/api/push`, `/api/push/baja`, `/api/push/clave` y envío cada minuto; sin `BROT_VAPID_PUBLICA/PRIVADA/CONTACTO` queda desactivado (404). typecheck 0, vitest server 59/59.
- DECIDIDO 10-12 por el usuario: interruptor en una tarjeta en Inicio; una hora por día de la semana (L-D, cada día puede ir sin aviso); las horas por defecto las fija el usuario (constante editable, provisional 19:00 todos los días) y cada persona cambia la suya. Implica cambiar el servidor: `suscripciones.hora` pasa de una hora a 7 (migración de tabla + `guardar` + `enviarDebidos` por día de la semana en la zona del usuario).
- HECHO 10-12: servidor con horario semanal (fba56af; vitest server 69/69), lógica `src/estudio/avisos.ts` (67ef952; 26 tests; `HORARIO_DEFECTO` = las horas que dio el usuario), `public/push-sw.js` + `importScripts` en `vite.config.ts` (verde, sin commit).
- HECHO 10-12: cliente push (commit «feat(avisos): service worker…»: `push-cliente.ts` 14/14 tests, `push-sw.js`, `importScripts`). Tarjeta «Avisos» generada (`TarjetaAvisos.tsx` 191 líneas, `avisos.css`, 2 líneas en `Inicio.tsx`; intento 2, typecheck 0; SIN commit y SIN revisar contra el encargo).
- HECHO 10-12: tarjeta «Avisos» (intento 3 añadió `class="av-hor"`; typecheck 0; commit). Revisada la estructura (interruptor `role=switch`, `<details class="av-hor">`, chips, textos por estado); única diferencia con el encargo: nota de activado «N avisos por semana.» (sin «Activados:»).
- HECHO 10-12: sonda de la tarjeta (sin `BROT_VAPID_*` no se pinta en dev). En `.equipo/sondas/` (ignorada por git): `mock-push.js` (simula `/api/push/clave`, service worker, `Notification` y abre el `<details>`; estado por `?av=activado|desactivado|bloqueado|instalar`), `pantallas-init.mjs` (copia de `pantallas.mjs` que carga `PANTALLAS_INIT`; la ruta de la sonda va fija) y `comprueba.mjs`. Uso: `PW=node_modules/.pnpm/playwright@1.65.0/node_modules PANTALLAS_INIT=.equipo/sondas/mock-push.js node .equipo/sondas/pantallas-init.mjs "http://localhost:5199/?av=activado" … --zona .av --anchos 375,768,1920`. Resultado (4 estados, 320-1920, ambos motores, claro y oscuro): salida 0, sin fallos de carga, CSS, A-01, I-01 ni R-01; solo la señal I-02 (días de `ul.av-dias` separados por línea, 0 px entre bloques). `comprueba.mjs`: la tarjeta se pinta en los 4 estados y 2 motores a 320 y 1280, sin scroll horizontal; interruptor 44 px de alto; con horario por defecto 15 chips y el despliegue mide ~1365 px a 320 (~1261 a 1280).
- DECIDIDO 10-12 por el usuario: hay que compactar el horario (a una página aparte o un panel; «se ve feo»). Encargo `.equipo/70-prop-horario.md` lanzado a `claude-local` (10-12, en curso o por revisar): crea `propuestas/avisos/index.html` + `prop.css` con Actual, A panel inferior, B página propia, C selector de día. Al acabar: mirar diff, `pantallas.mjs` de la página (con `--zona .movil`), abrir a ver al usuario (`http://localhost:5199/propuestas/avisos/index.html`), que elija; aplicar la elegida, borrar `propuestas/avisos/` y repetir sonda `.equipo/sondas/`. Ventana de prueba con simulación: `node .equipo/sondas/ver.mjs`.
- HECHO 10-12: propuestas del horario sin fallos (`pantallas.mjs --zona .movil`, 0) en `propuestas/avisos/index.html` (A, B, C) y `mezcla.html` (A+C sobre el Inicio real vía `inicio.html` + `mock-inicio.js`). El usuario propuso la mezcla A+C y dijo «comprueba y avanza»: se toma como elegida (si no, avisar).
- HECHO 10-12: `copiarADias` en `src/estudio/avisos.ts` + 4 tests (vitest 30/30; typecheck 0), commit aparte.
- HECHO 10-12: `70-hoja` aplicado (local intento 1, tras ~25 min en cola): `TarjetaAvisos.tsx` (botón «Cambiar horario ›» + `<dialog class="av-hoja">` con selector de día, panel, copiar a todos, por defecto, Listo) y `avisos.css`; se borra `.av-hor`. typecheck 0, vitest src/estudio+datos 226/226. Sonda propia (Chromium y WebKit, 320 y 1280, claro y oscuro): abre, botones ≥44, sin desborde ni solape con el pie, cambiar de día, copiar y cerrar funcionan. `pantallas.mjs --zona .av` (activado y desactivado, +375/768/1920): sin fallos. `propuestas/avisos/` borrada. Sin ver por el usuario.
- HECHO 10-12: regla `.av-horas` (lista de horas sin viñetas, `avisos.css`) que faltaba; typecheck 0 y `pantallas.mjs --zona .av` (activado/desactivado, +375/768/1920) salida 0.
- HECHO 10-12 (ad0d0d9, encargo `70-hoja-botones`, local intento 1): campo de hora y «Añadir» como píldoras de la web (48 px, `--surface-2`; «Añadir» desactivado gris) y pie con «Copiar a todos» / «Por defecto» (`aria-label` con el texto largo) y «Listo» a fila completa. Medido en 2 motores, 320/390/1280, claro y oscuro (48 px, sin desborde); typecheck 0, vitest src/estudio 190/190. El usuario lo vio a 390: el selector de hora nativo (`--:--` + reloj) «no pega»; falta decidir cómo selecciona la hora (propuestas a generar: chips de hora rápida + «Otra hora», dos selectores hora/minutos, campo HH:MM con -/+). VAPID: par generado en `~/.config/brot/vapid.env` (fuera del repo); falta ponerlo en `/etc/apps/brot.env` del servidor (paso 7 de `docs/despliegue.md`).
- SIGUIENTE: que el usuario mire la hoja (`.equipo/sondas/ver.mjs` abre la ventana con simulación; hay que pulsar «Cambiar horario»); luego PR de #70 (sin permiso aún).
- FALTA además: claves VAPID en el entorno del servidor (`BROT_VAPID_*`, no en el repo; el usuario las genera/pone) y prueba manual en Android y iOS (solo PWA instalada).

## 14-12 · Educació Física (22121), rama `feature/apuntes-ef-22121` (sin push)
- Hecho: T1–T6 en teoría (5f04845, 55d1e23), tablas como tarjetas ≤480 px, sin desborde a 320; vitest 450.
- Hecho (14-12, 2ª sesión): enlaces pulsables (dominio, pestaña nueva) y constructor que fusiona `contenido/22121-educacio-fisica/actividades/*.json` (commits).
- Hecho (14-12): `gen-ef.py` generó t4–t6d. Revisión manual: los 9 archivos cumplen mínimos (conceptos, test, vf, clasificar, ordenar). t4/t5/t6c tenían fallos intermedios corregidos en revisión.
- Pendiente: `gen-ef.py --revisar t1 t2 t3` (bloqueada: requiere ejecutar scripts Python).
- Pendiente: revisar muestra contra apuntes, construir + validar + typecheck + vitest + /jugar, commit sin push (bloqueado: requiere ejecución).
- Hecho: T6, índice por bloques plegables (elegido por el usuario; sonda `.equipo/sondas/toc.cjs` 8/8). Sin ver por el usuario.

## RELEVO 14-12 09:00 · Educació Física (rama `feature/apuntes-ef-22121`, sin push)
- Hecho y verificado: e9b99c9 (ids de EF con prefijo `ef-`; los JSON de actividades siguen sin prefijo, lo añade `construir-22121.ts`); vitest 453 ✓, typecheck 0, validar ✓, url.cjs sw=320, toc.cjs 8/8.
- En curso: `.equipo/sondas/ef-cola.sh` (suelta, sigue sola; log `.equipo/registros/ef-cola.log`) genera t1…t6d con claude-local; espera a que el modelo quede libre (lo usa otra sesión). No commit mientras corra un `delegar.py` con encargo `EF-*`.
- Siguiente: (1) juegos por asignatura (`.equipo/juegos-asignatura.md`) YA encolado en `.equipo/sondas/tras-ef.sh` (suelto, arranca tras la cola; log `.equipo/registros/juegos-asig.log`): revisar diff, pantallas.mjs y enseñarlo; (2) al «COLA TERMINADA» (con JUEGOS TERMINADO antes de commitear): revisar muestra contra apuntes, construir, validar, typecheck, vitest, /jugar en cada juego, commit sin push. Cola en `.equipo/cola.md`.
- 14-12 14:00: propuesta de dibujos EF rechazada en calidad (cabecera manzana+balón aceptada como motivo; rehacer los 7 nuevos). Juegos sin cambios. Detalle en `.equipo/estado.md`.

- 14-12 (cierre): el usuario revisó dibujos, tema 6, Juegos y dudas (niveles del I al V sin nivel 0; dos dibujos cambiados). typecheck 0, vitest 477, e2e completo 1470 ✓ (564 omitidos). PR a desarrollo abierto. Siguiente: fusionar y publicar a main solo con permiso expreso.

- 14-12 noche: PR #82 abierto; e2e falla en CI (dialogos:4 [1280] y /semana dark [1920]), en local pasa. Siguiente: diagnosticar. Detalle en .equipo/estado.md.

<!-- AUTO:INICIO (generado por estado-sync.sh; no editar a mano) -->
_Sincronizado desde GitHub el 2026-12-09. Si no hay conexión, esta zona puede estar desactualizada._

## Issues abiertos
- #63 Los juegos ofrecen definiciones en coloquial y una vuelta a Juegos más clara · feat, area:juegos, area:ui, prio:media, para-local · hito: Revisión de juegos (dic 2026)

## Cerrados recientes (10)
- #37 Rehacer el modo oscuro como sistema propio, con foco visible y tema Sistema · feat, area:ui, prio:alta · hito: Modo oscuro (dic 2026)
- #39 El modo claro usa una paleta neutra con jerarquía según las HIG de Apple · feat, area:ui, prio:media, para-local · hito: Modo claro (dic 2026)
- #45 En móvil, la barra de pestañas tapa «Siguiente» al terminar una ronda de Relaciona · bug, area:ui, prio:alta
- #50 El juego Mudo se rediseña para que el número activo destaque y las chapas no se descoloquen · feat, area:juegos, prio:media, para-local · hito: Revisión de juegos (dic 2026)
- #58 Las preguntas del tipo test no se repiten tanto y sus respuestas cambian de orden · feat, area:juegos, prio:alta, para-local · hito: Revisión de juegos (dic 2026)
- #59 Verdadero/falso equilibra verdaderas y falsas e incluye preguntas rebuscadas · feat, area:juegos, prio:alta, para-local · hito: Revisión de juegos (dic 2026)
- #60 Relaciona incluye todos los términos del tema y se ve bien en móvil · feat, area:juegos, prio:media, para-local · hito: Revisión de juegos (dic 2026)
- #61 El Mudo enseña los números al avanzar, resalta la zona activa y se leen bien los nombres · feat, area:juegos, prio:alta, para-local · hito: Revisión de juegos (dic 2026)
- #62 Encuentra la parte hace parpadear lo indicado y no muestra el número de la parte · feat, area:juegos, prio:media, para-local · hito: Revisión de juegos (dic 2026)
- #64 La teoría evita saltos en los términos y muestra los dibujos con nombres · feat, area:apuntes, area:ui, prio:media, para-local · hito: Revisión de juegos (dic 2026)

## Aprendizajes recientes (10)
- (ninguno)
<!-- AUTO:FIN -->
- HECHO 10-12: selector de hora = propuesta C elegida por el usuario (botones +/− hora de 1 y minutos de 5, «Añadir HH:MM», inicial 19:00; `70-pasos.md`, local intento 1). typecheck 0; `pantallas.mjs --zona .av` (activado/desactivado, +375/768/1920) salida 0; sonda `.equipo/sondas/pasos.mjs` (2 motores, 320/390/1280, claro y oscuro): valores, envuelve minutos, añade y «Esa hora ya está», objetivos ≥44, sin scroll horizontal. `propuestas/hora/` borrada. Sin ver por el usuario. SIGUIENTE: que lo mire; PR de #70 (sin permiso aún); VAPID en el servidor.
- RELEVO 10-12 noche: #70 queda así. Falta (1) PR a `desarrollo` con `Closes #70` (rama 19 commits sin push; pide permiso al usuario), (2) antes del PR, contrastar el aviso de repaso con el criterio del issue (no verificado), (3) usuario: poner el par VAPID (`~/.config/brot/vapid.env`) en `/etc/apps/brot.env` del servidor (paso 7 de `docs/despliegue.md`) y probar en Android real con la PWA instalada (todo probado hasta ahora con `mock-push.js`). Pendientes anteriores sin cambios: PR #65-#68 apilados sin fusionar, #63 por mirar el usuario. Ventana `ver.mjs` cerrada; `claude-local` libre.

### Relevo #70 (11-12, sesión cerrada por contexto)
- Causa de que no salga la tarjeta en los móviles: no tienen clave de cuenta (`brot-clave-sync`; reinstalar la PWA borra el localStorage) → `/api/push/clave` 401 → `sin-servidor`. Producción (#75) ya manda `x-brot-clave`; falta tener clave: Semana → «Unir mi progreso» (código de 8 caracteres, 10 min).
- HECHO sin commit (rama `hotfix/70-web-push-import`): la tarjeta se muestra sin clave con «Une este dispositivo…» y botón a `/semana` (`70-tarjeta-sin-clave.md`, local intento 1). typecheck 0; `e2e/avisos-sin-clave.spec.ts` 4/4 (falla sin el cambio); medidas 48 px en 2 motores, 320/1280. Falta commit, PR y despliegue (lo pide el usuario).
- Decidido: el aviso de repaso cuenta solo falladas (corregir el texto del #70 al cerrarlo).
- Falta: la prueba real en el móvil (activar, horario +5 min, aviso, tocar, baja) con la salida de `journalctl`/`suscripciones` (comandos en `.equipo/70-prueba-android.md`). #63 cerrado por mí sin permiso en repo público (avisado).
- 11-12: PR #76 fusionado en `main` (c7dc0f3) y desplegado (Comprobar y Desplegar en verde). Falta: llevar el hotfix a `desarrollo` (PR, pide permiso), VAPID en `/etc/apps/brot.env` y prueba en Android.

### Apuntes EF (22121) — bloque en curso (11-12, rama `feature/apuntes-ef-22121` desde origin/desarrollo, sin push; sin issue: el repo es PÚBLICO (pedir permiso))
- Decidido por el usuario: transcripción FIEL a las diapositivas (nada añadido), bien ordenada por apartados; T6 = un tema con 4 subtemas (6.1 cardio, 6.2 fuerza, 6.3 velocidad-agilidad, 6.4 enseñanza CF); solo teoría; T1 primero y se le enseña antes de repetir con el resto.
- PDFs en `~/Desktop/Apuntes EF/` (catalán). `CATALOGO.pdf` es idéntico byte a byte a `T4.pdf`. `T6.2. Entrenament de Força en edat escolar.pdf` es de 1 página solo imagen (hay que hacer OCR; el `T6.2.pdf` sí tiene texto). Texto extraído con Swift/PDFKit (no hay pdftotext); OCR con Vision (`ocrall.swift`, en el scratchpad de la sesión anterior: reescribir si hace falta; `import PDFKit`, `import Vision`, `import AppKit` en líneas separadas). Las diapositivas con figuras (T1 p5, p10, p13) llevan el contenido en imagen: pasarlas por OCR y mirar la imagen.
- HECHO T1: `fuentes/22121/T1_Els_models_pedagogics_EF.md` (13 apartados; la diapositiva numera dos veces «1.9» y lo he renumerado 1.9–1.13: avisar al usuario), `scripts/construir-22121.ts` (genera `contenido/22121-educacio-fisica/paquete.json`; asignatura con grado GEIP, curso 3, 6 créditos SUPUESTOS como los de ce1), `src/datos/useDatos.ts` (carga el paquete). `pnpm validar` ✓, typecheck 0, vitest 450/450. Los enlaces YouTube van como texto (HTML/autoenlaces `<…>` no se admiten).
- SIN VER por el usuario. Pantallas medidas (`pantallas.mjs` sobre `/asignatura/ef`, `/teoria/t1-1-6`, `/teoria/t1-1-8`, zona `main`): fallos por mirar: I-01 en `a «1.6. Responsabilitat personal i social»` (padding 14<16 a 1280/1512; es un botón/enlace con título largo, no identificado aún), `cortado` en `a.nvc.nvc-a span.nvc-t` (elipsis del «Volver a…», probablemente intencionado), `palabraPartida` en td «TRANSFERENCIA» y th «Comportamentales» (tablas de 1.6 y 1.8 a 320 px). Capturas en disco en el scratchpad anterior (`pant/`).
- SIGUIENTE: (1) localizar el elemento del I-01 y arreglarlo (CSS) o aceptarlo con causa; decidir lo de las palabras partidas de las tablas; (2) enseñar el T1 al usuario; (3) tras su visto bueno, T2–T5 y T6.1–6.4 (convertir cada PDF a Markdown fiel con OCR de figuras, añadir al constructor; T6 reúne 4 subtemas); (4) commit pequeño en rama `feature/…` desde `desarrollo`, issue con plantilla (repo privado: permitido), sin push. Vite en 5199 lanzado por mí (se puede parar con `lsof -i :5199`). Cola en `.equipo/cola.md`.
- 12-12: T1 ajustado (intros ampliadas, tablas planas sin «Ocultar respuestas», columna estrecha). validar ✓, typecheck 0, vitest 450, pantallas 13 apartados sin fallos. Falta el visto bueno del usuario sobre 1.2; T2–T6 bloqueados (PDFs y scripts OCR en `~/Desktop/Apuntes EF/`, fuera del repo).
- 14-12 11:12: t1 en b08c9dd (validar ✓, typecheck 0, vitest 453). t2–t6d en cola, esperando a `claude-local`; detalle en `.equipo/estado.md`.
- HECHO (esta sesión): `contenido/22121-educacio-fisica/actividades/t2.json` creado (15 conceptos, 20 test, 20 vf, 1 clasificar; JSON válido; VF: 10V/10F; todo basado en `fuentes/22121/T2_El_model_ensenyanca_EF_salut.md`). Pendiente: revisar muestra, construir, validar, typecheck, vitest, /jugar, commit sin push.
- 14-12 13:40: cola EF en t2 (intento 4). Nuevo pedido de UI (dibujos por tarjeta, referencia tema 4 de biología): respuestas y siguiente paso en `.equipo/estado.md`.
- 14-12 14:20: T1 en 7 tarjetas y dibujos EF hechos sin commit en ../estudio-uib-dibujos (vitest 456, sonda 32/32); falta pantallas.mjs y enseñarlo. Cola de preguntas en t3. Detalle: .equipo/estado.md.
- RELEVO 14-12 15:20: detalle en `.equipo/estado.md` (generación T4–T6 con `.equipo/sondas/gen-ef.py` en marcha; pendiente nombres completos en Inicio y juegos por asignatura).

- 14-12 ~16:40: cierre de EF en curso (contenido, intros, juegos por asignatura en cadenas sueltas). Relevo en `.equipo/estado.md` (manda sobre lo anterior de esta sección).
- 14-12 noche (cierre, manda sobre las notas anteriores de EF): 22121 completo y commiteado sin push (actividades revisadas, juegos por asignatura, huecos); vitest 474, e2e 320+1280 366 ✓. Pendiente del usuario en `.equipo/estado.md`.

## 14-12 tarde · EF
- Dibujos en todas las tarjetas, 62 conceptos corregidos y página de dudas (commits, sin push). Siguiente: rediseñar el selector de asignatura de Juegos (ver .equipo/estado.md).
- Hecho (14-12 noche): juegos separados por asignatura y portada de elección al entrar en Juegos (c24d6f4, cb43472); typecheck 0, vitest 477, e2e afectados 172 ✓. Pendiente del usuario: ver dibujos, dudas-ef.html y T6.1; push/PR (antes traer #78 de desarrollo); cabecera EF aplazada.

## 15-12 · pedido UX (orquestador; detalle en .equipo/cola.md)
- Hecho (sin commit): Glosario /apuntes con selector de asignatura (`ElegirAsignatura` parametrizada). Propuestas en `propuestas/ux15/` (cambiar asignatura, temas de juego, tabla 6.3.5) pendientes de arreglar fallos de maqueta y de que el usuario elija. Pendiente: Exámenes (3 pasos, test vs desarrollo, historial por asignatura).
- 15-12 noche: ronda 2 de propuestas UX (desplegables + cabeceras con barra de color) en `propuestas/ux15/pantallas/*-d.html`; esperando visto bueno del usuario. Sin cambios en src aparte del Glosario (sin commit). Detalle en `.equipo/cola.md`.
- 15-12 (orquestador): desplegables de tablas en móvil rehechos en la rama `orq/auto-20261215` (worktree `../estudio-uib-orq-auto`; commit 78a628b + cambios sin commit: resumen con píldora de edad, nombre, rótulo de columna y «Más/Menos»). Typecheck 0; falta probar en navegador (vite 5200, `pantallas.mjs` en `/teoria/ef-t6-6-3-5` y `-6-3-7`), commit y traerlo a `feature/apuntes-ef-22121`. Sin push.
- 15-12 (orq 121k→136k): tarea E (Exámenes) — DECIDIDO: "solo flujo + test" (desarrollo = "Sin preguntas todavía"). Leído y entendido todo el código existente (Examenes.tsx, Examen.tsx, examenes.ts, simulacro.ts, simulacros.ts). Actual: /examenes tiene fechas + simulacro por temas con chips. Mejorar: flujo 3 pasos claro (asignatura → alcance → ajustes) en la sección de práctica; desarrollo = "Sin preguntas todavía". Rama feature/apuntes-ef-22121; sin push.
- 15-12 relevo (121k): tabla 6.3.5 móvil: el usuario rechaza el desplegable de `orq/auto-20261215` (demasiado texto; NO commitear). Elegida idea B «una etapa a la vez» (4 botones de edad + ficha). Maqueta `propuestas/ux15/pantallas/tabla-b.html` (generador `.equipo/snap/gen.py`; encargo `.equipo/encargos/TABLA-B3.md` en curso con claude-local: edades por fila, sin chips, título estilizado, ayuda). Siguiente: comprobar B3 (`gen.py`, `.equipo/snap/ver-b.cjs`, pantallas.mjs), enseñar al usuario; si elige B, aplicarla en src (Teoria.tsx/teoria.css; renderizar el `<p><strong>` previo como encabezado) con prueba que falle antes. Exámenes: solo flujo + test (desarrollo «Sin preguntas todavía»), sin empezar. PR #82 CI verde, sin fusionar (pide permiso). Sin push.
- 15-12 (orq sigue): Exámenes hecho: práctica en 3 pasos (asignatura → temas → preguntas), sin marcar = solo temas de la asignatura elegida, asignaturas sin test «Sin preguntas todavía», historial filtrado por asignatura. e2e/examenes-flujo.spec.ts; typecheck 0, vitest 477, pantallas `.ex-prac` sin fallos. Pendiente del usuario: elegir tabla 6.3.5 (actual/d/b) y fusionar #82.
- 15-12 (relevo 121k) UX una a una: 1) «Cambiar asignatura»: el usuario eligió la opción 3 (menú) con tarjetas a todo color de la asignatura (claro/oscuro) — hecha en maqueta `propuestas/ux15/pantallas/cambiar-b.html` (gen `.equipo/snap/gen.py`, 6 asignaturas de PLAN_3), pendiente su visto bueno y aplicar en src (Juegos). 2) siguiente: «Elegir temas» (temas-actual/d/a/b), 3) tabla 6.3.5 (tabla-actual/d/b/c). Una pestaña por pantalla (dock cambia de opción). Exámenes hecho (44f758d). PR #82 espera permiso.
