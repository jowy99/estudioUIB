// Sincronización con el servidor (un único espacio de datos, sin cuentas).
// Sube los eventos y ajustes pendientes y baja lo nuevo de otros dispositivos. Se lanza al cambiar algo
// (2 s después), cada 5 minutos, al recuperar la conexión y al volver a la pestaña.
import type { TemaResumen } from '../estudio/resumen-propio.ts';
import type { Evento } from './eventos.ts';
import { bd, type BaseDatos } from './db.ts';
export type EstadoSync = { estado: 'nunca' | 'sincronizando' | 'al-dia' | 'sin-conexion' | 'sin-clave' | 'error'; ultima?: string };
let actual: EstadoSync = { estado: 'nunca' };
export const estadoSync = () => actual;
function fijar(e: EstadoSync) { actual = e; if (typeof dispatchEvent === 'function') dispatchEvent(new Event('brot-sync')); }

type Pedir = (url: string, init?: RequestInit) => Promise<Response>;
const LOTE = 500;
/** localStorage: tu clave de sincronización (la del servidor con un único espacio, una de BROT_CLAVES,
 * o la que te creaste tú mismo con crearCuenta más abajo: para este archivo da igual cuál sea). */
export const CLAVE_SYNC = 'brot-clave-sync';

/** Crea tu propia cuenta en el servidor (nombre + clave que eliges tú). Lanza con el mensaje del servidor si falla
 * (nombre o clave ya usados, clave corta, o el servidor no tiene esto activado). No guarda nada aquí: eso lo hace quien llama. */
export async function crearCuenta(nombre: string, clave: string, pedir: Pedir = fetch, base = '/api'): Promise<void> {
  const r = await pedir(`${base}/cuentas`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ nombre, clave }) });
  if (!r.ok) throw new Error((await r.json().catch(() => null) as { error?: string } | null)?.error ?? 'no se pudo crear la cuenta');
}

let altaIntentada = false;
const AZAR = 'abcdefghjkmnpqrstuvwxyz23456789';
const azar = (n: number) => Array.from(crypto.getRandomValues(new Uint8Array(n)), x => AZAR.charAt(x % AZAR.length)).join('');

/** Crea tu espacio en el servidor sin que hagas nada (nombre y clave al azar). Espera al primer progreso guardado
 * (algo pendiente de subir): abrir la app sin estudiar no crea cuentas. Se intenta una vez por sesión y solo
 * funciona si el servidor tiene el alta abierta; si no, la app sigue funcionando solo en este dispositivo. */
export async function altaAutomatica(pedir: Pedir = fetch, base = '/api', b: BaseDatos = bd): Promise<boolean> {
  if (altaIntentada || typeof localStorage === 'undefined') return false;
  if (await b.pendientes.count() === 0) return false;
  altaIntentada = true;
  const clave = azar(16);
  try {
    const r = await pedir(`${base}/cuentas`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ nombre: `brot-${azar(10)}`, clave }) });
    if (!r.ok || ((await r.json()) as { ok?: boolean }).ok !== true) return false;
  } catch { return false; }
  if (localStorage.getItem(CLAVE_SYNC)) return false;   // mientras esperaba se unió con un código: esa clave manda
  localStorage.setItem(CLAVE_SYNC, clave);
  return true;
}

/** Pide un código de 8 caracteres (vale 10 minutos, un solo uso) para unir otro dispositivo a tu progreso. */
export async function pedirCodigoEnlace(pedir: Pedir = fetch, base = '/api'): Promise<string> {
  const clave = typeof localStorage !== 'undefined' ? localStorage.getItem(CLAVE_SYNC) : null;
  if (!clave) throw new Error('Este dispositivo aún no está sincronizado.');
  const r = await pedir(`${base}/enlace`, { method: 'POST', headers: { 'x-brot-clave': clave } });
  if (!r.ok) throw new Error('No se pudo crear el código. Inténtalo de nuevo en un momento.');
  return ((await r.json()) as { codigo: string }).codigo;
}

