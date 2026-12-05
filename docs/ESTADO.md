# Estado · Correcciones UI/UX (lista del usuario, 2-12-2026)
Actualizado: 2026-12-03 · lotes 2 y 3 del repaso commiteados (sin push)

## Al retomar con `/orquestador sigue` (haz esto, en orden, sin preguntar qué hacer)
0. **Bloque 6 CERRADO (4-12-2026, sesión 8, ver `docs/BLOQUE-6.md`)**. Siguen solo: push/PR con permiso del usuario y punto 6 (interruptor coloquial/técnico; esperan sus apuntes).
0b. (HECHO en las sesiones 6 y 7, ver `docs/BLOQUE-6.md`) Antes era: arreglar los hallazgos de la revisión (grave: Intro en `Partida.tsx:118` avanza aunque el foco esté en «← Anterior»/«Definiciones»/✕). Lista completa y orden en «ORDEN DE LA PRÓXIMA SESIÓN (sesión 6)» al final de `docs/BLOQUE-6.md`.
1. **Verificar sin pedir permiso**: `git status`/`git log`; servidores dev (vite 5199, API 8787; reiniciar API si da 503); `pantallas.mjs` en `/asignatura/ce1` (falta tras L5) y `/juegos`; medir a 402 px; typecheck + vitest + e2e por el agente `tests-y-logs`; `--anchos 375,768,1920` (se cae con «Target closed»: probar de una ruta en una ruta).
2. **Plantear en el cuadro de opciones** (`AskUserQuestion`) solo lo de abajo que siga abierto: (a) texto exacto de «Atrás» en Esquema/Mapa: «← Teoría» fijo o «← <nombre del tema>»; (b) ¿lo del lote 4 está bien visto por ti?; (c) permiso de push; (d) privacidad de exámenes hechos.
3. **Seguir** con el Bloque 5, paso (a), por encargos cortos a claude-local, cada uno medido con `pantallas.mjs` antes (falla) y después (sin fallo).

## Lo que quiere el usuario
Arreglar su lista de `docs/issues-UI.md` (sin fiarse del documento: manda su lista) y revisar lo que hizo Openchamber.
- Foco: nada queda «seleccionado» tras pulsar; ni recuadro con teclado.
- Navbar PWA iPhone: pegada abajo como app nativa (`--tabs-bottom`: 4px, ~22px con inset de iPhone).
- /apuntes: «Cancelar» dentro de la barra, sin ✕.
- Barra de lectura móvil: 3 variantes en `propuestas/readbar/` (A píldora, B tarjeta, C compacta); elige él.
- Exámenes hechos: poder revisar los fallos de cada uno. Su «privacidad» está SIN aclarar (preguntar).
- Toasts: criterio mío (confirmaciones sí; avisos que bloquean, modal centrado). Tabla 7.1 real y responsive.

## Bloques
| Bloque | Contenido | Estado |
|---|---|---|
| 1 | Foco, Cancelar, navbar, barra de lectura | Hecho por local. Barra A aplicada (usuario la eligió) y vista en teoría real a 320/390/820 (Chromium+WebKit, claro). Sin ver: oscuro, /apuntes con Cancelar, foco tras cerrar diálogo, navbar en iPhone real |
| 2 | Juegos (respuesta centrada, botón volver), aviso del examen | Escrito por local (`.fb-in` unificado, sin blur, clic fuera cierra aviso del examen, botón volver sobre la barra). SIN ver en pantalla (hay que jugar una partida/examen) |
| 3 | Toasts (`src/ui/Toast.tsx`), tabla 7.1 (`partirTabla` + `Idea`), exámenes hechos con revisión de fallos (`RevisionExamen`, evento `sesion.fallos`) | Hecho, commiteado (6 commits, sin push). Falta decidir privacidad de exámenes |
| 3b | Pulido 2-12: «errores»→«para reforzar» (Inicio con panel y botón «Reforzar ahora», navegación, /errores, Juegos, Partida), theme-color = fondo (quita tinte superior PWA), Relaciona oscuro, botones de fin iguales, accesibilidad axe WCAG AA (e2e/accesibilidad.spec.ts, 390 y 1280, claro y oscuro) | Hecho por local; axe en verde también en `/jugar?tipo=mudo&diagrama=flor` @390 (3 ejecuciones, 2-12 noche: el Mudo guiado quitó los botones, los números ya no son pulsables; no se tocó nada). Sin ver en pantalla |
| 4 | Repaso general | Parcial: axe 94/96, e2e 310 en verde; faltan Mudo en móvil (decisión), iPhone real y pruebas con varias asignaturas (lorem ipsum, tras el push) |

