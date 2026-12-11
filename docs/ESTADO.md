# Estado · estudio-uib
Actualizado: 2026-12-09. El histórico detallado de relevos está en git (`git log -p docs/ESTADO.md`).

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
