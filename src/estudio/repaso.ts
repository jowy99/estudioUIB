// Repaso espaciado (FSRS). El estado de cada pregunta no se guarda: se recalcula a partir de las
// respuestas registradas (acierto = «bien», fallo = «otra vez»), así funciona igual al sincronizar.
import { createEmptyCard, fsrs, Rating, type Card } from 'ts-fsrs';
import type { Actividad } from '../contenido/esquema.ts';
import type { Evento } from '../datos/eventos.ts';
import { barajar } from './juego.ts';

/** Sin pasos de minutos: aquí se estudia por sesiones, no se repasa la misma tarjeta a los 10 minutos. */
const planificador = fsrs({ enable_fuzz: false, learning_steps: [], relearning_steps: [] });

/** Preguntas por minuto de repaso (unos 20 s cada una). */
export const POR_MINUTO = 3;
/** Tipos que entran en el repaso: los que se corrigen solos y caben en la pantalla de partida. */
const TIPOS = new Set<Actividad['tipo']>(['test', 'vf']);

/** Tarjeta FSRS de cada actividad respondida, reproduciendo sus respuestas en orden (una vez por lista de eventos). */
const cache = new WeakMap<Evento[], Map<string, Card>>();
/** Último cálculo: si la lista nueva es la anterior más eventos posteriores, solo se procesan los nuevos. */
let ultimo: { lista: Evento[]; mapa: Map<string, Card>; fecha: string } | null = null;
export function tarjetas(eventos: Evento[]): Map<string, Card> {
  const hecho = cache.get(eventos);
  if (hecho) return hecho;
  const n = ultimo?.lista.length ?? 0;
  const anade = ultimo && n > 0 && eventos.length >= n && eventos[n - 1] === ultimo.lista[n - 1] && eventos.slice(n).every(e => e.fecha >= ultimo!.fecha);
  const r = anade ? new Map(ultimo!.mapa) : new Map<string, Card>();
  const resp = (anade ? eventos.slice(n) : eventos).filter(e => e.tipo === 'respuesta' && typeof e.datos.actividad === 'string')
    .sort((a, b) => a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : 0);
  for (const e of resp) {
    const id = e.datos.actividad as string, cuando = new Date(e.fecha);
    const antes = r.get(id) ?? createEmptyCard(cuando);
    r.set(id, planificador.next(antes, cuando, e.datos.acierto === true ? Rating.Good : Rating.Again).card);
  }
  cache.set(eventos, r);
  const fecha = eventos.reduce((m, e) => e.fecha > m ? e.fecha : m, ultimo && anade ? ultimo.fecha : '');
  ultimo = { lista: eventos, mapa: r, fecha };
  return r;
}

export interface Repaso { pendientes: Actividad[]; nuevas: Actividad[] }

/** Lo que toca repasar hoy (vencidas, la que más tiempo lleva vencida primero) y lo que aún no se ha respondido nunca. */
export function estadoRepaso(acts: Actividad[], eventos: Evento[], ahora: Date = new Date()): Repaso {
  const t = tarjetas(eventos);
  const validas = acts.filter(a => TIPOS.has(a.tipo));
  const pendientes = validas.filter(a => { const c = t.get(a.id); return c && c.due.getTime() <= ahora.getTime(); })
    .sort((a, b) => t.get(a.id)!.due.getTime() - t.get(b.id)!.due.getTime());
  const nuevas = validas.filter(a => !t.has(a.id));
  return { pendientes, nuevas };
}

/** Sesión de `minutos`: primero las pendientes y, si sobra sitio, preguntas nuevas al azar. */
export function sesionRepaso(acts: Actividad[], eventos: Evento[], minutos: number, ahora: Date = new Date(), azar: () => number = Math.random): Actividad[] {
  const n = Math.max(1, Math.round(minutos * POR_MINUTO));
  const { pendientes, nuevas } = estadoRepaso(acts, eventos, ahora);
  return [...pendientes.slice(0, n), ...barajar(nuevas, azar)].slice(0, n);
}
