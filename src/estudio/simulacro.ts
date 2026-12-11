// Exámenes de práctica: «Examen por temas» (test y V/F, nota con penalización) y «Simulacro con tiempo»
// (lo mismo con cronómetro y, si las hay, preguntas abiertas que se autoevalúan con la rúbrica).
import type { Actividad } from '../contenido/esquema.ts';
import { barajar, corregir, opcionesTest, porHistorial, type Visto } from './juego.ts';

export interface PreguntaExamen { actividad: Actividad; opciones?: string[]; orden?: number[] }
/** Respuesta: texto de la opción (test), boolean (V/F) o índices de la rúbrica marcados (abierta y caso). */
export type RespuestaExamen = string | boolean | number[] | undefined;

/** Minutos por pregunta en el simulacro con tiempo. */
export const MINUTOS_POR_PREGUNTA = { cerrada: 1, abierta: 5 } as const;
export const APROBADO = 5;

const cerrada = (a: Actividad) => a.tipo === 'test' || a.tipo === 'vf';
const abierta = (a: Actividad) => a.tipo === 'abierta' || a.tipo === 'caso';


/** Elige `n` preguntas (test y V/F; en simulacro también abiertas, como mucho una de cada cinco). Según el historial `h`,
 *  primero las no vistas y las falladas, y luego las vistas hace más tiempo; en test, las opciones no repiten el orden de la última vez. */
export function prepararExamen(acts: Actividad[], n: number, simulacro: boolean, azar: () => number = Math.random, h: Map<string, Visto> = new Map()): PreguntaExamen[] {
  const abiertas = simulacro ? porHistorial(acts.filter(abierta), a => a.id, h, azar).slice(0, Math.floor(n / 5)) : [];
  const cerradas = porHistorial(acts.filter(cerrada), a => a.id, h, azar).slice(0, n - abiertas.length);
  return [...barajar(cerradas, azar), ...abiertas].map(a => a.tipo === 'test' ? { actividad: a, ...opcionesTest(a, h.get(a.id)?.orden, azar) } : { actividad: a });
}

/** Minutos del simulacro según sus preguntas. */
export function duracion(ps: PreguntaExamen[]): number {
  return ps.reduce((m, p) => m + (abierta(p.actividad) ? MINUTOS_POR_PREGUNTA.abierta : MINUTOS_POR_PREGUNTA.cerrada), 0);
}

/** Lo que resta un fallo: 1/(opciones-1). En V/F hay 2 opciones, así que resta 1. */
export function penalizacion(p: PreguntaExamen): number {
  const opciones = p.actividad.tipo === 'test' ? (p.opciones?.length ?? p.actividad.distractores.length + 1) : 2;
  return 1 / (opciones - 1);
}

export interface Calificacion {
  aciertos: number; fallos: number; blancas: number;
  /** Puntos de las abiertas (fracción de la rúbrica marcada, de 0 a 1 cada una). */
  abiertas: number;
  nota: number; aprobado: boolean;
  /** Por pregunta: 'bien' | 'mal' | 'blanca' | 'abierta'. */
  detalle: ('bien' | 'mal' | 'blanca' | 'abierta')[];
}

export interface Reglas { aprobado: number; penaliza: boolean }
export const REGLAS: Reglas = { aprobado: APROBADO, penaliza: true };

export function calificar(ps: PreguntaExamen[], rs: RespuestaExamen[], reglas: Reglas = REGLAS): Calificacion {
  let puntos = 0, aciertos = 0, fallos = 0, blancas = 0, abiertas = 0;
  const detalle: Calificacion['detalle'] = [];
  ps.forEach((p, i) => {
    const r = rs[i];
    if (abierta(p.actividad)) {
      const rubrica = p.actividad.tipo === 'abierta' || p.actividad.tipo === 'caso' ? p.actividad.rubrica.length : 1;
      const v = Array.isArray(r) ? Math.min(1, new Set(r).size / rubrica) : 0;
      abiertas += v; puntos += v; detalle.push('abierta');
    } else if (r === undefined) { blancas++; detalle.push('blanca'); }
    else if (corregir(p.actividad, r)) { aciertos++; puntos++; detalle.push('bien'); }
    else { fallos++; if (reglas.penaliza) puntos -= penalizacion(p); detalle.push('mal'); }
  });
  const nota = ps.length ? Math.round(Math.max(0, Math.min(10, puntos / ps.length * 10)) * 100) / 100 : 0;
  return { aciertos, fallos, blancas, abiertas: Math.round(abiertas * 100) / 100, nota, aprobado: nota >= reglas.aprobado, detalle };
}