## Siguiente paso
Después de bloques 3 y 4: commit y, con permiso, push; luego probar con varias asignaturas/temas de relleno (lorem ipsum). El 2-12 se añadió @axe-core/playwright (aprobado por el usuario).
Servidores de desarrollo: vite 5199, API 8787, http.server 8765 (cerrar). Apartado de prueba: /teoria/t4-1-2 (ids t4-1-1…).
Capturar la app real (navbar, /apuntes con búsqueda, diálogo cerrado) en WebKit y Chromium a 1280/1512 y 390; enseñar variantes; luego bloque 2.

## Cierre de la sesión del 2-12-2026
- Mudo guiado (un número cada vez), dominio sin fichas repetidas ni enlaces a partidas vacías, sin mancha lila tras las barras, capturas de comprobación borradas.
- Barrido visual (WebKit 390 y Chromium 1280, claro y oscuro) de 24 rutas: sin solapes; e2e 328 verdes (320/390/768/1280) incluida axe.
- Pendiente: push (sin pedir aún), navbar/theme-color en iPhone real, pruebas con varias asignaturas (lorem ipsum).

## Repaso general (puntos 12 y 13 de ISSUES-UI) · 2-12-2026
- Espaciado: 65 px→token exactos en 17 CSS, dibujo idéntico (80/80 huellas). Quedan 138 valores fuera de escala (6/10/14/18px…) que se dejan a propósito.
- Comportamiento: Escape + clic en el fondo + 320px verificados en Buscador, Apuntes, Índice, Examen y Simulacro; arreglados buscador (reabrir), aviso del examen (Escape) y Nuevo simulacro a 320px.
- Pendiente de decisión: controles táctiles de 40–42px (segmentos Esquema/Mapa, 10/20/30, Glosario/Resumen, «Entregar», chips de diagrama, días de /semana, herramientas de teoría, summaries) → subir a 44px.
- Pendiente: PWA en iPhone real; pruebas con varias asignaturas (lorem ipsum); diálogo Nuevo simulacro no cierra al pulsar fuera (formulario: se deja para no perder lo escrito).

## Modo oscuro y @scope · 2-12-2026
- Las reglas `[data-theme="dark"]` escritas dentro de un `@scope` no se aplicaban (el selector se busca dentro del ámbito, no en `<html>`). 9 movidas al final de asignatura.css, juego.css y teoria.css (examenes.css ya lo hizo). Regla: las reglas oscuras van FUERA del `@scope`; lo vigila `src/ui/css-oscuro.test.ts`.
- Visible: en oscuro, adornos de las losetas más visibles (0,18/0,26 en vez de 0,11), números de tema en #111, sombra reforzada de la barra de selección.

