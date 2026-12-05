// «¿Por qué? Ver en la teoría»: una sola función decide a qué apartado se va y qué se marca, para todos los juegos.
import type { Concepto } from '../contenido/esquema.ts';

/** Lo mínimo que hace falta de lo que se contesta: una actividad, un hueco, una pregunta de examen… */
export interface OrigenPorQue { id: string; apartado: string; conceptos: string[] }

/**
 * Dirección de la teoría que explica la respuesta.
 * - Concepto: el primero de `origen.conceptos` que exista en `conceptos`. Con él se va a SU apartado (o, si no lo tiene, al del origen) y se pasan `resaltar` (su término), `c` (su id) y `a` (id del origen).
 * - Sin concepto: apartado del origen y solo `a`.
 * - `volver`: si se da, se añade al final para que la teoría ofrezca volver a la partida.
 */
export function destinoPorQue(origen: OrigenPorQue, conceptos: Concepto[], volver?: string): string {
  const c = origen.conceptos.map(id => conceptos.find(k => k.id === id)).find((k): k is Concepto => k !== undefined);
  const q: string[] = [];
  if (c) q.push(`resaltar=${encodeURIComponent(c.termino)}`, `c=${encodeURIComponent(c.id)}`);
  q.push(`a=${encodeURIComponent(origen.id)}`);
  if (volver) q.push(`volver=${encodeURIComponent(volver)}`);
  return `/teoria/${c?.apartado ?? origen.apartado}?${q.join('&')}`;
}

/** Texto visible de un pasaje escrito en Markdown: sin negritas, cursivas ni corchetes de enlace. */
export function pasajePlano(s: string): string {
  return s
    .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, '$2')
    .replace(/\[\[([^\]]+)\]\]/g, '$1')
    .replace(/\*+/g, '');
}
