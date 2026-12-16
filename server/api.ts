// API de sincronización de Brot, sin cuentas (decisión de fase 0, §9): cada clave abre su propio espacio de datos.
// Solo Node (node:http + node:sqlite), sin dependencias. Los eventos son de solo añadir: nunca se borran.
// Variables: PORT (8787), TURNSTILE_SECRET (si existe, las escrituras exigen la cabecera cf-turnstile-response válida) y
//  - varias personas: BROT_CLAVES=«nombre:clave,nombre:clave» y BROT_DATOS (carpeta): cada nombre tiene
//    BROT_DATOS/<nombre>/brot.sqlite y BROT_DATOS/<nombre>/copias, y su clave solo ve y escribe lo suyo;
//    con BROT_ALTA=1, además cualquiera puede darse de alta sola con POST /api/cuentas (nombre+clave propios);
//    esas cuentas quedan en BROT_DATOS/cuentas.json (claves en claro, igual que BROT_CLAVES) y sobreviven a un reinicio;
//  - un solo espacio: BROT_CLAVE, BROT_DB (./brot.sqlite) y BROT_COPIAS (opcional).
// Las claves son cortas a propósito (CLAVE_MINIMA caracteres): para que compensar no dependa solo de su longitud,
// tras varios fallos seguidos una misma IP queda bloqueada un rato, aparte del límite general de peticiones.
import { createHash, randomInt, timingSafeEqual } from 'node:crypto';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { isIP } from 'node:net';
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { generarPdf, htmlResumen, validarResumen, LIMITE_PDF } from './pdf.ts';
import { baja as bajaPush, crearEnvio, enviarDebidos, guardar as guardarPush, prepararPush } from './push.ts';

/** Devuelve la base de la clave dada, o null si la clave no vale. */
export type Espacios = (clave: unknown) => DatabaseSync | null;
/** Una cuenta (nombre + clave + su base). `alta`: se creó ella sola con POST /api/cuentas (se persiste en cuentas.json). */
export interface Cuenta { nombre: string; clave: string; db: DatabaseSync; alta?: boolean }

export const LIMITE_ESCRITURAS = 60;          // por minuto e IP
export const CLAVE_MINIMA = 8;                // caracteres; corto a propósito, compensado con el bloqueo por fallos
export const LIMITE_FALLOS = 10;              // intentos de clave incorrecta seguidos, por IP
export const BLOQUEO_MS = 15 * 60_000;        // cuánto queda bloqueada esa IP al llegar al límite
const NOMBRE_VALIDO = /^[a-z0-9-]{1,32}$/;
const MAX_CUERPO = 2_000_000;                 // 2 MB por petición
const MAX_DATOS_EVENTO = 200_000;             // caracteres del JSON de `datos` de un evento (una nota larga cabe de sobra)
const MAX_VALOR_AJUSTE = 16_000;              // caracteres del JSON del valor de un ajuste
const MAX_BYTES_LECTURA = 1_000_000;          // lo máximo que devuelve de una vez GET /api/eventos (el resto, en la vuelta siguiente)
const MAX_CUENTAS = 10;                       // altas en total (cada una deja una base abierta)
const MAX_EVENTOS = 2000;                     // por petición
const DIAS_COPIA = 30;
const ALFABETO_CODIGO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const CODIGO_MS = 10 * 60_000;   // lo que vale un código para unir dispositivos
const AJUSTES = new Set(['examenes', 'objetivo-dias', 'descanso-dias']);   // ajustes que viajan entre dispositivos
const TIPOS = new Set(['apartado-leido', 'respuesta', 'subrayado', 'nota', 'marca', 'sesion']);

export function abrir(ruta: string): DatabaseSync {
  const db = new DatabaseSync(ruta);
  db.exec(`PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS eventos (seq INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT NOT NULL UNIQUE, tipo TEXT NOT NULL, fecha TEXT NOT NULL, dispositivo TEXT NOT NULL, datos TEXT NOT NULL, recibido TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS ajustes (clave TEXT PRIMARY KEY, valor TEXT NOT NULL, fecha TEXT NOT NULL);`);
  prepararPush(db);
  return db;
}