## Pie en el examen y WebKit · 2-12-2026
- El pie de la web (`.pie`) ya no se muestra en el examen (lo tapaba la barra Anterior/Siguiente a 1280). Regla en `examen.css`, fuera del `@scope`; prueba `e2e/examen-pie.spec.ts` (fallaba sin el arreglo).
- Bloque 2 visto en Chromium (Test y V/F: respuesta centrada; aviso del examen; «Volver a tu partida») a 1280/1512/390. Sin jugar Relaciona, Huecos, Clasificar y Explica; 320 y 1920 sin probar.
- WebKit con `pantallas.mjs`: no usar el puerto 4190 (WebKit lo bloquea como restringido); vale 4180. La API (`server/api.ts`) hace falta para evitar 502 en `/api/cuentas`.
- Quitado de la lista a petición del usuario: PWA/iPhone real (por ahora), controles táctiles a 44 px (se quedan en 40) y privacidad entre usuarios (ya resuelta en el servidor: espacio por clave).
- 2-12 noche: juegos vistos en Chromium y WebKit a 320/390/1280/1512/1920 (estado inicial) y 320/1920 tras responder en Huecos, Clasificar, Explica (hasta «Comparar») y Relaciona (pareja errónea). Sin jugar: pareja correcta de Relaciona, Explica tras «Comparar», Mudo completo. Detalle: en Clasificar a 1920 el aviso centrado tapa parte de los botones de grupo.
- 2-12 noche (2): jugados Relaciona (pareja correcta), Explica tras «Comparar» y Mudo completo en Chromium y WebKit, 390 y 1280, claro y oscuro: 0 errores de página. Visto en WebKit oscuro 390 y Chromium oscuro 390.
- Defecto visto, sin arreglar: en el resultado del Mudo (flor, 390) los números fijos 3-4-5, 6-7 y 8-9 se tocan o solapan entre sí (geometría del diagrama, 22px).
- Aviso de corrección en escritorio (≥1024px): APLICADO (2-12 noche, hecho por claude-local en 2 encargos): abajo y centrado, 560px, solo `.fb[role="region"]` (el de «Entregar» del examen, role=dialog, sigue centrado). Prueba `e2e/aviso-escritorio.spec.ts`; e2e 362 verdes en 320/390/1280/1920.
- Mudo REDISEÑADO (2-12 noche, diseño del usuario, hecho por claude-local en 5 encargos): sale un número cada vez; al acertar su nombre, la etiqueta (número + nombre) se queda en la parte con línea guía; fallo = reintento ilimitado (el botón se pone rojo 700 ms, «No es …»); sin Comprobar. Resumen «X de 9 a la primera». Colocación sin solapes en `src/estudio/etiquetas.ts` (`apartar`, con el punto del número actual como obstáculo fijo); a <332 px de dibujo (móviles de 320-375) solo número + leyenda debajo. Pruebas: `src/estudio/etiquetas.test.ts` y `e2e/mudo.spec.ts` (sin pisarse, 320/390/1280/1920). Repasados los 6 dibujos (flor, saba, bolet, cel-procariota, cel-vegetal, cel-animal) en 320/390/1280/1920: se mide el ancho real de cada etiqueta y, por dibujo, `cabe()` decide si los nombres caben o hay que usar solo número + leyenda (cel-animal, cel-vegetal y cel-procariota en móvil usan leyenda). Título del juego hasta 2 líneas (sin «…»); axe WCAG AA con la partida a medias, con fallo y terminada (flor y cel-animal, 390 y 1280, claro y oscuro): arreglados 2 contrastes en oscuro (`--warn` y `--ok` con texto `--warn-soft`/`--on-accent`). Pruebas `e2e/mudo-titulo.spec.ts` y `e2e/accesibilidad-mudo.spec.ts`. Visto en hojas de contacto (Chromium y WebKit, claro/oscuro, 320/390/1280/1920).
- 3-12 (madrugada): en Apuntes el globo con el nombre de una parte se quedaba al sacar el ratón del dibujo o al hacer scroll; ahora se oculta con `pointerleave` y `scroll` (`src/ui/Diagrama.tsx`, hecho por claude-local). Prueba `e2e/diagrama-globo.spec.ts` (fallaba antes). Visto en Chromium y WebKit, 1280/1512, los 3 dibujos de /teoria/t4-1-1.
- 3-12: pie de escritorio simplificado a petición: sin botón Buscar ni enlaces, solo marca y texto centrados (`src/ui/Pie.tsx`, `pie.css`; claude-local). Visto en Chromium y WebKit, 1280/1512/1920, claro y oscuro; e2e 404 y vitest 246 verdes.
- 3-12: «Para reforzar»: tarjetas uniformes (botón «Ver teoría» siempre a la derecha en ≥600px, debajo en móvil; antes bajaba según el texto). Botón de tema: un solo icono siempre (sol por defecto, luna solo en oscuro), prueba `e2e/boton-tema.spec.ts`. Visto en Chromium/WebKit 320-1920 (medido) y capturas WebKit 1280 y Chromium 390; e2e 408 verdes.
- 3-12: causa real del botón de tema con sol y luna a la vez: el hash de la CSP de nginx (docs) ya no coincidía con el script inline de index.html (cambió en 4f6f47a), así que el navegador lo bloqueaba y el tema no se fijaba al cargar. Ahora el script es `public/tema.js` (sin hash). Prueba `e2e/tema-csp.spec.ts` (fallaba antes). e2e 409 y vitest 246 verdes. Servidor: quitar el hash antiguo de la CSP si lo tiene.