/** Pide al servidor el PDF del resumen (#29: en iPhone/iPad, window.print() no guarda PDF). Lanza con un mensaje para la persona. */
export async function pedirPdf(resumen: TemaResumen[], pedir: Pedir = fetch, base = '/api'): Promise<Blob> {
  const clave = typeof localStorage !== 'undefined' ? localStorage.getItem(CLAVE_SYNC) : null;
  if (!clave) throw new Error('Para guardar el PDF, este dispositivo tiene que estar sincronizado.');
  let r: Response;
  try { r = await pedir(`${base}/pdf`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-brot-clave': clave }, body: JSON.stringify({ resumen }) }); }
  catch { throw new Error('Sin conexión: el PDF se hace en el servidor. Prueba cuando tengas internet.'); }
  if (r.status === 429) throw new Error('Has pedido muchos PDF seguidos. Espera un minuto.');
  if (!r.ok || r.headers.get('content-type') !== 'application/pdf') throw new Error('No se pudo hacer el PDF. Inténtalo de nuevo en un momento.');
  return r.blob();
}

/** Une este dispositivo al progreso de otro con su código: guarda la clave y sincroniza. */
export async function canjearCodigoEnlace(codigo: string, pedir: Pedir = fetch, base = '/api'): Promise<void> {
  const r = await pedir(`${base}/enlace/canjear`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ codigo }) });
  if (!r.ok) throw new Error(r.status === 429 ? 'Demasiados intentos. Espera unos minutos.' : 'Código incorrecto o caducado.');
  const nueva = ((await r.json().catch(() => null)) as { clave?: unknown } | null)?.clave;
  if (typeof nueva !== 'string' || nueva.length < 8) throw new Error('Respuesta no válida del servidor.');
  localStorage.setItem(CLAVE_SYNC, nueva);
  await sincronizar();   // si ya había una en curso con la clave anterior, la segunda usa la nueva
  if (estadoSync().estado !== 'al-dia') await sincronizar();
}

/** Borra TODO tu historial, aquí y en el servidor: sin marcha atrás. Solo quien tiene tu clave puede hacerlo
 * (nadie más podría, aunque lo intentara). Pensado para un dispositivo de pruebas, no para el uso normal. */
export async function reiniciarTodo(b: BaseDatos = bd, pedir: Pedir = fetch, base = '/api'): Promise<void> {
  const r = await pedir(`${base}/reiniciar`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ confirmar: true }) });
  if (!r.ok) throw new Error('no se pudo reiniciar en el servidor');
  await b.eventos.clear();
  await b.pendientes.clear();
  await b.ajustes.where('clave').notEqual('dispositivo').delete();   // el id del dispositivo se queda: no hace falta uno nuevo
}

/** Sube lo pendiente. Devuelve cuántos eventos se han subido. */
export async function subir(b: BaseDatos = bd, pedir: Pedir = fetch, base = '/api'): Promise<number> {
  const pend = (await b.pendientes.toArray()).map(p => p.id);
  const idsEv = pend.filter(id => !id.startsWith('ajuste:'));
  let subidos = 0;
  for (let i = 0; i < idsEv.length;) {
    const ids = idsEv.slice(i, i + LOTE);
    const todos = await b.eventos.bulkGet(ids);
    let bytes = 0, n = 0;   // un lote nunca pasa de ~1,5 MB: el servidor admite 2 MB por petición
    for (; n < ids.length; n++) { bytes += JSON.stringify(todos[n] ?? null).length; if (bytes > 1_500_000 && n > 0) break; }
    const idsLote = ids.slice(0, n);
    const eventos = todos.slice(0, n).filter((e): e is Evento => !!e);
    const r = await pedir(`${base}/eventos`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ eventos }) });
    if (!r.ok) throw new Error(`subir eventos: ${r.status}`);
    await b.pendientes.bulkDelete(idsLote);
    subidos += eventos.length;
    i += n;
  }
  const claves = pend.filter(id => id.startsWith('ajuste:')).map(id => id.slice(7));
  if (claves.length) {
    const ajustes = (await b.ajustes.bulkGet(claves)).filter(a => a && a.fecha).map(a => ({ clave: a!.clave, valor: a!.valor, fecha: a!.fecha }));
    const r = await pedir(`${base}/ajustes`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ajustes }) });
    if (!r.ok) throw new Error(`subir ajustes: ${r.status}`);
    await b.pendientes.bulkDelete(claves.map(c => `ajuste:${c}`));
  }
  return subidos;
}

