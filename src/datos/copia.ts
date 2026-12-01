// Copia de seguridad: exportar e importar todo lo de la persona (eventos y ajustes) en un archivo.
// Importar no borra nada: añade los eventos que falten (por id) y los ajustes más recientes.
import { bd, type BaseDatos } from './db.ts';
import type { Evento } from './eventos.ts';

const PROPIOS = (clave: string) => clave !== 'dispositivo' && clave !== 'sync-cursor';

export async function exportar(b: BaseDatos = bd): Promise<string> {
  const eventos = await b.eventos.toArray();
  const ajustes = (await b.ajustes.toArray()).filter(a => PROPIOS(a.clave));
  return JSON.stringify({ app: 'brot', version: 1, fecha: new Date().toISOString(), eventos, ajustes });
}

/** Devuelve cuántos eventos nuevos se añadieron. Lanza Error si el archivo no es una copia de Brot. */
export async function importar(texto: string, b: BaseDatos = bd): Promise<number> {
  let d: unknown;
  try { d = JSON.parse(texto); } catch { throw new Error('El archivo no es una copia de Brot.'); }
  const c = d as { app?: string; eventos?: unknown; ajustes?: unknown };
  if (c.app !== 'brot' || !Array.isArray(c.eventos) || !Array.isArray(c.ajustes)) throw new Error('El archivo no es una copia de Brot.');
  const eventos = (c.eventos as Evento[]).filter(e => e && typeof e.id === 'string' && typeof e.tipo === 'string' && typeof e.fecha === 'string');
  const existentes = new Set(await b.eventos.where('id').anyOf(eventos.map(e => e.id)).primaryKeys());
  const nuevos = eventos.filter(e => !existentes.has(e.id));
  await b.eventos.bulkPut(nuevos);
  for (const a of c.ajustes as { clave: string; valor: unknown; fecha?: string }[]) {
    if (!a || typeof a.clave !== 'string' || !PROPIOS(a.clave)) continue;
    const local = await b.ajustes.get(a.clave);
    if (!local || (a.fecha ?? '') > (local.fecha ?? '')) await b.ajustes.put({ clave: a.clave, valor: a.valor, ...(a.fecha ? { fecha: a.fecha } : {}) });
  }
  return nuevos.length;
}