## Repaso UI/UX de las 24 rutas · 3-12-2026
- Decidido por el usuario: alcance = todas las rutas; los 138 valores fuera de escala se dejan; controles táctiles se quedan en 40 px; R-01 (texto de cabecera «estudio de 3.º geip · uib» y enlaces «esquema del tema»/«mapa conceptual» de Teoría a 320 px) se MUESTRAN también en móvil.
- Medición base (`pantallas.mjs`, 17 rutas, PW=node_modules/.pnpm/playwright@1.65.0): 813 fallos en 145 grupos. Bloqueantes por causa: I-01 botones con padding lateral <16 (`.pill a`, `.tool`, `.tile`, `.dm-ficha.nuevo`, `.jg-tarjeta`, `.jg-tx`, `button.mid`, `a.nextb`, /semana: input 8<12 y `.btn` vertical 2<8), A-01 `span.no` 2.35:1 en /asignatura/ce1, R-01 a 320 px.
- Lote 1 HECHO (858f96d, claude-local, 1 intento): `#errores .note{margin-bottom:var(--s4)}` (hueco bajo «Hoy no te toca repasar nada.» en Repaso de hoy; causa `.rep-adelantar{margin-top:auto}`), `.pill a` y `.tool` a `padding:0 var(--s4)`. Probado: I-01 de la píldora y de `.tool` desaparece en Inicio y Teoría. NO visto: el hueco de la tarjeta (requiere datos con repaso adelantable; sin ellos el botón no se pinta).
- Falta: lote 2 (I-01 de `.tile`, `.dm-ficha.nuevo`, `.jg-tarjeta`, `.jg-tx`, `button.mid`, `a.nextb`, /semana; A-01 `span.no`), lote 3 (R-01 móvil), luego cierre con `--anchos 375,768,1920` y e2e. Servidores dev: vite 5199 y API 8787 (cerrar al terminar).
- Lote 2 HECHO (claude-local, 1 intento cada encargo L2a-L2f, diffs revisados): padding lateral ≥16 en `.tile` (móvil), `.dm-ficha`, `.dg-chip/.dg-sw/.dg-btn/.dg-quitar`, `.readbar` ≤360px, `input[type=number]` (12), segmentos de /semana (min-width 42); `.btn` con 8px verticales (reglas duplicadas en `base.css` e `inicio.css`); `.tile .no` a 75 % (contraste A-01); tarjetas `.tj` apilan caras en rejilla y crecen con su dorso; días de descanso en 4 columnas hasta 399px y contenedor a 360px. Medido con `pantallas.mjs`: 0 I-01 y 0 A-01 en /, /juegos, /estudiar, /semana, /asignatura/ce1, /teoria/t4-1-1, /jugar?tipo=test, /examenes, /errores, /apuntes, /examen, /repaso/5 (320/1280/1512 y 375/768/1920 en /semana).
- Lote 3 (R-01 móvil) HECHO en parte: subtítulos de Juegos visibles en móvil (L3a) y fila «Esquema del tema» / «Mapa conceptual» bajo el título de Teoría en móvil (L3b, `.vistas-movil`, oculta ≥1120px y en modo concentrado). R-01 de ambos ya no sale.
- DECISIÓN del usuario (3-12): en móvil NO hay pie, para que parezca una app nativa; sustituye lo dicho antes sobre mostrar «estudio de 3.º geip · uib» en móvil. R-01 seguirá marcando ese texto: excepción aceptada.
- Notas de medición: rutas reales = /, /estudiar, /juegos, /jugar, /examenes, /examen, /semana, /errores, /apuntes, /asignatura/…, /teoria/…, /repaso/… (NO existen /ajustes ni /simulacros). Con muchas páginas seguidas la API da 429/503 y hay timeouts: reiniciar la API y medir pocas rutas por tanda. /jugar muestra preguntas al azar y R-01 las compara entre cargas (falso positivo).
- R-01 de «/teoria/t4-1-1» INVESTIGADO (3-12): falso positivo de la sonda. El enlace `/teoria/t4-1-1` está en el índice (`nav.toc`), que en móvil vive dentro de `dialog.sheet` y se abre con el botón «Índice» (`Teoria.tsx:341`, `showModal`); `pantallas.mjs` solo abre `[aria-expanded="false"]` de header/nav, no diálogos. No hay fallo en la app. Con la sonda: a 320 la copia en el diálogo cerrado mide 0×0 y dentro del diálogo abierto es `display:block`. Con el texto del pie queda como excepción aceptada.
- Falta: cierre del bloque con e2e completo y `--anchos 375,768,1920` en todas las rutas, ver en pantalla la fila nueva de Teoría. Servidores dev: vite 5199 y API 8787 (cerrar al terminar).
- 3-12 tarde: cierre del bloque. typecheck, vitest (246) y e2e (758 verdes, 493 omitidos a propósito: varias pruebas se limitan a ciertos anchos con `test.skip`) en verde, medidos por el agente de tests. `pantallas.mjs --anchos 375,768,1920` se cae con «page.screenshot: Target page… closed» (visto en 3 tandas, sin causa); la medición a 375/768/1920 sigue PENDIENTE.
- 3-12: el usuario quiere VER los cambios antes de cualquier push: servidores vivos (después: vite 5199 + API 8787; antes = commit fd87899 en worktree `../estudio-uib-antes`, vite 5200, cerrar y `git worktree remove` al acabar) y comparativo `propuestas/repaso-lotes/index.html` (10 parejas de marcos antes/después, hecho por claude-local en 1 intento, CMP1). Sin push hasta que lo vea y lo pida.
- 3-12 tarde (usuario, mirando el comparativo): (1) `/asignatura/ce1`: en la tarjeta de cabecera, «Dominio / lo que ya sabes» llega al borde derecho; medido a 320 px: `.hero-stats` acaba en 288 y `.stat` en 300 (12 px de desbordamiento, 4 px del borde), a 375/390/402 cabe justo. (2) `/juegos`: en las tarjetas de juego, «Jugar →» toca el borde derecho; el usuario propone dos filas: primero «Jugar →» y debajo «N preguntas». Hay que arreglar ambos en lote nuevo (claude-local, dictado) y medir también a 402 px (iPhone 17 Pro = 402×874). Nota: el iframe del comparativo con barra de desplazamiento visible reduce el ancho real ~15 px.
- 3-12 tarde (lote 4, claude-local L4+L5, 1 intento cada uno, diffs revisados: +5 -4 líneas en `asignatura.css` y `juegos.css`): «Dominio» ya no desborda (a 320 px `.stat` pasaba 11,6 px del límite; ahora 0, medido a 320/375/402 en Chromium y WebKit; a <360 px las dos estadísticas van en una columna). «Jugar →» arriba y «N preguntas» debajo (solo CSS, `column-reverse`), padding de tarjeta 16 también a ≤420. Al mover el texto salió A-01 real en «Jugar» (3,5-4,45:1): `color-mix(var(--c) 60%, #000)`; `pantallas.mjs` en /juegos sin A-01. Restos de `pantallas.mjs`: R-01 del pie (excepción aceptada) y 503 de /api/cuentas + timeout de carga (iguales con el CSS original: ruido del entorno). SIN ver en pantalla por el usuario. Falta Bloque 5 (a, b, c).

