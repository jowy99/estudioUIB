# Despliegue de Brot

Sigue las convenciones de `/srv/README.md` del servidor (fase 0, §11).

## Piezas
- **Web**: `pnpm build` → `dist/` estático servido por nginx (PWA).
- **API**: `server/api.ts` (Node 24+, solo `node:http` y `node:sqlite`, sin dependencias). Escucha en `127.0.0.1:8787`.
  - Eventos de solo añadir (`POST/GET /api/eventos`), ajustes `examenes` y `objetivo-dias` (gana el más reciente).
  - Límite de 60 escrituras por minuto e IP (`cf-connecting-ip`), cuerpo ≤ 2 MB, cabecera `x-robots-tag: noindex`.
  - Copia diaria con `VACUUM INTO` en `BROT_COPIAS`, rotación a 30 días.
  - Turnstile: si existe `TURNSTILE_SECRET`, las escrituras exigen el token. **Falta** el widget invisible en el cliente (necesita la clave de sitio de Cloudflare): hasta entonces, no definir la variable.

## Ramas y despliegue automático
- `desarrollo`: aquí se sube cada cambio revisado. GitHub pasa tipos, pruebas y build (`.github/workflows/comprobar.yml`).
- `main`: lo publicado. Se actualiza con un pull request desde `desarrollo`; al entrar en `main`, el runner del servidor (etiqueta `brot`) construye y ejecuta `sudo -n /usr/local/bin/deploy-web brot <carpeta>` (`.github/workflows/desplegar.yml`).
- El runner solo se usa con `push` a `main`: el repositorio es público y un pull request de un fork nunca debe ejecutarse en el servidor. En GitHub → Settings → Actions → «Fork pull request workflows», exigir aprobación para todos los colaboradores externos.
- `sudoers` del usuario del runner: solo `NOPASSWD: /usr/local/bin/deploy-web brot *`.

## Pasos en el servidor (los ejecutas tú con `sudo`)
1. `/etc/apps/brot.env`: `BROT_CLAVE=<openssl rand -base64 32>` (obligatoria: sin ella la API no arranca), `PORT=8787`, `BROT_DB=/srv/datos/brot/brot.sqlite`, `BROT_COPIAS=/srv/datos/brot/copias`.
2. `web-brot.service` (systemd): `ExecStart=/usr/bin/node /srv/web/brot/server/api.ts`, `EnvironmentFile=/etc/apps/brot.env`, usuario sin privilegios, `Restart=on-failure`.
3. `/etc/nginx/conf.d/brot.conf`: `root /srv/web/brot/dist;` `try_files $uri /index.html;` `location /api/ { proxy_pass http://127.0.0.1:8787; }` y `add_header X-Robots-Tag noindex;`. `robots.txt` con `Disallow: /`.
4. Cloudflare Zero Trust: nombre `brot-pruebas.<dominio>` primero; producción después.
5. `sudo deploy-web brot`.

## Probado en local
`pnpm test` incluye `server/api.test.ts`: dos dispositivos con bases locales separadas, uno sin conexión, sin duplicados; ajustes con «gana el más reciente»; validación, límite de escrituras y rotación de copias.
