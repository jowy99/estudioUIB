// Motivación suave: racha semanal (objetivo de N días por semana, 1 protección al mes) y resumen de la semana en positivo.
import type { Paquete } from '../contenido/esquema.ts';
import type { Evento } from '../datos/eventos.ts';
import { diasEstudiados, inicioSemana } from './resumen.ts';

const SEMANA = 7 * 86400000;
/** Días distintos estudiados en cada semana (clave: lunes a las 0:00), en una sola pasada por lista de eventos. */
const indiceSemanas = new WeakMap<Evento[], Map<number, Set<number>>>();
function diasPorSemana(eventos: Evento[]): Map<number, Set<number>> {
  let m = indiceSemanas.get(eventos);
  if (m) return m;
  m = new Map();
  for (const e of eventos) {
    if (e.tipo !== 'respuesta' && e.tipo !== 'apartado-leido') continue;
    const f = new Date(e.fecha), lunes = inicioSemana(f).getTime();
    const s = m.get(lunes) ?? new Set<number>(); s.add(f.getDay()); m.set(lunes, s);
  }
  indiceSemanas.set(eventos, m);
  return m;
}
const hecha = (eventos: Evento[], lunes: Date, objetivo: number) => (diasPorSemana(eventos).get(lunes.getTime())?.size ?? 0) >= objetivo;

export interface Racha { semanas: number; protegidas: number; estaSemana: boolean }

/** Semanas seguidas cumpliendo el objetivo. La semana en curso suma si ya se cumplió y nunca rompe la racha.
 *  Una semana sin cumplir dentro de la racha se perdona si no se ha usado ya la protección de ese mes. */
export function racha(eventos: Evento[], ahora: Date, objetivo: number): Racha {
  const lunes = inicioSemana(ahora);
  const estaSemana = hecha(eventos, lunes, objetivo);
  const primera = eventos.reduce<string | null>((m, e) => (e.tipo === 'respuesta' || e.tipo === 'apartado-leido') && (!m || e.fecha < m) ? e.fecha : m, null);
  if (!primera) return { semanas: 0, protegidas: 0, estaSemana };
  const desde = inicioSemana(new Date(primera)).getTime();
  let semanas = estaSemana ? 1 : 0, protegidas = 0;
  const mesesUsados = new Set<string>();
  for (let t = lunes.getTime() - SEMANA; t >= desde; t -= SEMANA) {
    const l = new Date(t);
    if (hecha(eventos, l, objetivo)) { semanas++; continue; }
    const mes = `${l.getFullYear()}-${l.getMonth()}`;
    if (semanas > 0 && !mesesUsados.has(mes) && t > desde) { mesesUsados.add(mes); protegidas++; continue; }   // la protección no inicia una racha
    break;
  }
  return { semanas, protegidas, estaSemana };
}

export interface ResumenSemana {
  dias: number; apartados: number; preguntas: number; aciertos: number;
  /** Conceptos con al menos 3 respuestas esta semana y 80 % o más de aciertos. */
  dominados: { id: string; termino: string }[];
  /** Conceptos con más fallos que aciertos esta semana (como mucho 6). */
  repasar: { id: string; termino: string }[];
}

/** La semana de `ahora` (de lunes a domingo). */
export function resumenSemana(paquetes: Paquete[], eventos: Evento[], ahora: Date): ResumenSemana {
  const ini = inicioSemana(ahora).getTime(), fin = ini + SEMANA;
  const deSemana = eventos.filter(e => { const t = new Date(e.fecha).getTime(); return t >= ini && t < fin; });
  const apartados = new Set(deSemana.filter(e => e.tipo === 'apartado-leido').map(e => e.datos.apartado)).size;
  const resp = deSemana.filter(e => e.tipo === 'respuesta');
  const porConcepto = new Map<string, { a: number; f: number }>();
  for (const e of resp) for (const c of (Array.isArray(e.datos.conceptos) ? e.datos.conceptos as string[] : [])) {
    const m = porConcepto.get(c) ?? { a: 0, f: 0 }; if (e.datos.acierto === true) m.a++; else m.f++; porConcepto.set(c, m);
  }
  const termino = new Map(paquetes.flatMap(p => p.conceptos.map(c => [c.id, c.termino] as const)));
  const lista = (f: (m: { a: number; f: number }) => boolean) => [...porConcepto].filter(([id, m]) => termino.has(id) && f(m)).map(([id]) => ({ id, termino: termino.get(id)! }));
  return {
    dias: diasEstudiados(eventos, ahora).filter(Boolean).length,
    apartados,
    preguntas: resp.length,
    aciertos: resp.filter(e => e.datos.acierto === true).length,
    dominados: lista(m => m.a + m.f >= 3 && m.a / (m.a + m.f) >= 0.8),
    repasar: lista(m => m.f > m.a).slice(0, 6),
  };
}

/** Calendario .ics con las fechas de examen (para importarlo en Google Calendar o Calendario de Apple). */
export function ics(examenes: { id: string; titulo: string; fecha: string; asignatura: string }[], nombreAsig: (id: string) => string, ahora: Date = new Date()): string {
  const sello = ahora.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\n/g, '\\n');
  const dia = (f: string) => f.replace(/-/g, '');
  const siguiente = (f: string) => { const d = new Date(f + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10).replace(/-/g, ''); };
  const eventos = examenes.map(e => [
    'BEGIN:VEVENT', `UID:${e.id}@brot`, `DTSTAMP:${sello}`, `DTSTART;VALUE=DATE:${dia(e.fecha)}`, `DTEND;VALUE=DATE:${siguiente(e.fecha)}`,
    `SUMMARY:${esc(`${e.titulo} · ${nombreAsig(e.asignatura)}`)}`, 'END:VEVENT',
  ].join('\r\n'));
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Brot//Examenes//ES', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Exámenes (Brot)', ...eventos, 'END:VCALENDAR', ''].join('\r\n');
}
