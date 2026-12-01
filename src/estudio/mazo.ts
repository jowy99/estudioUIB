// Tarjetas de Apuntes con repaso espaciado (FSRS): salen TODAS; primero las vencidas (la más
// atrasada antes), luego las nunca vistas y al final las demás por fecha de repaso. Así ninguna se queda sin rotar.
import { tarjetas } from './repaso.ts';
import type { Evento } from '../datos/eventos.ts';

export const idTarjeta = (concepto: string) => `tarjeta:${concepto}`;

export interface EnMazo { id: string; estado: 'toca' | 'nueva' | 'aprendida'; repaso: Date | null }

export function mazo(conceptos: string[], eventos: Evento[], ahora: Date = new Date()): EnMazo[] {
  const t = tarjetas(eventos);
  const r = conceptos.map(id => {
    const c = t.get(idTarjeta(id));
    return { id, estado: !c ? 'nueva' as const : c.due.getTime() <= ahora.getTime() ? 'toca' as const : 'aprendida' as const, repaso: c?.due ?? null };
  });
  const orden = { toca: 0, nueva: 1, aprendida: 2 };
  return r.sort((a, b) => orden[a.estado] - orden[b.estado] || (a.repaso?.getTime() ?? 0) - (b.repaso?.getTime() ?? 0));
}
