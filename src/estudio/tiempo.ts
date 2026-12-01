// Tiempo de estudio real a partir de los eventos: dentro de un día, los huecos entre
// eventos de hasta PAUSA minutos cuentan como estudio; un evento suelto cuenta 1 minuto.
import type { Evento } from '../datos/eventos.ts';

export const PAUSA = 5;
const dia = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Minutos estudiados por día (clave AAAA-MM-DD, hora local). */
export function minutosPorDia(eventos: Evento[]): Map<string, number> {
  const r = new Map<string, number>();
  const ts = eventos.map(e => new Date(e.fecha)).filter(d => !isNaN(+d)).sort((a, b) => +a - +b);
  for (let i = 0; i < ts.length; i++) {
    const k = dia(ts[i]!), prev = ts[i - 1];
    const hueco = prev && dia(prev) === k ? (+ts[i]! - +prev) / 60000 : Infinity;
    r.set(k, (r.get(k) ?? 0) + (hueco <= PAUSA ? hueco : 1));
  }
  for (const [k, v] of r) r.set(k, Math.round(v));
  return r;
}

/** Minutos de cada día de la semana actual (lunes a domingo). */
export function minutosSemana(eventos: Evento[], ahora: Date): number[] {
  const m = minutosPorDia(eventos);
  const lunes = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() - ((ahora.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => m.get(dia(new Date(lunes.getFullYear(), lunes.getMonth(), lunes.getDate() + i))) ?? 0);
}