## Bloque 5 · Esquema y Mapa conceptual de Teoría · decidido por el usuario 3-12-2026
Pedido del usuario (Esquema/Mapa de Teoría) y decisiones tomadas (preguntadas en el cuadro de opciones; ninguna implementada):
1. **Botones «Esquema» y «Mapa conceptual»** (móvil y escritorio): botón con borde visible, fondo suave, icono a la izquierda (Esquema = lista con sangrías; Mapa = nodos conectados), 44 px de alto, 16 px de padding lateral. En escritorio hoy no parecen botones y en hover el texto se pega al borde: el padding debe ser el mismo en reposo y en hover (solo cambia el color). En móvil falta el icono (fila `.vistas-movil`, `Teoria.tsx`).
2. **Atrás dentro de Esquema/Mapa**: hoy «← Ciències Exp. I» lleva a la asignatura. Debe volver a la teoría de la que vienes (si se entra por URL directa, a la teoría del tema); etiqueta con «Teoría»/nombre del tema, no la asignatura.
3. **Mapa conceptual**: nombres completos (hoy cortados con «…»). Escritorio: radial con nodos anchos y nombre entero. Móvil: árbol vertical, tema arriba y subtemas en tarjetas a ancho completo (nombre entero + nº de conceptos) unidas por línea. Cambio grande: comparativo antes/después hecho por claude-local antes de implementar (y recomprobar contra las bases).
4. **Volver dentro de un concepto del mapa**: hoy «→ Els grans grups d'organismes» (flecha a la derecha). Debe ser «← Volver a» (pequeño) + nombre del nodo padre debajo, mismo estilo y altura que los botones de Esquema/Mapa.
Orden propuesto: (a) botones + atrás + volver (pequeños, dictados), (b) comparativo del mapa, (c) implementar el mapa elegido. Medir también a 402 px (iPhone 17 Pro). Junto con los arreglos de «Dominio» (/asignatura/ce1, 320 px) y «Jugar →» en dos filas (/juegos).