interface EventoIn { id: string; tipo: string; fecha: string; dispositivo: string; datos: Record<string, unknown> }
const esEvento = (e: unknown): e is EventoIn => {
  const x = e as EventoIn;
  return !!x && typeof x.id === 'string' && x.id.length <= 64 && TIPOS.has(x.tipo) && typeof x.fecha === 'string' && x.fecha.length <= 40 && !Number.isNaN(Date.parse(x.fecha))
    && typeof x.dispositivo === 'string' && x.dispositivo.length <= 64 && !!x.datos && typeof x.datos === 'object' && !Array.isArray(x.datos) && JSON.stringify(x.datos).length <= MAX_DATOS_EVENTO;
};

/** Milisegundos hasta la próxima medianoche (hora del propio servidor), para programar la copia justo a esa hora. */
export function msHastaMedianoche(ahora = new Date()): number {
  const manana = new Date(ahora); manana.setHours(24, 0, 0, 0);
  return manana.getTime() - ahora.getTime();
}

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

/** Lee BROT_CLAVES («nombre:clave,nombre:clave»). Nombres en minúsculas, claves de CLAVE_MINIMA o más y sin repetir. */
export function leerClaves(texto: string): { nombre: string; clave: string }[] {
  const lista = texto.split(',').map(t => t.trim()).filter(Boolean).map(t => {
    const i = t.indexOf(':');
    if (i < 1) throw new Error('BROT_CLAVES: cada entrada es nombre:clave');
    return { nombre: t.slice(0, i), clave: t.slice(i + 1) };
  });
  if (!lista.length) throw new Error('BROT_CLAVES está vacía');
  for (const { nombre, clave } of lista) {
    if (!NOMBRE_VALIDO.test(nombre)) throw new Error(`BROT_CLAVES: nombre no válido «${nombre}» (minúsculas, números y guiones)`);
    if (clave.length < CLAVE_MINIMA) throw new Error(`BROT_CLAVES: la clave de «${nombre}» tiene menos de ${CLAVE_MINIMA} caracteres`);
  }
  if (new Set(lista.map(e => e.nombre)).size !== lista.length || new Set(lista.map(e => e.clave)).size !== lista.length) throw new Error('BROT_CLAVES: nombres o claves repetidos');
  return lista;
}

/** Cada cuenta, su base. Compara con todas en tiempo constante. La lista se puede seguir ampliando (altas en caliente). */
export function espaciosPorClave(lista: { clave: string; db: DatabaseSync }[]): Espacios {
  return dada => { let elegida: DatabaseSync | null = null; for (const e of lista) if (claveValida(dada, e.clave)) elegida = e.db; return elegida; };
}

function rutaRegistro(datos: string): string { return join(datos, 'cuentas.json'); }

/** Cuentas dadas de alta ellas solas en un arranque anterior (vacío si no hay archivo; si está corrupto, lanza un error). */
export function leerRegistro(datos: string): { nombre: string; clave: string }[] {
  let texto: string;
  try { texto = readFileSync(rutaRegistro(datos), 'utf8'); }
  catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') return []; throw e; }
  if (!texto.trim()) return [];   // archivo vacío: se trata como «sin cuentas» (los nombres con carpeta existente los protege el alta)
  const l = JSON.parse(texto);   // si está corrupto lanza: mejor no arrancar que arrancar sin cuentas y dejar reclamar un nombre ya existente
  return Array.isArray(l) ? l.filter(e => typeof e?.nombre === 'string' && typeof e?.clave === 'string') : [];
}

/** Dada de alta: crea su carpeta y su base, la añade a la lista en memoria (efecto inmediato) y la persiste en disco. */
export function crearCuenta(nombre: string, clave: string, datos: string, cuentas: Cuenta[], copiasDe?: { db: DatabaseSync; carpeta: string }[]): Cuenta {
  mkdirSync(join(datos, nombre), { recursive: true });
  const cuenta: Cuenta = { nombre, clave, db: abrir(join(datos, nombre, 'brot.sqlite')), alta: true };
  cuentas.push(cuenta);
  const tmp = rutaRegistro(datos) + '.tmp';
  writeFileSync(tmp, JSON.stringify(cuentas.filter(c => c.alta).map(c => ({ nombre: c.nombre, clave: c.clave }))), { mode: 0o600 });
  renameSync(tmp, rutaRegistro(datos));   // atómico: un corte a mitad de escritura no deja el registro a medias
  copiasDe?.push({ db: cuenta.db, carpeta: join(datos, nombre, 'copias') });   // para que también reciba copia diaria, sin reiniciar
  return cuenta;
}

