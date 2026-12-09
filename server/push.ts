// Avisos push de Brot: cada dispositivo guarda su suscripción en el espacio de su cuenta y el servidor
// manda un aviso diario a la hora que eligió. Sin claves VAPID (BROT_VAPID_*) todo esto queda desactivado.
import type { DatabaseSync } from 'node:sqlite';
import webpush from 'web-push';

/** Solo se envía a los servicios push de los navegadores: el endpoint lo da el cliente y, sin esta lista,
 *  el servidor haría peticiones a cualquier dirección que se le indicara (SSRF). */
const HOSTS_PUSH = [/^fcm\.googleapis\.com$/, /(^|\.)push\.services\.mozilla\.com$/, /(^|\.)push\.apple\.com$/, /(^|\.)notify\.windows\.com$/];
const MAX_ENDPOINT = 1000;
const MAX_SUSCRIPCIONES = 10;   // dispositivos por cuenta
const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

export interface Suscripcion { endpoint: string; p256dh: string; auth: string; hora: string; zona: string; ultimo: string | null }
export interface Aviso { titulo: string; cuerpo: string; url: string }
/** Manda un aviso; si el servicio push dice que la suscripción ya no existe, debe lanzar un error con `statusCode` 404 o 410. */
export type Enviar = (s: Pick<Suscripcion, 'endpoint' | 'p256dh' | 'auth'>, aviso: Aviso) => Promise<void>;

export function endpointValido(e: unknown): e is string {
  if (typeof e !== 'string' || e.length > MAX_ENDPOINT) return false;
  let u: URL;
  try { u = new URL(e); } catch { return false; }
  return u.protocol === 'https:' && !u.username && !u.password && !u.port && HOSTS_PUSH.some(h => h.test(u.hostname));
}

export function zonaValida(z: unknown): z is string {
  if (typeof z !== 'string' || z.length > 64) return false;
  try { new Intl.DateTimeFormat('es', { timeZone: z }); return true; } catch { return false; }
}

const clave64 = (x: unknown, max: number): x is string => typeof x === 'string' && x.length >= 8 && x.length <= max && /^[A-Za-z0-9_-]+=*$/.test(x);

export function prepararPush(db: DatabaseSync): void {
  db.exec('CREATE TABLE IF NOT EXISTS suscripciones (endpoint TEXT PRIMARY KEY, p256dh TEXT NOT NULL, auth TEXT NOT NULL, hora TEXT NOT NULL, zona TEXT NOT NULL, ultimo TEXT)');
}

/** Valida el cuerpo de POST /api/push y lo guarda (una suscripción por endpoint; cambiar la hora la actualiza). */
export function guardar(db: DatabaseSync, b: unknown): 'ok' | 'no valida' | 'demasiadas' {
  const x = b as { endpoint?: unknown; claves?: { p256dh?: unknown; auth?: unknown }; hora?: unknown; zona?: unknown } | null;
  if (!x || !endpointValido(x.endpoint) || !clave64(x.claves?.p256dh, 200) || !clave64(x.claves?.auth, 100)
    || typeof x.hora !== 'string' || !HORA.test(x.hora) || !zonaValida(x.zona)) return 'no valida';
  const ya = db.prepare('SELECT 1 FROM suscripciones WHERE endpoint = ?').get(x.endpoint);
  const n = (db.prepare('SELECT COUNT(*) AS n FROM suscripciones').get() as { n: number }).n;
  if (!ya && n >= MAX_SUSCRIPCIONES) return 'demasiadas';
  db.prepare(`INSERT INTO suscripciones (endpoint, p256dh, auth, hora, zona, ultimo) VALUES (?, ?, ?, ?, ?, NULL)
    ON CONFLICT(endpoint) DO UPDATE SET p256dh = excluded.p256dh, auth = excluded.auth, hora = excluded.hora, zona = excluded.zona`)
    .run(x.endpoint, x.claves!.p256dh as string, x.claves!.auth as string, x.hora, x.zona);
  return 'ok';
}

export function baja(db: DatabaseSync, endpoint: unknown): boolean {
  return typeof endpoint === 'string' && Number(db.prepare('DELETE FROM suscripciones WHERE endpoint = ?').run(endpoint).changes) > 0;
}

/** Preguntas cuya última respuesta registrada fue un fallo (misma regla que `historial` del cliente). */
export function fallados(db: DatabaseSync): number {
  const r = db.prepare(`SELECT COUNT(*) AS n FROM (
      SELECT json_extract(datos, '$.actividad') AS a, json_extract(datos, '$.acierto') AS ok, MAX(fecha)
      FROM eventos WHERE tipo = 'respuesta' AND json_type(datos, '$.actividad') = 'text' GROUP BY a)
    WHERE ok IS NOT 1`).get() as { n: number };
  return r.n;
}

export function avisoDe(n: number): Aviso {
  return n > 0
    ? { titulo: 'Toca repasar', cuerpo: n === 1 ? 'Tienes 1 pregunta fallada para repasar.' : `Tienes ${n} preguntas falladas para repasar.`, url: '/' }
    : { titulo: 'Brot', cuerpo: 'Hoy toca estudiar un rato.', url: '/' };
}

/** Fecha y hora locales (AAAA-MM-DD, HH:MM) de un instante en una zona. */
function localEn(ms: number, zona: string): { dia: string; hm: string } {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: zona, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
    .formatToParts(new Date(ms)).map(x => [x.type, x.value]));
  return { dia: `${p.year}-${p.month}-${p.day}`, hm: `${p.hour}:${p.minute}` };
}

/** Manda a cada suscripción de la cuenta cuyo aviso de hoy ya toca y aún no se envió. Devuelve cuántos envió. */
export async function enviarDebidos(db: DatabaseSync, enviar: Enviar, ahoraMs: number): Promise<number> {
  const subs = db.prepare('SELECT endpoint, p256dh, auth, hora, zona, ultimo FROM suscripciones').all() as unknown as Suscripcion[];
  let enviados = 0;
  for (const s of subs) {
    const { dia, hm } = localEn(ahoraMs, s.zona);
    if (hm < s.hora || s.ultimo === dia) continue;
    db.prepare('UPDATE suscripciones SET ultimo = ? WHERE endpoint = ?').run(dia, s.endpoint);   // se marca antes: un fallo no repite el aviso cada minuto
    try { await enviar(s, avisoDe(fallados(db))); enviados++; }
    catch (e) { if ([404, 410].includes((e as { statusCode?: number }).statusCode ?? 0)) baja(db, s.endpoint); }
  }
  return enviados;
}

/** Envío real con web-push y las claves VAPID del servidor. */
export function crearEnvio(v: { publica: string; privada: string; contacto: string }): Enviar {
  webpush.setVapidDetails(v.contacto, v.publica, v.privada);
  return async (s, a) => {
    await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(a), { TTL: 6 * 3600 });
  };
}
