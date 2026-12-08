# Estado · estudio-uib
Actualizado: 2026-12-08 tarde. El histórico detallado de relevos está en git (`git log -p docs/ESTADO.md`).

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

## Siguiente paso
- Ver el Mudo nuevo en pantalla (móvil y escritorio, claro y oscuro) y decidir el siguiente bloque.
- Lección anotada el 8-12 en `encargo-local.md`: e2e en encargos de pocas líneas (agotan los 80 turnos de local).
- `.datos-dev` limpiado el 8-12 (queda la única cuenta con datos).