## Bloque 5 (a) HECHO · 3-12-2026 tarde (claude-local L6a-L6c; L6t falló 4 veces por un `!` mal puesto en la prueba y lo corregí yo)
- Decidido por el usuario: «Atrás» = «← <nombre del tema>». Mi criterio añadido: si se entra desde la página de la asignatura (`?desde=asignatura`) «Atrás» vuelve a la asignatura como antes; desde Teoría (`?desde=<apartado>`) vuelve a ese apartado; por URL directa, al primer apartado del tema.
- Botones «Esquema del tema» / «Mapa conceptual» (`.vista-btn`, Teoría, índice lateral y móvil): borde 1,5px, icono (`i-esquema`, `i-mapa`), 44 px, padding 8/16 igual en reposo y hover. «Volver a» del mapa (`.es-subir`): dos líneas, mismo estilo.
- Probado: `e2e/esquema-atras.spec.ts` 6 de 6 (fallaba 6 de 6 antes); tsc limpio; `pantallas.mjs` en /teoria/t4-1-2 ya sin I-01 (quedan 503 de la API, timeout y R-01 del pie/índice: ruido o excepciones aceptadas). Sin ver por el usuario; /esquema/t4 sin medir limpio (503 de la API: reiniciar API).
- Falta: (b) comparativo del Mapa conceptual (antes/después, hecho por claude-local) y (c) implementar el elegido; medir a 402 px (`--anchos` sigue cayéndose); e2e completo al cerrar.

## Bloque 5 (b) HECHO · 3-12-2026 noche (sesión nueva con `/orquestador sigue`)
- Usuario (3-12): lote 4 y Bloque 5 (a) VISTOS y bien. Push: NO todavía.
- Propuesta del Mapa en worktree `../estudio-uib-mapa` (rama `feature/mapa-conceptual` desde 8cf9475, SIN commit), vite en :5201 (antes = :5199, HEAD actual). claude-local L7 (1 intento; diff +12 -2 `Esquema.tsx`, +17 -4 `esquema.css`, revisado): nombres enteros (sin `line-clamp`), radial ≥768 px más ancho que alto (aspect 16/10, nodos `clamp(150px,22%,210px)`, centro `clamp(160px,24%,240px)`), más de 8 hijos → nube de botones; <768 px árbol vertical (`.es-arbolmapa`/`.es-ramas`/`.es-rama`, estado `movil` con `matchMedia`).
- Comparativo: `../estudio-uib-mapa/propuestas/mapa/index.html` (claude-local L8, 1 intento; 8 marcos a 1100, 768, 390 y 320 px; servir con `python3 -m http.server 4180` desde esa carpeta). Medido `pantallas.mjs` en `/esquema/t4?vista=mapa` (:5201): sin I-01 ni A-01; quedan R-01 del pie (excepción aceptada), 503 intermitentes de `/api/cuentas` y timeout (ruido, la API responde 401 sin clave) y señal de solape con la barra inferior fija. NO visto por el usuario; sin medir a 402 px ni con subtema/apartado abiertos (hay que pulsar los nodos).
- Usuario (3-12 noche): le gusta el Mapa nuevo.

