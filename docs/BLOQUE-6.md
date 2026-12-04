# Bloque 6 · Errores y mejoras de funcionamiento (usuario, 4-12-2026)
Estado (4-12-2026, sesión 1): puntos 1, 2, 3 y 7 HECHOS, probados y commiteados en la rama fix/juegos-bloque-6 (3 commits, sin push, sin merge); faltan 4 y 5 (sesión 1) y 6 (sesión 2). Lista literal del usuario; cada punto se diagnostica antes de dictar (causa por números/código, prueba que falle antes).

1. Juegos con el interruptor de definiciones: si lo activa y responde, al pasar a la siguiente pregunta las definiciones siguen activas. Debe reiniciarse a apagado en cada pregunta.
2. Juegos (p. ej. test): no da tiempo a ver cuál era la respuesta correcta tras responder.
3. Juegos (p. ej. test): no se puede volver a una pregunta anterior.
4. Juego «encontrar la parte»: roto. No hay preguntas ni respuestas; el botón «nombres» incumple la UX y no funciona.
5. Dibujo mudo: números demasiado grandes, no se distingue adónde señalan; en móvil, al ir poniendo nombres todo se solapa.
6. Teoría demasiado técnica. El usuario dará los apuntes coloquiales y los técnicos son los actuales (tema 4). Botón para cambiar entre «técnico» y «coloquial»; por defecto coloquial.
7. Ventana emergente de los juegos con enlace a la teoría: lleva a la teoría pero no marca el sitio; debe saltar al fragmento exacto y resaltarlo claramente.

