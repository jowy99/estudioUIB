# Servidor · PDF del resumen (#29)

Guion para la sesión de Claude Code que se abre **en el servidor**. Se ejecuta en orden; cada paso tiene su comprobación. Si una comprobación falla, para y avisa: no improvises cambios fuera de esta lista.

## Antes de empezar (lee, no cambies)
- Contexto: `docs/despliegue.md`. La API es `web-brot.service` (systemd), código en `/srv/web/brot` (clon de `main`, usuario `apps`), entorno en `/etc/apps/brot.env`, puerto 8788.
- `POST /api/pdf` lanza Chromium con `playwright-core` (dependencia de producción) **con sandbox** (`chromiumSandbox: true`). Sin Chromium, o si el sandbox no puede arrancar, responde 503.
- Prohibido: tocar nginx, Cloudflare, otras webs u otros servicios del servidor, `deploy-web`, sudoers o el runner; borrar datos de `/srv/datos/brot`; mostrar en pantalla el contenido de `brot.env` (lleva claves).

## 1. Estado actual (solo lectura)
```sh
systemctl show web-brot -p User -p Group -p NoNewPrivileges -p ProtectHome -p PrivateTmp -p RestrictNamespaces
grep -n 'playwright-core' /srv/web/brot/package.json || echo "aún sin #29 en main"
cat /etc/os-release | head -3; uname -r
sysctl kernel.unprivileged_userns_clone kernel.apparmor_restrict_unprivileged_userns 2>/dev/null
```
Comprueba: `User=` NO es `root` (si lo es, paso 2). Anota los valores de `RestrictNamespaces` y de los dos `sysctl`: deciden el paso 4.

## 2. Usuario sin privilegios (solo si `User=` es root o está vacío)
Crear `brot-api` (sistema, sin login), dueño de `/srv/datos/brot`, con lectura de `/srv/web/brot`. Añadir `User=brot-api` y `Group=brot-api` con `sudo systemctl edit web-brot` (drop-in, no edites la unidad original). **Pide confirmación al usuario antes de este paso**: cambia los permisos de los datos.

## 3. Chromium y sus librerías
En una carpeta común (no en la caché del usuario `apps`, que el servicio no lee):
```sh
sudo mkdir -p /opt/brot-chromium
cd /srv/web/brot && sudo PLAYWRIGHT_BROWSERS_PATH=/opt/brot-chromium npx playwright-core install --with-deps chromium
sudo chmod -R a+rX /opt/brot-chromium
```
Si `npx playwright-core` no existe aún (paso 1 dijo «aún sin #29 en main»), usa la misma versión que el lockfile del PR (`playwright-core@1.65.0`): `npx -y playwright-core@1.65.0 install --with-deps chromium`.
Añade a `/etc/apps/brot.env` (con `sudo tee -a`, sin imprimir el archivo): `PLAYWRIGHT_BROWSERS_PATH=/opt/brot-chromium`.

## 4. Que el sandbox pueda arrancar
Prueba como el usuario del servicio (`<usuario>` = el `User=` del paso 1 o `brot-api`):
```sh
sudo -u <usuario> env PLAYWRIGHT_BROWSERS_PATH=/opt/brot-chromium node -e "require('/srv/web/brot/node_modules/playwright-core').chromium.launch({chromiumSandbox:true}).then(b=>{console.log('SANDBOX OK');return b.close()}).catch(e=>{console.error('FALLA',e.message);process.exit(1)})"
```
- `SANDBOX OK` → sigue.
- `FALLA` con «No usable sandbox» / «user namespaces»: en Ubuntu 23.10+ es AppArmor (`apparmor_restrict_unprivileged_userns=1`). Arreglo acotado (NO desactivar el sysctl para todo el sistema): perfil AppArmor solo para el binario `chrome` de `/opt/brot-chromium` con `userns,`. **Pide confirmación al usuario** con el perfil escrito antes de cargarlo.
- Si `RestrictNamespaces=yes` en el servicio, la prueba manual pasará pero el servicio no: añade `RestrictNamespaces=user` (drop-in) solo si existe.
- Nunca quites el sandbox del código para salir del paso.

## 5. Desplegar y reiniciar
Solo cuando #42 esté en `main` (lo despliega el runner con `deploy-web`). Después: `sudo systemctl restart web-brot && systemctl is-active web-brot`.

## 6. Comprobación final
```sh
CLAVE=... # una clave de prueba de BROT_CLAVES; pídesela al usuario, no la leas del archivo en pantalla
curl -s -o /tmp/p.pdf -w '%{http_code} %{content_type}\n' -X POST http://127.0.0.1:8788/api/pdf \
  -H 'content-type: application/json' -H "x-brot-clave: $CLAVE" \
  -d '{"resumen":[{"id":"t1","titulo":"Prueba","asignatura":"Brot","apartados":[{"id":"a","titulo":"A","subrayados":["hola"],"nota":""}]}]}'
head -c 5 /tmp/p.pdf; rm /tmp/p.pdf
journalctl -u web-brot -n 20 --no-pager
```
Hecho = `200 application/pdf`, el archivo empieza por `%PDF-` y el registro no muestra errores de Chromium. Sin clave debe dar 401. Después, el usuario lo prueba desde el iPhone (Apuntes → Mi resumen → «Guardar en PDF»).

## Informe al terminar (5 líneas)
Qué se cambió (archivos y drop-ins), salida de las comprobaciones 4 y 6, lo que quedó sin hacer y lo que necesita decisión del usuario.
