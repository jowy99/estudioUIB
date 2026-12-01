// Base de datos local con Dexie.
import Dexie, { type Table } from 'dexie';
import type { Paquete } from '../contenido/esquema.ts';
import { crearEvento, type Evento, type TipoEvento } from './eventos.ts';
import { idSesionActiva, nombreBase } from './sesiones.ts';

export interface PaqueteGuardado { id: string; paquete: Paquete; importado: string }   // id = paquete.asignatura.id
/** fecha: última modificación (para sincronizar: gana la más reciente). */
export interface Ajuste { clave: string; valor: unknown; fecha?: string }
/** Lo que falta por subir al servidor: id de evento, o «ajuste:<clave>». */
export interface Pendiente { id: string }

export class BaseDatos extends Dexie {
  paquetes!: Table<PaqueteGuardado, string>;
  eventos!: Table<Evento, string>;
  ajustes!: Table<Ajuste, string>;
  pendientes!: Table<Pendiente, string>;
  constructor(nombre = 'brot') {
    super(nombre);
    this.version(1).stores({ paquetes: 'id', eventos: 'id, tipo, fecha', ajustes: 'clave' });
    // v2: cola de subida; lo que ya había se sube la primera vez
    this.version(2).stores({ pendientes: 'id' }).upgrade(async tx => {
      const ids = await tx.table('eventos').toCollection().primaryKeys();
      await tx.table('pendientes').bulkPut(ids.map(id => ({ id: String(id) })));
    });
  }
}
// Si estás viendo la sesión de otra persona, esta es SU base, aparte de la tuya (ver sesiones.ts).
export const bd = new BaseDatos(nombreBase(idSesionActiva()));

/** Ajustes que viajan entre dispositivos (el resto, como el id del dispositivo, son locales). */
export const SINCRONIZABLES = new Set(['examenes', 'simulacros', 'objetivo-dias', 'descanso-dias']);
/** Avisa de que hay algo nuevo que subir (lo escucha la sincronización). */
function avisarCambio() { if (typeof dispatchEvent === 'function') dispatchEvent(new Event('brot-cambio')); }
/** Avisa del evento recién guardado: la app lo añade a lo que tiene en memoria sin releer la base. */
function avisarEvento(e: Evento) { if (typeof dispatchEvent === 'function') dispatchEvent(new CustomEvent('brot-evento', { detail: e })); }

// ── Funciones ──────────────────────────────────────────────

/** Devuelve el identificador del dispositivo, lo crea si no existe. */
export async function idDispositivo(b: BaseDatos = bd): Promise<string> {
  const ajuste = await b.ajustes.get('dispositivo');
  if (ajuste && typeof ajuste.valor === 'string') return ajuste.valor;
  const id = crypto.randomUUID();
  await b.ajustes.put({ clave: 'dispositivo', valor: id });
  return id;
}

/** Registra un evento en la base de datos. */
export async function registrar(
  tipo: TipoEvento,
  datos: Record<string, unknown>,
  b: BaseDatos = bd,
): Promise<Evento> {
  const e = crearEvento(tipo, datos, await idDispositivo(b));
  await b.transaction('rw', b.eventos, b.pendientes, async () => { await b.eventos.put(e); await b.pendientes.put({ id: e.id }); });
  avisarEvento(e);
  avisarCambio();
  return e;
}

/** Devuelve todos los eventos ordenados por fecha. */
export async function todosLosEventos(b: BaseDatos = bd): Promise<Evento[]> {
  return b.eventos.orderBy('fecha').toArray();
}

/** Guarda un paquete de contenido. */
export async function guardarPaquete(
  paquete: Paquete,
  b: BaseDatos = bd,
): Promise<void> {
  await b.paquetes.put({ id: paquete.asignatura.id, paquete, importado: new Date().toISOString() });
}

/** Devuelve todos los paquetes guardados (solo el campo paquete). */
export async function paquetes(b: BaseDatos = bd): Promise<Paquete[]> {
  return (await b.paquetes.toArray()).map((p) => p.paquete);
}

/** Lee un ajuste, usando el valor por defecto si no existe. */
export async function ajuste<T>(
  clave: string,
  porDefecto: T,
  b: BaseDatos = bd,
): Promise<T> {
  const existente = await b.ajustes.get(clave);
  if (existente) return existente.valor as T;
  return porDefecto;
}

/** Guarda un ajuste con una clave y un valor arbitrario. */
export async function guardarAjuste(
  clave: string,
  valor: unknown,
  b: BaseDatos = bd,
): Promise<void> {
  await b.ajustes.put({ clave, valor, fecha: new Date().toISOString() });
  if (SINCRONIZABLES.has(clave)) { await b.pendientes.put({ id: `ajuste:${clave}` }); avisarCambio(); }
}
