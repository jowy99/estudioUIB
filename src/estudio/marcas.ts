// Subrayados y notas de cada apartado, reconstruidos a partir de los eventos (nunca se borra nada:
// quitar un subrayado es otro evento que lo anula; la nota vigente es la última guardada).
import type { Evento } from '../datos/eventos.ts';

export interface Subrayado { id: string; apartado: string; texto: string; fecha: string }

const porFecha = (a: Evento, b: Evento) => a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0;

/** Subrayados vigentes (de un apartado o de todos), del más antiguo al más reciente. */
export function subrayados(eventos: Evento[], apartado?: string): Subrayado[] {
  const vivos = new Map<string, Subrayado>();
  for (const e of [...eventos].sort(porFecha)) {
    if (e.tipo !== 'subrayado') continue;
    const d = e.datos;
    if (typeof d.quita === 'string') { vivos.delete(d.quita); continue; }
    if (typeof d.apartado !== 'string' || typeof d.texto !== 'string' || !d.texto.trim()) continue;
    if (apartado && d.apartado !== apartado) continue;
    if ([...vivos.values()].some(s => s.apartado === d.apartado && s.texto === d.texto)) continue;   // el mismo texto, una vez
    vivos.set(e.id, { id: e.id, apartado: d.apartado, texto: d.texto, fecha: e.fecha });
  }
  return [...vivos.values()];
}

/** Nota vigente de un apartado ('' si no hay). */
export function nota(eventos: Evento[], apartado: string): string {
  let r = '';
  for (const e of [...eventos].sort(porFecha)) if (e.tipo === 'nota' && e.datos.apartado === apartado && typeof e.datos.texto === 'string') r = e.datos.texto;
  return r;
}

/** Apartados con nota no vacía, con su texto. */
export function notas(eventos: Evento[]): Map<string, string> {
  const r = new Map<string, string>();
  for (const e of [...eventos].sort(porFecha)) if (e.tipo === 'nota' && typeof e.datos.apartado === 'string' && typeof e.datos.texto === 'string') r.set(e.datos.apartado, e.datos.texto);
  for (const [k, v] of r) if (!v.trim()) r.delete(k);
  return r;
}

/** Texto seleccionado listo para guardar: espacios colapsados y sin bordes; vacío si es demasiado corto o largo. */
export function limpiarSeleccion(s: string): string {
  const t = s.replace(/\s+/g, ' ').trim();
  return t.length >= 3 && t.length <= 600 ? t : '';
}