/** Baja lo nuevo desde el último cursor. Devuelve cuántas cosas han cambiado aquí. */
export async function bajar(b: BaseDatos = bd, pedir: Pedir = fetch, base = '/api'): Promise<number> {
  let cambios = 0;
  let cursor = Number((await b.ajustes.get('sync-cursor'))?.valor ?? 0);
  for (let mas = true; mas;) {
    const r = await pedir(`${base}/eventos?desde=${cursor}`);
    if (!r.ok) throw new Error(`bajar eventos: ${r.status}`);
    const d = await r.json() as { eventos: Evento[]; cursor: number; mas: boolean; ultimo?: number };
    // El servidor tiene menos de lo que ya leímos (se restauró una copia): se relee todo; los ids evitan duplicados
    if (d.ultimo !== undefined && d.ultimo < cursor) { cursor = 0; mas = true; continue; }
    const nuevos = d.eventos.length ? (await b.eventos.bulkGet(d.eventos.map(e => e.id))).filter(x => !x).length : 0;
    if (d.eventos.length) await b.eventos.bulkPut(d.eventos);
    cambios += nuevos; cursor = d.cursor; mas = d.mas;
    await b.ajustes.put({ clave: 'sync-cursor', valor: cursor });
  }
  const r = await pedir(`${base}/ajustes`);
  if (!r.ok) throw new Error(`bajar ajustes: ${r.status}`);
  for (const a of (await r.json() as { ajustes: { clave: string; valor: unknown; fecha: string }[] }).ajustes) {
    const local = await b.ajustes.get(a.clave);
    if (!local || !local.fecha || a.fecha > local.fecha) { await b.ajustes.put(a); cambios++; }
  }
  return cambios;
}

let enCurso: Promise<void> | null = null;
/** Sube y baja. Si llega algo nuevo, avisa para repintar. Nunca lanza: deja el estado en estadoSync(). */
export function sincronizar(alCambiar: () => void = () => {}): Promise<void> {
  return enCurso ??= (async () => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) { fijar({ ...actual, estado: 'sin-conexion' }); return; }
    // Clave del servidor: se guarda solo en este dispositivo (no viaja en la sincronización).
    let guardada = typeof localStorage !== 'undefined' ? localStorage.getItem(CLAVE_SYNC) : null;
    if (!guardada && await altaAutomatica()) guardada = localStorage.getItem(CLAVE_SYNC);
    const clave = guardada;
    if (!clave) { fijar({ ...actual, estado: 'sin-clave' }); return; }
    let rechazada = false;
    const pedir: Pedir = async (url, init = {}) => {
      const r = await fetch(url, { ...init, headers: { ...(init.headers as Record<string, string> | undefined), 'x-brot-clave': clave } });
      if (r.status === 401) rechazada = true;
      return r;
    };
    fijar({ ...actual, estado: 'sincronizando' });
    try {
      await subir(bd, pedir);
      if (await bajar(bd, pedir)) alCambiar();
      fijar({ estado: 'al-dia', ultima: new Date().toISOString() });
    } catch (e) {
      fijar({ ...actual, estado: rechazada ? 'sin-clave' : e instanceof TypeError ? 'sin-conexion' : 'error' });   // TypeError: fetch sin red o sin servidor
    }
  })().finally(() => { enCurso = null; });
}

/** Arranca la sincronización automática (una vez, al iniciar la app). */
export function iniciarSincronizacion(alCambiar: () => void) {
  let espera: ReturnType<typeof setTimeout> | undefined;
  const pronto = () => { clearTimeout(espera); espera = setTimeout(() => void sincronizar(alCambiar), 2000); };
  addEventListener('brot-cambio', pronto);
  addEventListener('online', () => void sincronizar(alCambiar));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') void sincronizar(alCambiar); });
  setInterval(() => void sincronizar(alCambiar), 5 * 60_000);
  void sincronizar(alCambiar);
}
