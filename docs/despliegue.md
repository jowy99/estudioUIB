# Despliegue de Brot

Sigue las convenciones del servidor propio (contenedor Debian con nginx y un túnel de Cloudflare hacia `localhost:80`). Los datos concretos de acceso, el dominio y la configuración de nginx no están en este repositorio público.

## Piezas
- **Web**: `pnpm build` → `dist/` estático servido por nginx (PWA).
- **API**: `server/api.ts` (Node 24+, `node:http` y `node:sqlite`; `playwright-core` solo para `POST /api/pdf`, ver `docs/servidor-pdf.md`). Escucha en `127.0.0.1:8788` (`PORT`; el 8787 lo usa otra app del servidor).
  - **Una clave por persona**: `BROT_CLAVES=nombre:clave,nombre:clave` y `BROT_DATOS=/srv/datos/brot`. Cada nombre tiene `BROT_DATOS/<nombre>/brot.sqlite` y sus `copias/`, y cada clave solo ve y escribe lo suyo. Sin `BROT_CLAVES`, se usa el modo antiguo de un solo espacio (`BROT_CLAVE`, `BROT_DB`, `BROT_COPIAS`).
  - Claves de 8 caracteres o más (antes 16): compensado con un bloqueo de 15 min por IP tras 10 fallos seguidos.
  - `BROT_ALTA=1` (opcional, desactivado por defecto): activa `POST /api/cuentas` para que cualquier dispositivo nuevo se cree su propio nombre+clave, sin que el admin la genere a mano. Se guardan en `BROT_DATOS/cuentas.json`. Pensado para un grupo cerrado (p. ej. compañeros de clase con el enlace); no lo actives en un despliegue realmente público sin pensarlo.
  - Cualquiera con su propia clave puede borrar TODO su historial (servidor y su dispositivo) con `POST /api/reiniciar`, desde Ajustes → «Borrar todo mi historial». Es la única excepción a que los eventos nunca se borran, y solo afecta a su propia cuenta.
  - Eventos de solo añadir (`POST/GET /api/eventos`), ajustes `examenes` y `objetivo-dias` (gana el más reciente).
  - Límite de 60 escrituras por minuto e IP (la que anuncia nginx en `X-Brot-IP`; solo se cree si la conexión llega de la propia máquina, y una IPv6 cuenta por su bloque /64), cuerpo ≤ 2 MB, cabecera `x-robots-tag: noindex`.
  - Copia diaria con `VACUUM INTO` en `BROT_COPIAS`, rotación a 30 días.
  - Turnstile: si existe `TURNSTILE_SECRET`, las escrituras exigen el token. **Falta** el widget invisible en el cliente (necesita la clave de sitio de Cloudflare): hasta entonces, no definir la variable.

## Ramas y despliegue automático
- `desarrollo`: aquí se sube cada cambio revisado. GitHub pasa tipos, pruebas y build (`.github/workflows/comprobar.yml`).
- `main`: lo publicado. Se actualiza con un pull request desde `desarrollo`; al entrar en `main`, el runner del servidor (etiqueta `brot`) construye y ejecuta `sudo -n /usr/local/bin/deploy-web brot <carpeta>` (`.github/workflows/desplegar.yml`).
- El runner solo se usa con `push` a `main`: el repositorio es público y un pull request de un fork nunca debe ejecutarse en el servidor. En GitHub → Settings → Actions → «Fork pull request workflows», exigir aprobación para todos los colaboradores externos.
- `sudoers` del usuario del runner: solo `NOPASSWD: /usr/local/bin/deploy-web brot *`.

- La web ya no lleva scripts inline (el tema se fija desde `/tema.js`), así que la CSP de nginx es `script-src 'self'` sin hash. Si el servidor aún tiene el hash antiguo en `brot-seguridad.conf`, conviene quitarlo.

## Pasos en el servidor (los ejecutas tú con `sudo`)
1. `/etc/apps/brot.env`: `BROT_CLAVES=persona1:<openssl rand -base64 32>,persona2:<openssl rand -base64 32>` (obligatoria: sin ella la API no arranca), `PORT=8788`, `BROT_DATOS=/srv/datos/brot`.
2. `web-brot.service` (systemd): `ExecStart=/usr/bin/node /srv/web/brot/server/api.ts`, `EnvironmentFile=/etc/apps/brot.env`, usuario sin privilegios, `Restart=on-failure`.
3. `/etc/nginx/conf.d/brot.conf` (ejemplo completo en `docs/nginx/brot.conf.ejemplo` y `docs/nginx/brot-seguridad.conf`): `listen 80;` y `listen [::]:80;` como las demás webs del servidor, con `allow 127.0.0.1; allow ::1; deny all;` (solo el túnel entra; desde la LAN da 403). No uses `listen 127.0.0.1:80`: si el nginx sirve más webs, Brot se quedaría con su tráfico. Además, `root` en el `dist/` publicado, `try_files $uri /index.html;`, `location /api/` hacia `http://127.0.0.1:8788` con `proxy_set_header X-Brot-IP $http_cf_connecting_ip;`, cabeceras de seguridad (`nosniff`, `Referrer-Policy`, CSP) y `Cache-Control: no-cache` para `index.html`, `sw.js` y `manifest.webmanifest`. `robots.txt` con `Disallow: /`.
4. Cloudflare Zero Trust: el túnel del dominio de Brot apunta a `http://localhost:80`. Reglas en Cloudflare: Rate Limiting para `/api/cuentas` y `/api/enlace/canjear`, Cache Rule «Bypass» para `/api/*`, `/`, `index.html`, `sw.js` y `manifest.webmanifest`, «Always Use HTTPS» y HSTS.
5. `/srv/web/brot` es un clon de `main` (usuario `apps`). `sudo deploy-web brot` hace `git pull`, `pnpm install`, `pnpm build` y reinicia `web-brot`. El script es común a todas las webs: el runner le pasa la carpeta, pero `deploy-web` la ignora y despliega desde git.
6. Runner: usuario `runner-brot` (sin login) en `/opt/runner-brot`, registrado solo en este repositorio con la etiqueta `brot`. Su sudoers es `/etc/sudoers.d/runner-brot`.
7. Avisos push (opcional; sin las tres variables quedan desactivados): añade a `/etc/apps/brot.env` `BROT_VAPID_PUBLICA`, `BROT_VAPID_PRIVADA` y `BROT_VAPID_CONTACTO` (un `mailto:` o una URL `https://`). El par se genera una vez con `pnpm exec web-push generate-vapid-keys --json`; la privada nunca va al repo y, si se cambia el par, cada persona tiene que reactivar los avisos. Después, `sudo systemctl restart web-brot`; el log debe decir «Avisos push activados».

## Probado en local
`pnpm test` incluye `server/api.test.ts`: dos dispositivos con bases locales separadas, uno sin conexión, sin duplicados; ajustes con «gana el más reciente»; validación, límite de escrituras y rotación de copias.