## Bloque 5 (c) HECHO · 3-12-2026 noche
- Commit `a468a7b` en la rama `feature/mapa-conceptual` (worktree `../estudio-uib-mapa`), sin push ni PR. Incluye `e2e/mapa-nombres.spec.ts` (hecha por Claude; falla 2/2 a 390 y 1280 sin el arreglo, pasa 5/5 a 320/390/768/1280/1920).
- Probado: typecheck limpio, vitest 246, e2e 772 verdes (542 omitidos a propósito), `pantallas.mjs` en `/esquema/t4?vista=mapa` a 320/402/1280: 0 I-01 y 0 A-01 (quedan R-01 del pie, excepción aceptada, y 429/503 del entorno).
- NO hecho (hacerlo en la sesión nueva, en este orden):
  1. Ver el Mapa con subtema y apartado abiertos (pulsar nodos) y con >8 hijos (nube), a 320, 402, 768 y 1280, en Chromium y WebKit, claro y oscuro, por números (solapes, desbordes, nombres enteros); arreglar lo que salga con encargos cortos a claude-local.
  2. Padding lateral de `.es-nodo` en el radial: 14 px (la sonda no lo marca); decidir con el usuario si sube a 16.
  3. `--anchos 375,768,1920` completo (se cae con «Target closed»: una ruta cada vez) y e2e completo al cerrar el bloque 5.
  4. Permiso de push del usuario → PR `feature/mapa-conceptual` → `desarrollo` (Conventional Commits, squash) y los 6 commits previos de `desarrollo`. Sin permiso, nada de push.
  5. Al acabar: cerrar vite 5199/5200/5201, `git worktree remove` de `estudio-uib-mapa` y `estudio-uib-antes`, borrar `propuestas/mapa` y `propuestas/repaso-lotes`. Ahora están vivos los tres vite (5199, 5200, 5201) y la API 8787.

