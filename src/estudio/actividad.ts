// «Tu actividad» en Juegos: semana, partidas, récords y conceptos para repasar (todo sale de los eventos).
import type { Paquete } from '../contenido/esquema.ts';
import { marcadorPorConcepto, type Evento } from '../datos/eventos.ts';
import { inicioSemana } from './resumen.ts';

export interface DatosPartida { juego: string; aciertos: number; total: number; temas?: string[] }   // evento 'sesion'
export interface Partida extends DatosPartida { fecha: string }

/** Partidas terminadas, de la más reciente a la más antigua. */
export function partidas(eventos: Evento[]): Partida[] {
  return eventos.filter(e => e.tipo === 'sesion' && typeof (e.datos as Partial<DatosPartida>).juego === 'string')
    .map(e => ({ ...(e.datos as unknown as DatosPartida), fecha: e.fecha }))
    .sort((a, b) => b.fecha.localeCompare(a.fecha));
}

/** Preguntas respondidas y % de aciertos desde el lunes. */
export function semana(eventos: Evento[], ahora: Date): { preguntas: number; aciertos: number } {
  const desde = inicioSemana(ahora).toISOString();
  const r = eventos.filter(e => e.tipo === 'respuesta' && e.fecha >= desde);
  const ok = r.filter(e => (e.datos as { acierto?: boolean }).acierto).length;
  return { preguntas: r.length, aciertos: r.length ? Math.round(ok / r.length * 100) : 0 };
}

/** Mejor resultado de un juego (aciertos) o null si no se ha jugado. */
export function record(eventos: Evento[], juego: string): number | null {
  const ps = partidas(eventos).filter(p => p.juego === juego);
  return ps.length ? Math.max(...ps.map(p => p.aciertos)) : null;
}

/** % de aciertos acumulado en un juego (para la barra de cada tarjeta). */
export function progresoJuego(eventos: Evento[], juego: string): number | null {
  const ps = partidas(eventos).filter(p => p.juego === juego);
  const total = ps.reduce((s, p) => s + p.total, 0);
  return total ? Math.round(ps.reduce((s, p) => s + p.aciertos, 0) / total * 100) : null;
}

/** Conceptos que más fallas (más fallos que aciertos), con su término, los peores primero. */
export function paraRepasar(paquetes: Paquete[], eventos: Evento[], max = 6): { id: string; termino: string; fallos: number }[] {
  const terminos = new Map(paquetes.flatMap(p => p.conceptos.map(c => [c.id, c.termino] as const)));
  return [...marcadorPorConcepto(eventos)]
    .filter(([id, m]) => m.fallos > m.aciertos && terminos.has(id))
    .sort((a, b) => b[1].fallos - a[1].fallos || b[1].ultima.localeCompare(a[1].ultima))
    .slice(0, max)
    .map(([id, m]) => ({ id, termino: terminos.get(id)!, fallos: m.fallos }));
}
