// Cuándo conviene hacer el siguiente simulacro (exámenes que la persona se pone a sí misma).
// Por tema: al terminar de leerlo, a los 3 días; después a los 7, 14 y 30 (y cada 30).
// Si un simulacro sale por debajo de 6, se repite a los 2 días. General con todos los temas leídos, cada 14 días.
import type { Evento } from '../datos/eventos.ts';
import type { FechaExamen } from './examenes.ts';

export interface ConfigSimulacros { intervalos: number[]; general: number; aprobado: number; repetir: number; activo: boolean }
export const CONFIG_SIMULACROS: ConfigSimulacros = { intervalos: [3, 7, 14, 30], general: 14, aprobado: 6, repetir: 2, activo: true };

export interface TemaLectura { id: string; titulo: string; apartados: string[]; asignatura?: string }
export interface Sugerencia { temas: string[]; fecha: string; motivo: string; atrasada: boolean }

const DIA = 86_400_000;
const clave = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const inicio = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const mas = (d: Date, n: number) => new Date(inicio(d).getTime() + n * DIA);

interface Hecho { fecha: Date; temas: string[] | null; nota: number }

export function sugerencias(eventos: Evento[], temas: TemaLectura[], planificados: FechaExamen[], ahora: Date, cfg: ConfigSimulacros = CONFIG_SIMULACROS): Sugerencia[] {
  if (!cfg.activo) return [];
  const hoy = inicio(ahora);
  // Primera lectura de cada apartado
  const leido = new Map<string, Date>();
  for (const e of eventos) if (e.tipo === 'apartado-leido') {
    const id = String(e.datos.apartado), f = new Date(e.fecha);
    if (!leido.has(id) || f < leido.get(id)!) leido.set(id, f);
  }
  const hechos: Hecho[] = eventos.filter(e => e.tipo === 'sesion' && (e.datos.juego === 'examen' || e.datos.juego === 'simulacro'))
    .map(e => ({ fecha: new Date(e.fecha), temas: Array.isArray(e.datos.temas) ? e.datos.temas.map(String) : null, nota: Number(e.datos.nota ?? 0) }))
    .sort((a, b) => +a.fecha - +b.fecha);
  const planeado = (ids: string[]) => planificados.some(p => p.fecha >= clave(hoy) && (!p.temas?.length || ids.every(t => p.temas!.includes(t))));
  const r: Sugerencia[] = [];
  const poner = (ids: string[], f: Date, motivo: string) => {
    if (planeado(ids)) return;
    const atrasada = f < hoy;
    r.push({ temas: ids, fecha: clave(atrasada ? hoy : f), motivo, atrasada });
  };

  const terminados: { id: string; fin: Date }[] = [];
  for (const t of temas) {
    if (!t.apartados.length || !t.apartados.every(a => leido.has(a))) continue;
    const fin = new Date(Math.max(...t.apartados.map(a => +leido.get(a)!)));
    terminados.push({ id: t.id, fin });
    const suyos = hechos.filter(h => h.fecha >= fin && (h.temas === null || h.temas.includes(t.id)));
    const ultimo = suyos.at(-1);
    if (ultimo && ultimo.nota < cfg.aprobado) { poner([t.id], mas(ultimo.fecha, cfg.repetir), `Repetir ${t.titulo}: sacaste un ${ultimo.nota.toLocaleString('es-ES')}`); continue; }
    const n = suyos.length, intervalo = cfg.intervalos[Math.min(n, cfg.intervalos.length - 1)] ?? 7;
    poner([t.id], mas(ultimo?.fecha ?? fin, intervalo), n === 0 ? `Has terminado ${t.titulo}` : `Repaso de ${t.titulo} (${n + 1}.º simulacro)`);
  }
  if (terminados.length >= 2) {
    const ids = terminados.map(t => t.id);
    const generales = hechos.filter(h => h.temas === null || h.temas.length >= 2);
    const base = generales.at(-1)?.fecha ?? terminados.map(t => t.fin).sort((a, b) => +a - +b)[1]!;
    poner(ids, mas(base, cfg.general), 'Simulacro general de todo lo leído');
  }
  return r.sort((a, b) => a.fecha.localeCompare(b.fecha));
}