type Sentencias = ReturnType<typeof preparar>;
function preparar(db: DatabaseSync) {
  return {
    insertar: db.prepare('INSERT OR IGNORE INTO eventos (id, tipo, fecha, dispositivo, datos, recibido) VALUES (?, ?, ?, ?, ?, ?)'),
    leer: db.prepare('SELECT seq, id, tipo, fecha, dispositivo, datos FROM eventos WHERE seq > ? ORDER BY seq LIMIT ?'),
    ajuste: db.prepare('INSERT INTO ajustes (clave, valor, fecha) VALUES (?, ?, ?) ON CONFLICT(clave) DO UPDATE SET valor = excluded.valor, fecha = excluded.fecha WHERE excluded.fecha > ajustes.fecha'),
    ajustes: db.prepare('SELECT clave, valor, fecha FROM ajustes'),
    maximo: db.prepare('SELECT COALESCE(MAX(seq), 0) AS m FROM eventos'),
  };
}

/** `espacio`: una base (con `clave` opcional para todas las peticiones) o una función que elige la base por la cabecera `x-brot-clave`.
 * `alta`: si se da, activa POST /api/cuentas para que cualquiera cree su propio nombre+clave (ver crearCuenta). */
/** Quién llama, para los límites. Solo se cree la IP que anuncia el proxy (nginx: X-Brot-IP; o CF-Connecting-IP) si la conexión llega
 * desde esta misma máquina; desde cualquier otro sitio manda la dirección real del socket. `cubo` es la clave de los límites:
 * una IPv6 cuenta por su bloque /64. */
export function ipCliente(req: Pick<IncomingMessage, 'headers' | 'socket'>): { ip: string; cubo: string } {
  const socket = (req.socket.remoteAddress ?? '').split('%')[0]!;
  const local = socket === '127.0.0.1' || socket === '::1' || socket === '::ffff:127.0.0.1';
  const cab = (nombre: string) => { const v = req.headers[nombre]; return typeof v === 'string' ? v.trim().split('%')[0]! : ''; };
  const anunciada = local ? (cab('x-brot-ip') || cab('cf-connecting-ip')) : '';
  const ip = isIP(anunciada) ? anunciada : socket;
  return { ip, cubo: cuboDe(ip) };
}

function cuboDe(ip: string): string {
  const v4 = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip);
  if (v4) return v4[1]!;
  if (isIP(ip) !== 6 || ip.includes('.')) return ip;
  const [a = '', b = ''] = ip.toLowerCase().split('::');
  const delante = a ? a.split(':') : [], detras = b ? b.split(':') : [];
  const grupos = ip.includes('::') ? [...delante, ...Array<string>(Math.max(0, 8 - delante.length - detras.length)).fill('0'), ...detras] : delante;
  return grupos.slice(0, 4).map(g => g.padStart(4, '0')).join(':') + '::/64';
}

