# Bloque 6 · Errores y mejoras de funcionamiento (usuario, 4-12-2026)
Estado (4-12-2026, sesión 1): puntos 1, 2, 3 y 7 HECHOS y probados en la rama fix/juegos-bloque-6 (sin push, sin merge); faltan 4 y 5 (sesión 1) y 6 (sesión 2). Lista literal del usuario; cada punto se diagnostica antes de dictar (causa por números/código, prueba que falle antes).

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
- Sin hacer aún: Clasifica, Huecos, Ordena, Explica, Enlazar conservan el panel `.fb` modal (el usuario habló de «juegos, p. ej. test»: preguntar si quiere lo mismo en ellos).
- Para ejecutar `pantallas.mjs` en este repo: `PW=<carpeta con node_modules/playwright enlazado>` (el repo solo tiene `@playwright/test`).
