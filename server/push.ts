// Avisos push de Brot: cada dispositivo guarda su suscripción en el espacio de su cuenta y el servidor
// manda un aviso con varias horas por día de la semana. Sin claves VAPID (BROT_VAPID_*) todo esto queda desactivado.
import type { DatabaseSync } from 'node:sqlite';
import * as webpush from 'web-push';

/** Solo se envía a los servicios push de los navegadores: el endpoint lo da el cliente y, sin esta lista,
 *  el servidor haría peticiones a cualquier dirección que se le indicara (SSRF). */
const HOSTS_PUSH = [/^fcm\.googleapis\.com$/, /(^|\.)push\.services\.mozilla\.com$/, /(^|\.)push\.apple\.com$/, /(^|\.)notify\.windows\.com$/];
const MAX_ENDPOINT = 1000;
const MAX_SUSCRIPCIONES = 10;   // dispositivos por cuenta
const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

export interface Suscripcion { endpoint: string; p256dh: string; auth: string; horario: string; zona: string; ultimo: string | null }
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

/** Valida que `x` es un horario válido: 7 arrays de horas "HH:MM" sin repetidas, máx. 6 por día. */
export function horarioValido(x: unknown): x is string[][] {
  if (!Array.isArray(x) || x.length !== 7) return false;
  for (const dia of x) {
    if (!Array.isArray(dia)) return false;
    if (dia.length > 6) return false;
    const vistos = new Set<string>();
    for (const h of dia) {
      if (typeof h !== 'string' || !HORA.test(h)) return false;
      if (vistos.has(h)) return false;
      vistos.add(h);
    }
  }
  return true;
}

export function prepararPush(db: DatabaseSync): void {
  const info = db.prepare('PRAGMA table_info(suscripciones)').all() as unknown as { name: string }[];
  const tieneHorario = info.some(c => c.name === 'horario');
  if (!tieneHorario) {
    db.exec('DROP TABLE IF EXISTS suscripciones');
    db.exec('CREATE TABLE suscripciones (endpoint TEXT PRIMARY KEY, p256dh TEXT NOT NULL, auth TEXT NOT NULL, horario TEXT NOT NULL, zona TEXT NOT NULL, ultimo TEXT)');
  }
}

/** Valida el cuerpo de POST /api/push y lo guarda (una suscripción por endpoint; cambiar el horario la actualiza). */
export function guardar(db: DatabaseSync, b: unknown): 'ok' | 'no valida' | 'demasiadas' {
  const x = b as { endpoint?: unknown; claves?: { p256dh?: unknown; auth?: unknown }; horario?: unknown; hora?: unknown; zona?: unknown } | null;
  if (!x || !endpointValido(x.endpoint) || !clave64(x.claves?.p256dh, 200) || !clave64(x.claves?.auth, 100)
    || !horarioValido(x.horario) || typeof x.zona !== 'string' || !zonaValida(x.zona)) return 'no valida';
  const horario = JSON.stringify(x.horario!.map(dia => [...dia].sort()));
  const ya = db.prepare('SELECT 1 FROM suscripciones WHERE endpoint = ?').get(x.endpoint);
  const n = (db.prepare('SELECT COUNT(*) AS n FROM suscripciones').get() as { n: number }).n;
  if (!ya && n >= MAX_SUSCRIPCIONES) return 'demasiadas';
  db.prepare(`INSERT INTO suscripciones (endpoint, p256dh, auth, horario, zona, ultimo) VALUES (?, ?, ?, ?, ?, NULL)
    ON CONFLICT(endpoint) DO UPDATE SET p256dh = excluded.p256dh, auth = excluded.auth, horario = excluded.horario, zona = excluded.zona`)
    .run(x.endpoint, x.claves!.p256dh as string, x.claves!.auth as string, horario, x.zona);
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

const DIAS_SEMANA = new Map<string, number>([['Mon', 0], ['Tue', 1], ['Wed', 2], ['Thu', 3], ['Fri', 4], ['Sat', 5], ['Sun', 6]]);

/** Fecha, hora y día de la semana locales (AAAA-MM-DD, HH:MM, d) de un instante en una zona. */
function localEn(ms: number, zona: string): { dia: string; hm: string; d: number } {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: zona, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short' })
    .formatToParts(new Date(ms)).map(x => [x.type, x.value]));
  return { dia: `${p.year}-${p.month}-${p.day}`, hm: `${p.hour}:${p.minute}`, d: DIAS_SEMANA.get(p.weekday as string) ?? -1 };
}

/** Convierte "HH:MM" a minutos desde medianoche para comparar rangos. */
function aMinutos(hm: string): number {
  const [h = 0, m = 0] = hm.split(':').map(Number);
  return h * 60 + m;
}

/** Manda a cada suscripción de la cuenta cuyo aviso de hoy ya toca y aún no se envió. Devuelve cuántos envió. */
export async function enviarDebidos(db: DatabaseSync, enviar: Enviar, ahoraMs: number): Promise<number> {
  const subs = db.prepare('SELECT endpoint, p256dh, auth, horario, zona, ultimo FROM suscripciones').all() as unknown as Suscripcion[];
  let enviados = 0;
  for (const s of subs) {
    const { dia, hm, d } = localEn(ahoraMs, s.zona);
    if (d < 0) continue;
    const franjas: string[] = JSON.parse(s.horario);
    const delDia = franjas[d] ?? [];
    if (delDia.length === 0) continue;
    const franjasOrdenadas = [...delDia].sort();
    const franja = franjasOrdenadas.filter(f => f <= hm).pop();
    if (!franja) continue;
    if (aMinutos(hm) - aMinutos(franja) > 90) continue;
    const ultimo = s.ultimo ?? '';
    if (ultimo !== '' && ultimo >= `${dia} ${franja}`) continue;
    db.prepare('UPDATE suscripciones SET ultimo = ? WHERE endpoint = ?').run(`${dia} ${franja}`, s.endpoint);   // se marca antes: un fallo no repite el aviso cada minuto
    try { await enviar(s, avisoDe(fallados(db))); enviados++; }
    catch (e) {
      const codigo = (e as { statusCode?: number }).statusCode;
      console.error('push fallido', codigo ?? (e as Error).name);
      if (codigo === 404 || codigo === 410) baja(db, s.endpoint);
    }
  }
  return enviados;
}

/** Envío real con web-push y las claves VAPID del servidor. */
export function crearEnvio(v: { publica: string; privada: string; contacto: string }): Enviar {
  webpush.setVapidDetails(v.contacto, v.publica, v.privada);
  return async (s, a) => {
    await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(a), { TTL: 6 * 3600, urgency: 'high' });
  };
}
