# Estado · estudio-uib
Actualizado: 2026-12-07 noche. El histórico detallado de relevos está en git (`git log -p docs/ESTADO.md`, antes de este commit).

## Dónde estamos
- Publicado y desplegado en producción (https://brot.joelarnaud.com): modo oscuro (#37), modo claro (#39), Mudo (#26), Encuentra la parte (#27), PDF en servidor (#29), foco bajo la barra en móvil (#45). `main` = 5e14402, «Desplegar» en verde.
- Sin issues abiertos. `retries: 1` en CI ya existía (#31). Dependabot (npm + Actions, semanal, hacia `desarrollo`) en la rama local `chore/dependabot` (662980d), sin subir.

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
- `.datos-dev` con cuentas basura de pasadas antiguas (sin borrar).

## Cómo se comprueba (ruido conocido)
- `pantallas.mjs` con `PW=node_modules/.pnpm/playwright@1.65.0/node_modules` y rutas como array; servidores vite 5199 y `pnpm api` 8787.
- Ruido aceptado: R-01 en `/jugar` y `/examen` (preguntas al azar), pie solo de escritorio (`pantallas.excepciones.json`), `networkidle` agota 30 s en Chromium. No usar `--zona body` (~300 falsos por elementos fijos y carruseles).
- Reglas de diseño: `docs/diseno/dark-mode.md` y `docs/diseno/light-mode.md`.
- e2e completo en CI tarda ~10 min.

## Siguiente paso
Sin tarea abierta. Opciones: coloquial de otro tema (cuando el usuario pase el .md), subir `chore/dependabot` y abrir PR, privacidad de exámenes hechos.
