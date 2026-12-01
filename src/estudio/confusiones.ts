// «Confundes X con Y»: pares de conceptos que se mezclan al fallar. Cada respuesta fallada puede llevar
// `confundido` (id del concepto que se eligió por error). Solo cuenta un par si se repite (MINIMO veces).
import type { Evento } from '../datos/eventos.ts';

export const MINIMO = 2;
export interface Confusion { a: string; b: string; veces: number }

export function confusiones(eventos: Evento[], minimo = MINIMO): Confusion[] {
  const n = new Map<string, number>();
  for (const e of eventos) {
    if (e.tipo !== 'respuesta' || e.datos.acierto !== false || typeof e.datos.confundido !== 'string') continue;
    const cs = Array.isArray(e.datos.conceptos) ? e.datos.conceptos.map(String) : [];
    const a = cs[0], b = e.datos.confundido;
    if (!a || a === b) continue;
    const k = [a, b].sort().join('|');
    n.set(k, (n.get(k) ?? 0) + 1);
  }
  return [...n.entries()].filter(([, v]) => v >= minimo).sort((x, y) => y[1] - x[1])
    .map(([k, veces]) => { const [a, b] = k.split('|') as [string, string]; return { a, b, veces }; });
}
