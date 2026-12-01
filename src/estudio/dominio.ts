// Dominio por concepto (mapa de lo que dominas): últimas 5 respuestas que tocan el concepto.
import type { Evento } from '../datos/eventos.ts';

export type EstadoDominio = 'domina' | 'medias' | 'flojo' | 'nuevo';
export interface Dominio { aciertos: number; total: number; estado: EstadoDominio }
export const VENTANA = 5;

export function dominioConceptos(eventos: Evento[]): Map<string, Dominio> {
  const hist = new Map<string, boolean[]>();
  for (const e of [...eventos].filter(e => e.tipo === 'respuesta').sort((a, b) => a.fecha.localeCompare(b.fecha))) {
    const cs = Array.isArray(e.datos.conceptos) ? e.datos.conceptos.map(String) : [];
    for (const c of cs) hist.set(c, [...(hist.get(c) ?? []), e.datos.acierto === true].slice(-VENTANA));
  }
  const r = new Map<string, Dominio>();
  for (const [c, h] of hist) {
    const aciertos = h.filter(Boolean).length, total = h.length, ratio = aciertos / total;
    r.set(c, { aciertos, total, estado: ratio >= 0.8 && total >= 3 ? 'domina' : ratio < 0.5 ? 'flojo' : 'medias' });
  }
  return r;
}
export const dominioDe = (m: Map<string, Dominio>, id: string): Dominio => m.get(id) ?? { aciertos: 0, total: 0, estado: 'nuevo' };
