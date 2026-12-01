// API de sincronización de Brot: un único espacio de datos, sin cuentas (decisión de fase 0, §9).
// Solo Node (node:http + node:sqlite), sin dependencias. Los eventos son de solo añadir: nunca se borran.
// Variables: PORT (8787), BROT_DB (./brot.sqlite), BROT_COPIAS (carpeta de copias diarias, opcional),
// TURNSTILE_SECRET (si existe, las escrituras exigen la cabecera cf-turnstile-response válida).
import { createHash, timingSafeEqual } from 'node:crypto';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

export const LIMITE_ESCRITURAS = 60;          // por minuto e IP
const MAX_CUERPO = 2_000_000;                 // 2 MB por petición
const MAX_EVENTOS = 2000;                     // por petición
const DIAS_COPIA = 30;
const AJUSTES = new Set(['examenes', 'objetivo-dias', 'descanso-dias']);   // ajustes que viajan entre dispositivos
const TIPOS = new Set(['apartado-leido', 'respuesta', 'subrayado', 'nota', 'marca', 'sesion']);

export function abrir(ruta: string): DatabaseSync {
  const db = new DatabaseSync(ruta);
  db.exec(`PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS eventos (seq INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT NOT NULL UNIQUE, tipo TEXT NOT NULL, fecha TEXT NOT NULL, dispositivo TEXT NOT NULL, datos TEXT NOT NULL, recibido TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS ajustes (clave TEXT PRIMARY KEY, valor TEXT NOT NULL, fecha TEXT NOT NULL);`);
  return db;
}

interface EventoIn { id: string; tipo: string; fecha: string; dispositivo: string; datos: Record<string, unknown> }
const esEvento = (e: unknown): e is EventoIn => {
  const x = e as EventoIn;
  return !!x && typeof x.id === 'string' && x.id.length <= 64 && TIPOS.has(x.tipo) && typeof x.fecha === 'string' && !Number.isNaN(Date.parse(x.fecha))
    && typeof x.dispositivo === 'string' && x.dispositivo.length <= 64 && !!x.datos && typeof x.datos === 'object' && !Array.isArray(x.datos);
};

/** Copia diaria con VACUUM INTO y rotación (se queda con las de los últimos 30 días). */
export function copiar(db: DatabaseSync, carpeta: string, hoy = new Date()): string {
  mkdirSync(carpeta, { recursive: true });
  const nombre = `brot-${hoy.toISOString().slice(0, 10)}.sqlite`;
  const destino = join(carpeta, nombre);
  if (!readdirSync(carpeta).includes(nombre)) db.exec(`VACUUM INTO '${destino.replace(/'/g, "''")}'`);
  const copias = readdirSync(carpeta).filter(f => /^brot-\d{4}-\d{2}-\d{2}\.sqlite$/.test(f)).sort();
  for (const f of copias.slice(0, Math.max(0, copias.length - DIAS_COPIA))) rmSync(join(carpeta, f));
  return destino;
}

async function cuerpo(req: IncomingMessage): Promise<unknown> {
  let n = 0; const trozos: Buffer[] = [];
  for await (const t of req) { n += (t as Buffer).length; if (n > MAX_CUERPO) throw new Error('grande'); trozos.push(t as Buffer); }
  return JSON.parse(Buffer.concat(trozos).toString('utf8') || 'null');
}

/** Compara la clave en tiempo constante (sin filtrar su longitud por el tiempo de respuesta). */
function claveValida(dada: unknown, esperada: string | undefined): boolean {
  if (!esperada) return true;
  if (typeof dada !== 'string') return false;
  const a = createHash('sha256').update(dada).digest(), b = createHash('sha256').update(esperada).digest();
  return timingSafeEqual(a, b);
}