export function crearServidor(espacio: DatabaseSync | Espacios, opciones: { turnstile?: string; clave?: string; ahora?: () => number; pdf?: (html: string) => Promise<Buffer>; vapid?: { publica: string }; alta?: { cuentas: Cuenta[]; datos: string; copiasDe?: { db: DatabaseSync; carpeta: string }[] } } = {}) {
  const ahora = opciones.ahora ?? Date.now;
  const escrituras = new Map<string, number[]>();
  const fallos = new Map<string, { n: number; hasta: number; t: number }>();   // intentos de clave incorrecta seguidos, por IP
  const enlaces = new Map<string, { clave: string; hasta: number }>();   // códigos de un solo uso para unir dispositivos
  const fallosEnlace = new Map<string, { n: number; hasta: number; t: number }>();   // intentos de código incorrecto por IP; una clave válida NO los borra
  const pdfs = new Map<string, number[]>();   // PDF hechos en el último minuto, por IP
  let pdfEnCurso = 0;                          // Chromium abiertos ahora mismo (máximo 2)
  const hacerPdf = opciones.pdf ?? generarPdf;
  const elegir: Espacios = typeof espacio === 'function' ? espacio : (dada => claveValida(dada, opciones.clave) ? espacio : null);
  const sentencias = new Map<DatabaseSync, Sentencias>();
  const de = (db: DatabaseSync) => { let s = sentencias.get(db); if (!s) sentencias.set(db, s = preparar(db)); return s; };

  const json = (res: ServerResponse, estado: number, datos: unknown) => {
    res.writeHead(estado, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'content-security-policy': "default-src 'none'; frame-ancestors 'none'" });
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
    try {
      const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: new URLSearchParams({ secret: opciones.turnstile, response: token, remoteip: ip }), signal: AbortSignal.timeout(5000) });
      return ((await r.json()) as { success?: boolean }).success === true;
    } catch { return false; }   // sin respuesta a tiempo: se rechaza (403) en vez de dejar la petición colgada
  }

  return createServer(async (req, res) => {
    let url: URL;
    try { url = new URL(req.url ?? '/', 'http://x'); } catch { res.writeHead(400); res.end(); return; }
    const { ip: ipReal, cubo: ip } = ipCliente(req);   // `ip` es la clave de los límites (IPv6 por bloque /64); `ipReal`, la dirección entera (Turnstile)
    if (escrituras.size > 5000) for (const [k, v] of escrituras) if (!v.some(x => ahora() - x < 60_000)) escrituras.delete(k);   // poda: que los mapas no crezcan sin límite
    if (fallos.size > 5000) for (const [k, v] of fallos) if (v.hasta <= ahora() && v.t + BLOQUEO_MS <= ahora()) fallos.delete(k);
    if (fallosEnlace.size > 5000) for (const [k, v] of fallosEnlace) if (v.hasta <= ahora() && v.t + BLOQUEO_MS <= ahora()) fallosEnlace.delete(k);
    if (pdfs.size > 5000) for (const [k, v] of pdfs) if (!v.some(x => ahora() - x < 60_000)) pdfs.delete(k);
    try {
      const bloqueada = fallos.get(ip);
      if (bloqueada && bloqueada.hasta > ahora()) return json(res, 429, { error: 'demasiados intentos con clave incorrecta, espera unos minutos' });
      // Un 409 (nombre o clave ya en uso) también cuenta como fallo: si no, el alta se podría usar para
      // probar qué nombres o claves existen sin pasar nunca por el bloqueo de LIMITE_FALLOS.
      const fallar = () => { const p = fallos.get(ip); const n = (p && ahora() - p.t < BLOQUEO_MS ? p.n : 0) + 1; fallos.set(ip, { n, hasta: n >= LIMITE_FALLOS ? ahora() + BLOQUEO_MS : 0, t: ahora() }); };
      if (req.method === 'POST' && url.pathname === '/api/cuentas') {
        if (!opciones.alta) return json(res, 404, { error: 'no existe' });
        if (limitar(ip)) return json(res, 429, { error: 'demasiadas peticiones' });
        const b = await cuerpo(req) as { nombre?: unknown; clave?: unknown } | null;
        const nombre = typeof b?.nombre === 'string' ? b.nombre.trim().toLowerCase() : '';
        const clave = typeof b?.clave === 'string' ? b.clave.trim() : '';
        if (!NOMBRE_VALIDO.test(nombre)) return json(res, 400, { error: 'nombre no válido: minúsculas, números y guiones, hasta 32 caracteres' });
        if (clave.length < CLAVE_MINIMA) return json(res, 400, { error: `la clave necesita al menos ${CLAVE_MINIMA} caracteres` });
        const { cuentas, datos } = opciones.alta;
        if (cuentas.length >= MAX_CUENTAS) return json(res, 503, { error: 'no se admiten más espacios por ahora' });
        if (cuentas.some(c => c.nombre === nombre)) { fallar(); return json(res, 409, { error: 'ese nombre ya está en uso, prueba con otro' }); }
        if (existsSync(join(datos, nombre))) { fallar(); return json(res, 409, { error: 'ese nombre ya está en uso, prueba con otro' }); }   // carpeta existente sin cuenta: no abrir la base de otra persona
        if (cuentas.some(c => claveValida(clave, c.clave))) { fallar(); return json(res, 409, { error: 'esa clave ya está en uso, prueba con otra' }); }
        const cuenta = crearCuenta(nombre, clave, datos, cuentas, opciones.alta.copiasDe);
        return json(res, 200, { ok: true, nombre: cuenta.nombre });
      }
      if (req.method === 'POST' && url.pathname === '/api/enlace/canjear') {
        if (limitar(ip)) return json(res, 429, { error: 'demasiadas peticiones' });
        const bl = fallosEnlace.get(ip);
        if (bl && bl.hasta > ahora()) return json(res, 429, { error: 'demasiados intentos con código incorrecto, espera unos minutos' });
        const b = await cuerpo(req) as { codigo?: unknown } | null;
        const codigo = typeof b?.codigo === 'string' ? b.codigo.toUpperCase().replace(/[^A-Z0-9]/g, '') : '';
        const e = enlaces.get(codigo);
        if (!e || e.hasta <= ahora()) { const n = (fallosEnlace.get(ip)?.n ?? 0) + 1; fallosEnlace.set(ip, { n, hasta: n >= LIMITE_FALLOS ? ahora() + BLOQUEO_MS : 0, t: ahora() }); return json(res, 404, { error: 'código incorrecto o caducado' }); }
        enlaces.delete(codigo);
        return json(res, 200, { clave: e.clave });
      }
      const db = elegir(req.headers['x-brot-clave']);
      if (!db) {
        fallar();
        if (limitar(ip)) return json(res, 429, { error: 'demasiadas peticiones' });   // frena a quien prueba claves
        return json(res, 401, { error: 'clave incorrecta' });
      }
      // PDF del resumen (#29): solo datos validados; el HTML lo hace el servidor con el texto escapado.
      if (req.method === 'POST' && url.pathname === '/api/pdf') {
        const t = ahora(), hechos = (pdfs.get(ip) ?? []).filter(x => t - x < 60_000);
        if (hechos.length >= LIMITE_PDF) return json(res, 429, { error: 'demasiados PDF seguidos, espera un minuto' });
        if (pdfEnCurso >= 2) return json(res, 503, { error: 'el servidor está ocupado, prueba en unos segundos' });
        // Cupo y plaza se reservan ANTES de leer el cuerpo: si no, muchas peticiones lentas a la vez pasan los dos límites.
        hechos.push(t); pdfs.set(ip, hechos);
        pdfEnCurso++;
        let pdf: Buffer;
        try {
          const resumen = validarResumen(await cuerpo(req));
          if (!resumen) { hechos.pop(); return json(res, 400, { error: 'resumen no válido' }); }
          try { pdf = await hacerPdf(htmlResumen(resumen, new Date(t).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }))); }
          catch { return json(res, 503, { error: 'no se pudo hacer el PDF ahora' }); }
        } finally { pdfEnCurso--; }
        res.writeHead(200, { 'content-type': 'application/pdf', 'content-disposition': 'attachment; filename="mis-apuntes.pdf"', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'x-robots-tag': 'noindex', 'referrer-policy': 'no-referrer' });
        return res.end(pdf);
      }
      if (req.method === 'POST' && url.pathname === '/api/enlace') {
        if (limitar(ip)) return json(res, 429, { error: 'demasiadas peticiones' });
        const t = ahora();
        for (const [k, v] of enlaces) if (v.hasta <= t) enlaces.delete(k);
        let codigo = '';
        do { codigo = Array.from({ length: 8 }, () => ALFABETO_CODIGO.charAt(randomInt(ALFABETO_CODIGO.length))).join(''); } while (enlaces.has(codigo));
        enlaces.set(codigo, { clave: String(req.headers['x-brot-clave']), hasta: t + CODIGO_MS });
        return json(res, 200, { codigo, caduca: new Date(t + CODIGO_MS).toISOString() });
      }
      // Borra TODO lo de esta cuenta, en el servidor: la única excepción al «los eventos nunca se borran»,
      // y solo porque quien la pide ya demostró tener la clave (nadie más puede). Pensado para una cuenta
      // de pruebas, no para el uso normal: el cliente debe avisar bien antes de llamar a esto.
      if (req.method === 'POST' && url.pathname === '/api/reiniciar') {
        if (limitar(ip)) return json(res, 429, { error: 'demasiadas peticiones' });
        const b = await cuerpo(req) as { confirmar?: unknown } | null;
        if (b?.confirmar !== true) return json(res, 400, { error: 'falta confirmar: true' });
        db.exec('DELETE FROM eventos; DELETE FROM ajustes; DELETE FROM suscripciones;');
        return json(res, 200, { ok: true });
      }
      if (url.pathname === '/api/push/clave' && req.method === 'GET') {
        if (!opciones.vapid) return json(res, 404, { error: 'no existe' });
        return json(res, 200, { clave: opciones.vapid.publica });
      }
      if (req.method === 'POST' && (url.pathname === '/api/push' || url.pathname === '/api/push/baja')) {
        if (!opciones.vapid) return json(res, 404, { error: 'no existe' });
        if (limitar(ip)) return json(res, 429, { error: 'demasiadas peticiones' });
        if (!(await turnstileValido(req.headers['cf-turnstile-response'] as string | undefined, ipReal))) return json(res, 403, { error: 'verificación fallida' });
        const b = await cuerpo(req);
        if (url.pathname === '/api/push/baja') return json(res, 200, { ok: true, borrada: bajaPush(db, (b as { endpoint?: unknown } | null)?.endpoint) });
        const r = guardarPush(db, b);
        return r === 'ok' ? json(res, 200, { ok: true }) : json(res, r === 'demasiadas' ? 409 : 400, { error: r === 'demasiadas' ? 'demasiados dispositivos' : 'suscripción no válida' });
      }
      const { insertar, leer, ajuste, ajustes, maximo } = de(db);
      if (req.method === 'GET' && url.pathname === '/api/eventos') {
        const desde = Math.max(0, Number(url.searchParams.get('desde')) || 0);
        const todas = leer.all(desde, 1000) as { seq: number; id: string; tipo: string; fecha: string; dispositivo: string; datos: string }[];
        let bytes = 0, corte = todas.length;   // tope de bytes por respuesta: lo que sobre se baja en la vuelta siguiente (mas: true)
        for (let i = 0; i < todas.length; i++) { bytes += todas[i]!.datos.length + todas[i]!.fecha.length + 200; if (bytes > MAX_BYTES_LECTURA && i > 0) { corte = i; break; } }
        const filas = todas.slice(0, corte);
        return json(res, 200, { eventos: filas.map(f => ({ id: f.id, tipo: f.tipo, fecha: f.fecha, dispositivo: f.dispositivo, datos: JSON.parse(f.datos) })), cursor: filas.at(-1)?.seq ?? desde, mas: corte < todas.length || filas.length === 1000, ultimo: (maximo.get() as { m: number }).m });   // ultimo: si el cliente va por delante (copia restaurada), debe volver a empezar
      }
      if (req.method === 'GET' && url.pathname === '/api/ajustes') {
        return json(res, 200, { ajustes: (ajustes.all() as { clave: string; valor: string; fecha: string }[]).map(a => ({ clave: a.clave, valor: JSON.parse(a.valor), fecha: a.fecha })) });
      }
      if (req.method === 'POST' && (url.pathname === '/api/eventos' || url.pathname === '/api/ajustes')) {
        if (limitar(ip)) return json(res, 429, { error: 'demasiadas peticiones' });
        if (!(await turnstileValido(req.headers['cf-turnstile-response'] as string | undefined, ipReal))) return json(res, 403, { error: 'verificación fallida' });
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
        if (!lista || !lista.every(a => typeof a.clave === 'string' && AJUSTES.has(a.clave) && typeof a.fecha === 'string' && a.fecha.length <= 40 && !Number.isNaN(Date.parse(a.fecha)) && a.valor !== undefined && JSON.stringify(a.valor).length <= MAX_VALOR_AJUSTE)) return json(res, 400, { error: 'ajustes no válidos' });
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
  const puerto = Number(process.env.PORT ?? 8787);
  const copiasDe: { db: DatabaseSync; carpeta: string }[] = [];
  let espacio: DatabaseSync | Espacios, clave: string | undefined, alta: { cuentas: Cuenta[]; datos: string; copiasDe: { db: DatabaseSync; carpeta: string }[] } | undefined;
  if (process.env.BROT_CLAVES || process.env.BROT_ALTA) {
    const datos = process.env.BROT_DATOS ?? 'datos';
    let lista: { nombre: string; clave: string }[] = [];
    if (process.env.BROT_CLAVES) {
      try { lista = leerClaves(process.env.BROT_CLAVES); } catch (e) { console.error((e as Error).message); process.exit(1); }
    }
    const cuentas: Cuenta[] = lista.map(e => { mkdirSync(join(datos, e.nombre), { recursive: true }); return { ...e, db: abrir(join(datos, e.nombre, 'brot.sqlite')) }; });
    for (const e of leerRegistro(datos)) {
      if (cuentas.some(c => c.nombre === e.nombre)) continue;   // una cuenta dada de alta no pisa una del .env
      mkdirSync(join(datos, e.nombre), { recursive: true });
      cuentas.push({ ...e, db: abrir(join(datos, e.nombre, 'brot.sqlite')), alta: true });
    }
    for (const c of cuentas) copiasDe.push({ db: c.db, carpeta: join(datos, c.nombre, 'copias') });
    espacio = espaciosPorClave(cuentas);
    console.log(`Espacios: ${cuentas.map(c => c.nombre).join(', ') || '(ninguno todavía)'}`);
    if (process.env.BROT_ALTA) alta = { cuentas, datos, copiasDe };
  } else {
    clave = process.env.BROT_CLAVE;
    if (!clave || clave.length < CLAVE_MINIMA) { console.error(`Falta BROT_CLAVES, BROT_ALTA o BROT_CLAVE (mínimo ${CLAVE_MINIMA} caracteres): sin ella cualquiera podría leer tus datos.`); process.exit(1); }
    espacio = abrir(process.env.BROT_DB ?? 'brot.sqlite');
    if (process.env.BROT_COPIAS) copiasDe.push({ db: espacio, carpeta: process.env.BROT_COPIAS });
  }
  const { BROT_VAPID_PUBLICA: vp, BROT_VAPID_PRIVADA: vk, BROT_VAPID_CONTACTO: vc } = process.env;
  const vapid = vp && vk && vc ? { publica: vp, privada: vk, contacto: vc } : undefined;   // sin las tres, los avisos push quedan desactivados
  crearServidor(espacio, { turnstile: process.env.TURNSTILE_SECRET, clave, alta, vapid: vapid && { publica: vapid.publica } }).listen(puerto, '127.0.0.1', () => console.log(`Brot API en http://127.0.0.1:${puerto}`));
  if (vapid) {
    const enviar = crearEnvio(vapid);
    const bases = () => { const l = copiasDe.map(c => c.db); if (typeof espacio !== 'function' && !l.includes(espacio)) l.push(espacio); return l; };
    setInterval(() => { for (const b of bases()) enviarDebidos(b, enviar, Date.now()).catch(e => console.error('push fallido', e)); }, 60_000);
    console.log('Avisos push activados');
  }
  // Con BROT_ALTA, copiasDe sigue creciendo (crearCuenta añade ahí): el intervalo debe arrancar aunque
  // empiece vacío, o una cuenta dada de alta después de este arranque no tendría copia hasta reiniciar.
  if (copiasDe.length || alta) {
    const hacer = () => { for (const c of copiasDe) { try { console.log('copia', copiar(c.db, c.carpeta)); } catch (e) { console.error('copia fallida', e); } } };
    hacer();   // por si el servidor llevaba tiempo parado, no esperar hasta la medianoche para la primera
    setTimeout(() => { hacer(); setInterval(hacer, 24 * 3600_000); }, msHastaMedianoche());
  }
}
