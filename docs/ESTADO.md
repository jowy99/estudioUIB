# Estado · Correcciones UI/UX (lista del usuario, 2-12-2026)
Actualizado: 2026-12-03 · lotes 2 y 3 del repaso commiteados (sin push)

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
- Falta: R-01 de «/teoria/t4-1-1» (enlace a 320px, sin investigar), cierre del bloque con e2e completo y `--anchos 375,768,1920` en todas las rutas, ver en pantalla la fila nueva de Teoría. Servidores dev: vite 5199 y API 8787 (cerrar al terminar).