/** `clave`: si se da, toda petición (lectura y escritura) debe traer la cabecera `x-brot-clave` con ella. */
export function crearServidor(db: DatabaseSync, opciones: { turnstile?: string; clave?: string; ahora?: () => number } = {}) {
  const ahora = opciones.ahora ?? Date.now;
  const escrituras = new Map<string, number[]>();
  const insertar = db.prepare('INSERT OR IGNORE INTO eventos (id, tipo, fecha, dispositivo, datos, recibido) VALUES (?, ?, ?, ?, ?, ?)');
  const leer = db.prepare('SELECT seq, id, tipo, fecha, dispositivo, datos FROM eventos WHERE seq > ? ORDER BY seq LIMIT ?');
  const ajuste = db.prepare('INSERT INTO ajustes (clave, valor, fecha) VALUES (?, ?, ?) ON CONFLICT(clave) DO UPDATE SET valor = excluded.valor, fecha = excluded.fecha WHERE excluded.fecha > ajustes.fecha');
  const ajustes = db.prepare('SELECT clave, valor, fecha FROM ajustes');
  const maximo = db.prepare('SELECT COALESCE(MAX(seq), 0) AS m FROM eventos');

  const json = (res: ServerResponse, estado: number, datos: unknown) => {
    res.writeHead(estado, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' });
    res.end(JSON.stringify(datos));
  };
  const limitar = (ip: string) => {
    const t = ahora(), lista = (escrituras.get(ip) ?? []).filter(x => t - x < 60_000);
    lista.push(t); escrituras.set(ip, lista);
    return lista.length > LIMITE_ESCRITURAS;
  };
  async function turnstileValido(token: string | undefined, ip: string): Promise<boolean> {
    if (!opciones.turnstile) return true;
    if (!token) return false;
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: new URLSearchParams({ secret: opciones.turnstile, response: token, remoteip: ip }) });
    return ((await r.json()) as { success?: boolean }).success === true;
  }

  return createServer(async (req, res) => {
    const url = new URL(req.url ?? '/', 'http://x');
    const ip = String(req.headers['cf-connecting-ip'] ?? req.socket.remoteAddress ?? '');
    try {
      if (!claveValida(req.headers['x-brot-clave'], opciones.clave)) {
        if (limitar(ip)) return json(res, 429, { error: 'demasiadas peticiones' });   // frena a quien prueba claves
        return json(res, 401, { error: 'clave incorrecta' });
      }
      if (req.method === 'GET' && url.pathname === '/api/eventos') {
        const desde = Math.max(0, Number(url.searchParams.get('desde')) || 0);
        const filas = leer.all(desde, 1000) as { seq: number; id: string; tipo: string; fecha: string; dispositivo: string; datos: string }[];
        return json(res, 200, { eventos: filas.map(f => ({ id: f.id, tipo: f.tipo, fecha: f.fecha, dispositivo: f.dispositivo, datos: JSON.parse(f.datos) })), cursor: filas.at(-1)?.seq ?? desde, mas: filas.length === 1000, ultimo: (maximo.get() as { m: number }).m });   // ultimo: si el cliente va por delante (copia restaurada), debe volver a empezar
      }
      if (req.method === 'GET' && url.pathname === '/api/ajustes') {
        return json(res, 200, { ajustes: (ajustes.all() as { clave: string; valor: string; fecha: string }[]).map(a => ({ clave: a.clave, valor: JSON.parse(a.valor), fecha: a.fecha })) });
      }
      if (req.method === 'POST' && (url.pathname === '/api/eventos' || url.pathname === '/api/ajustes')) {
        if (limitar(ip)) return json(res, 429, { error: 'demasiadas peticiones' });
        if (!(await turnstileValido(req.headers['cf-turnstile-response'] as string | undefined, ip))) return json(res, 403, { error: 'verificación fallida' });
        const b = await cuerpo(req) as { eventos?: unknown[]; ajustes?: unknown[] } | null;
        if (url.pathname === '/api/eventos') {
          const lista = Array.isArray(b?.eventos) ? b!.eventos : null;
          if (!lista || lista.length > MAX_EVENTOS || !lista.every(esEvento)) return json(res, 400, { error: 'eventos no válidos' });
          const recibido = new Date(ahora()).toISOString();
          let nuevos = 0;
          db.exec('BEGIN');
          try { for (const e of lista) nuevos += Number(insertar.run(e.id, e.tipo, e.fecha, e.dispositivo, JSON.stringify(e.datos), recibido).changes); db.exec('COMMIT'); }
          catch (err) { db.exec('ROLLBACK'); throw err; }
          return json(res, 200, { ok: true, nuevos });
        }
        const lista = Array.isArray(b?.ajustes) ? b!.ajustes as { clave?: unknown; valor?: unknown; fecha?: unknown }[] : null;
        if (!lista || !lista.every(a => typeof a.clave === 'string' && AJUSTES.has(a.clave) && typeof a.fecha === 'string' && !Number.isNaN(Date.parse(a.fecha)) && a.valor !== undefined)) return json(res, 400, { error: 'ajustes no válidos' });
        for (const a of lista) ajuste.run(a.clave as string, JSON.stringify(a.valor), a.fecha as string);
        return json(res, 200, { ok: true });
      }
      return json(res, 404, { error: 'no existe' });
    } catch (e) {
      return json(res, (e as Error).message === 'grande' ? 413 : 400, { error: 'petición no válida' });
    }
  });
}

// Arranque directo: node server/api.ts
if (import.meta.url === `file://${process.argv[1]}`) {
  const db = abrir(process.env.BROT_DB ?? 'brot.sqlite');
  const puerto = Number(process.env.PORT ?? 8787);
  const clave = process.env.BROT_CLAVE;
  if (!clave || clave.length < 16) { console.error('Falta BROT_CLAVE (mínimo 16 caracteres): sin ella cualquiera podría leer tus datos.'); process.exit(1); }
  crearServidor(db, { turnstile: process.env.TURNSTILE_SECRET, clave }).listen(puerto, '127.0.0.1', () => console.log(`Brot API en http://127.0.0.1:${puerto}`));
  const carpeta = process.env.BROT_COPIAS;
  if (carpeta) { const hacer = () => { try { console.log('copia', copiar(db, carpeta)); } catch (e) { console.error('copia fallida', e); } }; hacer(); setInterval(hacer, 6 * 3600_000); }
}
