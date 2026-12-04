// Motor de los juegos de preguntas: qué juegos hay para cada tema, preparar una partida y puntuarla.
import type { Actividad, Paquete } from '../contenido/esquema.ts';
import { huecos } from './huecos.ts';

export type TipoJuego = 'test' | 'vf' | 'clasificar' | 'ordenar' | 'relaciona' | 'huecos';

/** Lo que pide cada juego para poder jugarse con un conjunto de contenido. */
const MINIMO: Record<TipoJuego, number> = { test: 3, vf: 3, clasificar: 1, ordenar: 1, relaciona: 4, huecos: 3 };

export interface Filtro { asignatura?: string; temas?: string[]; apartados?: string[] }

/** Apartados que entran en el filtro (todos si no se indica nada). */
function apartadosDe(p: Paquete, f: Filtro): Set<string> {
  const ids = new Set<string>();
  for (const t of p.temas) {
    if (f.temas && !f.temas.includes(t.id)) continue;
    for (const s of t.subtemas) for (const a of s.apartados) if (!f.apartados || f.apartados.includes(a.id)) ids.add(a.id);
  }
  return ids;
}

/** Actividades jugables (no borrador) de los paquetes que pasan el filtro. */
export function actividades(paquetes: Paquete[], f: Filtro = {}): Actividad[] {
  return paquetes.filter(p => !f.asignatura || p.asignatura.id === f.asignatura)
    .flatMap(p => { const ids = apartadosDe(p, f); return p.actividades.filter(a => a.estado !== 'borrador' && ids.has(a.apartado)); });
}

/** Conceptos con definición de los apartados del filtro (para «Relaciona»). */
export function conceptos(paquetes: Paquete[], f: Filtro = {}) {
  const usados = new Set(actividades(paquetes, f).flatMap(a => a.conceptos));
  return paquetes.filter(p => !f.asignatura || p.asignatura.id === f.asignatura)
    .flatMap(p => p.conceptos.filter(c => c.estado !== 'borrador' && (usados.has(c.id) || (c.apartado && apartadosDe(p, f).has(c.apartado)))));
}

/** Cuántos elementos hay para cada juego; un juego solo se ofrece si llega al mínimo. */
export function disponibles(paquetes: Paquete[], f: Filtro = {}): Record<TipoJuego, number> {
  const acts = actividades(paquetes, f);
  const n = (t: Actividad['tipo']) => acts.filter(a => a.tipo === t).length;
  const r: Record<TipoJuego, number> = { test: n('test'), vf: n('vf'), clasificar: n('clasificar'), ordenar: n('ordenar'), relaciona: conceptos(paquetes, f).length, huecos: huecos(paquetes.filter(p => !f.asignatura || p.asignatura.id === f.asignatura), f.temas).length };
  for (const k of Object.keys(r) as TipoJuego[]) if (r[k] < MINIMO[k]) r[k] = 0;
  return r;
}

/** Barajado reproducible si se da una semilla (para pruebas); aleatorio si no. */
export function barajar<T>(xs: T[], azar: () => number = Math.random): T[] {
  const r = [...xs];
  for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(azar() * (i + 1)); [r[i], r[j]] = [r[j]!, r[i]!]; }
  return r;
}

/** Generador simple con semilla (mulberry32). */
export function conSemilla(semilla: number): () => number {
  let a = semilla >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Azar de una pantalla de juego: con `?semilla=N` es reproducible (solo pruebas); sin ella, `Math.random`. */
export function azarDe(q: URLSearchParams): () => number {
  const v = q.get('semilla');
  if (v === null || v.trim() === '') return Math.random;
  const n = Number(v);
  return Number.isFinite(n) ? conSemilla(n) : Math.random;
}

/** Texto que se pregunta en cada tipo de actividad (en «caso», la situación y la pregunta). */
export function enunciado(a: Actividad): string {
  switch (a.tipo) {
    case 'vf': return a.afirmacion;
    case 'test': case 'abierta': return a.pregunta;
    case 'caso': return `${a.situacion}\n\n${a.pregunta}`;
    default: return a.enunciado;
  }
}

export interface Pregunta { actividad: Actividad; opciones?: string[] }   // opciones barajadas para «test»

/** Prepara una partida: elige `n` actividades del tipo y baraja preguntas y opciones.
 *  Si se dan `prioridad` (ids de actividades falladas), van primero. */
export function partida(acts: Actividad[], tipo: Exclude<TipoJuego, 'relaciona'>, n: number, prioridad: string[] = [], azar: () => number = Math.random): Pregunta[] {
  const delTipo = acts.filter(a => a.tipo === tipo);
  const primero = barajar(delTipo.filter(a => prioridad.includes(a.id)), azar);
  const resto = barajar(delTipo.filter(a => !prioridad.includes(a.id)), azar);
  return [...primero, ...resto].slice(0, n).map(a => a.tipo === 'test' ? { actividad: a, opciones: barajar([a.correcta, ...a.distractores], azar) } : { actividad: a });
}

/** ¿Es correcta la respuesta? test: texto de la opción; vf: boolean; ordenar: pasos en orden;
 *  clasificar: categoría elegida para cada elemento (mismo orden que `elementos`). */
export function corregir(a: Actividad, respuesta: unknown): boolean {
  switch (a.tipo) {
    case 'test': return respuesta === a.correcta;
    case 'vf': return respuesta === a.verdadera;
    case 'ordenar': return Array.isArray(respuesta) && respuesta.length === a.pasos.length && respuesta.every((p, i) => p === a.pasos[i]);
    case 'clasificar': return Array.isArray(respuesta) && respuesta.length === a.elementos.length && respuesta.every((c, i) => c === a.elementos[i]!.categoria);
    default: return false;   // abierta y caso se corrigen con rúbrica, no aquí
  }
}

/** Nota de examen sobre 10 con penalización por fallo (las no respondidas no restan). */
export function nota(aciertos: number, fallos: number, total: number, penalizacion = 0.25): number {
  if (total <= 0) return 0;
  const bruta = (aciertos - fallos * penalizacion) / total * 10;
  return Math.round(Math.max(0, Math.min(10, bruta)) * 100) / 100;
}