## Push y PR · 4-12-2026 (autorizado por el usuario en el cuadro de opciones)
- PR #9 `feature/mapa-conceptual` → `desarrollo` (ya abierto, MERGEABLE) y PR #10 `fix/juegos-bloque-6` → `desarrollo` (https://github.com/jowy99/estudioUIB/pull/10). Squash merge, Conventional Commits.
- Conflicto previsto solo en `docs/ESTADO.md` (comprobado con `git merge-tree`): al fusionar el segundo, resolver conservando ambos.
- Los CI de los PR no mostraban comprobaciones al abrirlos (`statusCheckRollup` vacío en #9): mirarlos antes de fusionar.
- API 8787 cerrada. Sigue abierto el punto 6 (interruptor coloquial/técnico), esperando los apuntes del usuario. Worktree sobrante `/private/tmp/estudio-uib-preview` (rama `preview-cambios`): preguntar antes de quitarlo.

## Punto 6 · interruptor Coloquial / Técnico · 4-12-2026 (rama `feature/registro-coloquial-tecnico`, sale de `fix/juegos-bloque-6`; sin push)
- Hecho (claude-local L9, 1 intento, diff +11 -3 `Teoria.tsx` y +2 `teoria.css`, revisado): grupo «Registro del texto» con «Coloquial» y «Técnico» bajo la fila de meta de cada apartado; coloquial por defecto; se recuerda en `localStorage` `brot-registro`; sin versión coloquial muestra el técnico con «Todavía sin versión coloquial: se muestra la técnica.». Sustituye al botón «Más sencillo» (usaba el mismo campo `sencillo` de los bloques, que ahora es la versión coloquial).
- Probado: `e2e/registro.spec.ts` falló 6/6 antes y pasa 27/27 (todos los anchos); typecheck limpio. `pantallas.mjs` en `/teoria/t4-1-2`: 42 fallos en 7 grupos, idénticos a los del commit anterior (comparado con worktree): ninguno nuevo.
- NO probado: con un apartado que SÍ tenga bloques `sencillo` (ningún paquete los tiene todavía; se probará cuando lleguen los apuntes coloquiales). Sin ver por el usuario.
- Iconos (pedido del usuario, claude-local L10, 1 intento, +2 -2 `Teoria.tsx`, +2 `Iconos.tsx`, -1 `teoria.css`): «Coloquial» con globo (`i-coloquial`) y «Técnico» con `</>` (`i-tecnico`).
- Hallazgo arreglado: a ≤639 px `.tools` era una tira con scroll y sangrado negativo y «Concentración» se salía de la zona a 320 px; ahora salta de línea. `e2e/registro.spec.ts` «caben dentro del artículo» falló a 320 antes y pasa; `pantallas.mjs` pasa de 42 a 34 fallos y desaparecen los «se sale de la zona» (quedan timeout, 429 de la API y R-01 del pie/índice, excepciones aceptadas).
- Verificado lo que faltaba: con un apartado que SÍ tiene `sencillo` (inyectado en el fragmento compilado por la propia prueba) se ve el coloquial por defecto, Técnico enseña el original y se recuerda. typecheck, vitest 249 y e2e 1044 pasados / 0 fallos / 549 omitidos.
- Falta: los apuntes coloquiales del usuario (campo `sencillo` en cada bloque de texto) y su visto bueno del interruptor con iconos.

## PR #11 · 4-12-2026 (autorizado por el usuario)
- `feature/registro-coloquial-tecnico` subida y PR #11 abierto hacia `desarrollo` (https://github.com/jowy99/estudioUIB/pull/11), apilado sobre #10. Orden de fusión decidido: #9, #10, #11 (squash); conflicto previsto solo en `docs/ESTADO.md`.
- Servidores dev (vite 5199, API 8787) cerrados. Worktree `/private/tmp/estudio-uib-preview` se queda (4 CSS sin commit del usuario; decisión suya).
- Pendiente solo del usuario: pasar los apuntes coloquiales (campo `sencillo` por bloque de texto) y fusionar/pedirme fusionar los PR.
## Bloque 5 CERRADO · 3-12-2026 noche
- Usuario: padding lateral de los nodos del Mapa a 16 px (hecho, claude-local L9, +2 −2 en `esquema.css`, commit `bdf22a9`); pidió push y PR el mismo día.
- Probado: mapa con subtema, apartado (nube de 27 nodos) y concepto abiertos, Chromium y WebKit, claro y oscuro, a 320/375/402/768/1280/1920 px (script propio): 0 desbordes, cortados, solapes, nodos fuera ni <44 px; padding 16 (el centro lleva 14 a propósito). `pantallas.mjs` solo se pudo pasar a los anchos por defecto (sin I-01 ni A-01; 503 de la API y R-01 del pie, ruido conocido): con `--anchos` sigue cayéndose. typecheck limpio, vitest 246, e2e 772 verdes (542 omitidos a propósito).
- Sin ver por el usuario: Mapa con subtema/apartado abiertos; iPhone real.
- Queda: revisar el PR; limpieza tras fusionar (vite 5199/5200/5201, `git worktree remove` de `estudio-uib-mapa` y `estudio-uib-antes`, borrar `propuestas/mapa` y `propuestas/repaso-lotes`); pruebas con varias asignaturas (lorem ipsum); navbar/theme-color en iPhone real; privacidad de exámenes hechos.

## Coloquial del T4 y opción C · 5-12-2026 (sin push; ramas `feature/coloquial-t4` y `feature/registro-segmentado`, ambas desde `desarrollo`)
- Fusionados #9, #10 y #11 en `desarrollo` (conflictos resueltos en worktree aparte).
- `feature/registro-segmentado` (`c464424`): interruptor segmentado (opción C elegida entre A-D, mockups en `propuestas/registro/`, sin versionar) y botón de registro en la barra de lectura; a ≤480 px la barra pierde los números y «Índice». Falta el visto bueno del usuario en pantalla.
- `feature/coloquial-t4`: `scripts/aplicar-coloquial.ts` carga `fuentes/22123/T4_..._CA_colloquial.md` en `sencillo` (156/156 bloques; subapartados suman al padre y su encabezado es un bloque; repone 60 de 66 enlaces del glosario; los 6 que faltan se avisan). El registro de la IA exige misma estructura que el técnico (ver prompt dado al usuario). Para otro tema: mismo prompt y `node --experimental-strip-types scripts/aplicar-coloquial.ts <md> <ids> --escribir`.
- Probado: vitest 256, e2e completo 1050 pasados / 0 fallos tras ajustar `registro.spec.ts` y `juegos-bloque6.spec.ts`; `validar` OK. Sin ver por el usuario: el coloquial en la app.
- Abierto: «¿Por qué?» en modo coloquial, si el término solo está en el técnico, muestra el recuadro «no nombra el término»; decidir si debe cambiar a técnico. `_reescrit.md` (versión antigua) sigue en la rama. Sin push ni PR todavía.