Decisiones tomadas por el usuario (4-12-2026, cuadro de opciones):
- Puntos 2 y 3: tras responder se queda marcada la correcta (verde) y la suya (roja) hasta pulsar «Siguiente →»; «← Anterior» abre la pregunta anterior ya respondida, solo para verla. Sin avance automático.
- Punto 6: interruptor «Coloquial / Técnico» arriba de cada tema en Teoría, coloquial por defecto, se recuerda. Si un tema no tiene versión coloquial, muestra el técnico con aviso «todavía sin versión coloquial». Se prepara ya; el usuario pasa los apuntes después.
- Orden: sesión 1 = puntos 1, 2, 3, 7 y luego 4 y 5; sesión 2 = punto 6. Empezar en sesión nueva con `/orquestador sigue`. Permiso dado para ~2 sesiones, sin subagentes salvo medir.
- Siguen pidiendo permiso: merge del PR #9 (bloqueado por permisos), limpieza del bloque 5 y cualquier push.
Dependencia: el punto 6 necesita los apuntes coloquiales del usuario.
Antes de empezar: el usuario dice que el bloque 5 lo mirará cuando esté en funcionamiento (merge del PR #9 pendiente de permiso).


## Sesión 1 · diagnóstico y decisiones (4-12-2026)
- Punto 1: `defs` se guardaba en localStorage y no se reiniciaba (Partida y Clasifica). Ahora empieza apagado en cada pregunta.
- Punto 2: causa medida (Chromium y WebKit, 320/390/1280): el panel `.fb` era una capa a pantalla completa con fondo oscuro que tapaba las opciones. Decisión del usuario (opción B): la corrección es una tarjeta `.corr` bajo las opciones y barra fija `.gnav` con «← Anterior» y «Siguiente →». Solo en Partida (test, V/F, repaso); contrarreloj no cambia.
- Punto 3: `elegidas[]` por pregunta; «← Anterior» abre la anterior ya respondida, solo lectura.
- Punto 7: decisión del usuario: salta al PÁRRAFO del término (`?resaltar=<término>&c=<id>`), lo resalta 6 s (`.frag-resaltado`); si no hay fragmento, aviso. Antes fallaba en 2 de 4 casos (acentos con índices NFD, primera aparición cualquiera).
- Pruebas: `e2e/juegos-bloque6.spec.ts` (4 pruebas, rojas antes y verdes después).
- Clasifica y Huecos: medido que la capa tapaba todo (6/6 y 4/4 elementos); ahora tarjeta `.corr` bajo los elementos y barra `.gnav` solo con «Siguiente →» (sin «Anterior»). Ordenar no tiene actividades: no se pudo medir ni tocar. Explica/Enlazar no usan el panel `.fb`.
- Para ejecutar `pantallas.mjs` en este repo: `PW=<carpeta con node_modules/playwright enlazado>` (el repo solo tiene `@playwright/test`).

## Pendiente para la próxima sesión (pedido por el usuario, 4-12-2026)
Abrir con `/orquestador sigue`. Hacer, en este orden, además de los puntos 4, 5 (y 6 en la sesión 2):
1. **Sin verificar de la sesión 1**:
   - `pantallas.mjs` en `/jugar` (test, Clasifica, Huecos): R-01 da falsos positivos porque preguntas y orden de opciones son aleatorios en cada carga. Solo se pudo pasar en `/jugar?tipo=vf&ids=t8-vf1` (1 fallo: R-01 a 320 px «estudio de 3.º geip · uib», que ya existía en `/juegos`; falla en TODA la app, por revisar aparte).
   - Ordenar: sin actividades, no medido (si se añade contenido, medir que la corrección no tapa nada).
   - Nada visto en pantalla por el usuario: preparar lo que deba mirar (corrección bajo las opciones, «Anterior», salto al fragmento en Teoría).
   - Cierre de bloque visual: `--anchos 375,768,1920`, claro y oscuro, también en Teoría con `?resaltar=…&c=…`.
2. **Decisión pendiente**: ¿añadir un parámetro para fijar la semilla del orden (preguntas y opciones) en `/jugar`, solo para pruebas, de modo que `pantallas.mjs` pueda pasar R-01 en test, Clasifica y Huecos? Preguntarlo en el cuadro de opciones.
3. **Entorno**: la API de desarrollo se arrancó con datos vacíos (`BROT_DATOS=<scratchpad>/datos-api`) porque `.datos-dev` llegó al límite de 2000 espacios (cada pasada de pruebas crea uno). Reiniciarla con `pnpm api` para volver a `.datos-dev` y decidir con el usuario si se limpia `.datos-dev` (no se ha borrado nada). Las pruebas deberían usar una carpeta de datos propia.
4. Siguen pidiendo permiso: merge del PR #9, limpieza del bloque 5 y cualquier push (la rama fix/juegos-bloque-6 sale de `desarrollo`; PR a `desarrollo` cuando el usuario lo pida).

## Sesión 2 · 4-12-2026 (`/orquestador sigue`)
- Decidido por el usuario: `?semilla=N` en `/jugar` (sí); pruebas con carpeta de datos propia, sin tocar `.datos-dev` (sin hacer aún: reiniciar la API con `pnpm api`); punto 4: quiere ver un antes y un después en un HTML comparativo antes de decidir.
- HECHO y commiteado (9d437c5, claude-local L9, 1 intento, diff +40 −8 revisado): `azarDe(q)` en `src/estudio/juego.ts`, usado en Partida, Clasifica y Huecos. Probado: `tsc` y `vitest` (3 pruebas nuevas) en verde; en la app, con `semilla=3` dos cargas dan el mismo texto y sin ella no (test, huecos, clasificar). La prueba unitaria no se vio fallar antes (importa una función que no existía).
- Punto 4, diagnóstico medido (Chromium, 390 px, cel-animal): la partida arranca («Toca: Aparell de Golgi · 1 de 12»), pero «Nombres» no hace nada en juego (`Diagrama.tsx`: las etiquetas solo se pintan con `!jugando`), los chips están ocultos (`diagrama.css:134`) y la pregunta es una línea de texto de 17 px. Cuidado al implementar: las clases `.ok` y `.mal` ya existen dentro de `@scope (.diagrama)` (`diagrama.css:156-162`: drop-shadow y opacity .5) y se aplican a cualquier elemento con ese nombre; la tarjeta propuesta usa `.acierto` y `.fallo`.
- Comparativo hecho por claude-local (L10 intento 2 y L11): `propuestas/parte/index.html` (4 marcos a 390 px y 2 a 1100 px), con `antes.html`, `despues.html`, `despues-ok.html`, `despues-mal.html`; el CSS propuesto está en el `<style>` de `despues*.html`. Servir desde la raíz con el vite 5199 (`http://localhost:5199/propuestas/parte/index.html`; con `python3 -m http.server` faltan las fuentes). `pantallas.mjs` sobre las 4 páginas: sin fallos (antes del cambio de clases, A-01 3,17:1 en `despues-mal`). NO visto por el usuario; solo claro (oscuro lo mide `pantallas.mjs`, no se enseña).
- Falta, en este orden: (1) el usuario mira el comparativo y decide; (2) implementar el elegido en `Diagrama.tsx`/`diagrama.css` (quitar «Nombres» en juego, tarjeta con progreso, mensaje acierto/fallo) con prueba e2e que falle antes; (3) punto 5 (Mudo: números grandes y solape en móvil); (4) reiniciar la API con `pnpm api` y que las pruebas usen carpeta de datos propia; (5) lo de «Pendiente para la próxima sesión» que siga abierto (cierre visual `--anchos 375,768,1920`, Teoría con `?resaltar=`); (6) punto 6 (coloquial/técnico) en otra sesión.
- 4-12 (después): decidido por el usuario: al acertar, el nombre se queda en una lista «Encontradas» bajo el dibujo (no etiqueta sobre el dibujo). Añadida al comparativo (L12, 1 intento; `pantallas.mjs` sin fallos en las 3 páginas «después»). Sigue sin verlo el usuario. Punto 5 (Mudo), para la siguiente sesión.
