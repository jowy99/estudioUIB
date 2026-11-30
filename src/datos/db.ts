// Base de datos local con Dexie.
import Dexie, { type Table } from 'dexie';
import type { Paquete } from '../contenido/esquema.ts';
import { crearEvento, type Evento, type TipoEvento } from './eventos.ts';

export interface PaqueteGuardado { id: string; paquete: Paquete; importado: string }   // id = paquete.asignatura.id
export interface Ajuste { clave: string; valor: unknown }

export class BaseDatos extends Dexie {
  paquetes!: Table<PaqueteGuardado, string>;
  eventos!: Table<Evento, string>;
  ajustes!: Table<Ajuste, string>;
  constructor(nombre = 'brot') {
    super(nombre);
    this.version(1).stores({ paquetes: 'id', eventos: 'id, tipo, fecha', ajustes: 'clave' });
  }
}
export const bd = new BaseDatos();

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
  await b.eventos.put(e);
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
  await b.ajustes.put({ clave, valor: porDefecto });
  return porDefecto;
}

/** Guarda un ajuste con una clave y un valor arbitrario. */
export async function guardarAjuste(
  clave: string,
  valor: unknown,
  b: BaseDatos = bd,
): Promise<void> {
  await b.ajustes.put({ clave, valor });
}
