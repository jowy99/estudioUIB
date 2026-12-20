// Motor de los juegos de preguntas: qué juegos hay para cada tema, preparar una partida y puntuarla.
import { malas } from '../datos/eventos.ts';
import type { Actividad, Paquete } from '../contenido/esquema.ts';
import type { Evento } from '../datos/eventos.ts';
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

/** Los paquetes con las preguntas marcadas como mal en borrador: así ningún juego las ofrece.
 *  Si no hay ninguna, devuelve la misma lista. */
export function sinMalas(paquetes: Paquete[], eventos: Evento[]): Paquete[] {
  const fuera = malas(eventos);
  if (!fuera.size) return paquetes;
  return paquetes.map(p => ({ ...p, actividades: p.actividades.map(a => fuera.has(a.id) ? { ...a, estado: 'borrador' as const } : a) }));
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

/** Lo último que se sabe de una pregunta según las respuestas registradas. */
export interface Visto { fecha: string; fallo: boolean; orden?: number[] }

/** Historial por clave (`datos.actividad` de los eventos «respuesta»): se queda con la respuesta más reciente. */
export function historial(eventos: Evento[]): Map<string, Visto> {
  const m = new Map<string, Visto>();
  for (const e of eventos) {
    if (e.tipo !== 'respuesta') continue;
    const id = e.datos.actividad;
    if (typeof id !== 'string') continue;
    const previo = m.get(id);
    if (previo && previo.fecha >= e.fecha) continue;
    const o = e.datos.orden;
    const orden = Array.isArray(o) && o.every(x => typeof x === 'number') ? (o as number[]) : undefined;
    m.set(id, { fecha: e.fecha, fallo: e.datos.acierto !== true, ...(orden ? { orden } : {}) });
  }
  return m;
}

/** Orden para elegir: primero las no vistas y las falladas la última vez (barajadas juntas);
 *  después las demás, de la vista hace más tiempo a la más reciente (los empates quedan barajados). */
export function porHistorial<T>(xs: T[], clave: (x: T) => string, h: Map<string, Visto>, azar: () => number = Math.random): T[] {
  const nuevas = barajar(xs.filter(x => { const v = h.get(clave(x)); return !v || v.fallo; }), azar);
  const vistas = barajar(xs.filter(x => { const v = h.get(clave(x)); return !!v && !v.fallo; }), azar)
    .sort((a, b) => h.get(clave(a))!.fecha.localeCompare(h.get(clave(b))!.fecha));
  return [...nuevas, ...vistas];
}

/** Baraja las opciones de una pregunta de test. `orden` son posiciones dentro de [correcta, ...distractores];
 *  si sale igual que `previo` (la última vez), se rota una posición para que el orden nunca se repita. */
export function opcionesTest(a: Extract<Actividad, { tipo: 'test' }>, previo?: number[], azar: () => number = Math.random): { opciones: string[]; orden: number[] } {
  const base = [a.correcta, ...a.distractores];
  let orden = barajar(base.map((_, i) => i), azar);
  if (previo && orden.length > 1 && previo.length === orden.length && previo.every((v, i) => v === orden[i])) orden = [...orden.slice(1), orden[0]!];
  return { opciones: orden.map(i => base[i]!), orden };
}

/** Elige `n` afirmaciones de verdadero/falso respetando el orden de `lista`: la mitad verdaderas (redondeando
 *  hacia arriba) y una de cada cinco rebuscadas (redondeando); si falta de algún grupo, se completa con lo que quede. */
export function equilibrarVF(lista: Actividad[], n: number): Actividad[] {
  type VF = Extract<Actividad, { tipo: 'vf' }>;
  const topeV = Math.ceil(n / 2), topeF = n - topeV, topeR = Math.round(n / 5);
  const vfs = lista.filter((a): a is VF => a.tipo === 'vf');
  const vr = vfs.filter(a => a.verdadera && a.rebuscada === true), vn = vfs.filter(a => a.verdadera && a.rebuscada !== true);
  const fr = vfs.filter(a => !a.verdadera && a.rebuscada === true), fn = vfs.filter(a => !a.verdadera && a.rebuscada !== true);
  const elegidas: VF[] = [];
  let v = 0, f = 0, r = 0, turnoV = true;
  while (r < topeR) {
    const puedeV = vr.length > 0 && v < topeV, puedeF = fr.length > 0 && f < topeF;
    if (!puedeV && !puedeF) break;
    if (puedeV && (turnoV || !puedeF)) { elegidas.push(vr.shift()!); v++; }
    else { elegidas.push(fr.shift()!); f++; }
    r++; turnoV = !turnoV;
  }
  while (v < topeV && vn.length > 0) { elegidas.push(vn.shift()!); v++; }
  while (f < topeF && fn.length > 0) { elegidas.push(fn.shift()!); f++; }
  for (const a of vfs) { if (elegidas.length >= n) break; if (!elegidas.includes(a)) elegidas.push(a); }
  const idx = new Map(lista.map((a, i) => [a.id, i] as const));
  return elegidas.sort((a, b) => (idx.get(a.id) ?? 0) - (idx.get(b.id) ?? 0));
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

export interface Pregunta { actividad: Actividad; opciones?: string[]; orden?: number[] }   // opciones barajadas y su orden para «test»

/** Prepara una partida de `n` preguntas del tipo, sin repetir ninguna. Van primero las de `prioridad`
 *  (ids de actividades falladas); después, según el historial `h`: no vistas y falladas, y luego las vistas hace más tiempo.
 *  En «vf» se equilibran verdaderas, falsas y rebuscadas; en «test» las opciones no repiten el orden de la última vez. */
export function partida(acts: Actividad[], tipo: Exclude<TipoJuego, 'relaciona'>, n: number, prioridad: string[] = [], azar: () => number = Math.random, h: Map<string, Visto> = new Map()): Pregunta[] {
  const delTipo = acts.filter(a => a.tipo === tipo);
  const primero = barajar(delTipo.filter(a => prioridad.includes(a.id)), azar);
  const resto = porHistorial(delTipo.filter(a => !prioridad.includes(a.id)), a => a.id, h, azar);
  const lista = [...primero, ...resto];
  const elegidas = tipo === 'vf' ? equilibrarVF(lista, n) : lista.slice(0, n);
  return elegidas.map(a => a.tipo === 'test' ? { actividad: a, ...opcionesTest(a, h.get(a.id)?.orden, azar) } : { actividad: a });
}

/** Repaso de fallos: mezcla test y verdadero/falso (los demás tipos no se juegan en Partida). */
export function sesionFallos(acts: Actividad[], errores: string[], n: number, azar: () => number = Math.random, h: Map<string, Visto> = new Map()): Pregunta[] {
  const falladas = acts.filter(a => (a.tipo === 'test' || a.tipo === 'vf') && errores.includes(a.id));
  return barajar(falladas, azar).slice(0, n)
    .map(a => a.tipo === 'test' ? { actividad: a, ...opcionesTest(a, h.get(a.id)?.orden, azar) } : { actividad: a });
}

/** Enlace al repaso de los fallos (test y V/F) de unos temas; null si no hay ninguno. */
export function enlaceFallos(paquetes: Paquete[], errores: string[], temas: string[]): { href: string; n: number } | null {
  if (!temas.length) return null;
  const n = sesionFallos(actividades(paquetes, { temas }), errores, Infinity).length;
  return n ? { href: `/jugar?tipo=test&solo=errores&temas=${temas.join(',')}&n=${n}`, n } : null;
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
