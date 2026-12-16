import type { Paquete } from '../contenido/esquema.ts';
import type { Evento } from '../datos/eventos.ts';

export interface Eleccion { id: string; fecha: string }

const apartados = (p: Paquete) => p.temas.flatMap(t => t.subtemas.flatMap(s => s.apartados.map(a => a.id)));

/** Asignatura a la que apuntan los parámetros de una ruta de juego, o null. */
export function asignaturaDeUrl(paquetes: Paquete[], q: URLSearchParams): string | null {
  const de = (clave: string, ids: (p: Paquete) => string[]) => {
    const pedidos = q.get(clave)?.split(',').filter(Boolean) ?? [];
    return paquetes.find(p => pedidos.length > 0 && ids(p).some(id => pedidos.includes(id)))?.asignatura.id;
  };
  return de('asig', p => [p.asignatura.id])
    ?? de('temas', p => p.temas.map(t => t.id))
    ?? de('concepto', p => p.conceptos.map(c => c.id))
    ?? de('conceptos', p => p.conceptos.map(c => c.id))
    ?? de('ids', p => p.actividades.map(a => a.id))
    ?? de('apartado', apartados)
    ?? de('diagrama', p => p.diagramas.map(d => d.id))
    ?? null;
}

/** Asignatura del evento más reciente de juego (respuesta o sesión). null si no hay. */
export function ultimaJugada(paquetes: Paquete[], eventos: Evento[]): string | null {
  const actividadMap = new Map(paquetes.flatMap(p => p.actividades.map(a => [a.id, p.asignatura.id] as const)));
  const conceptoMap = new Map(paquetes.flatMap(p => p.conceptos.map(c => [c.id, p.asignatura.id] as const)));
  const temaMap = new Map(paquetes.flatMap(p => p.temas.map(t => [t.id, p.asignatura.id] as const)));

  const idDeActividad = (id: string): string | null =>
    actividadMap.get(id) ?? conceptoMap.get(id) ?? null;
  const idDeConcepto = (id: string): string | null => conceptoMap.get(id) ?? null;
  const idDeTema = (id: string): string | null => temaMap.get(id) ?? null;

  for (const e of [...eventos].sort((a, b) => b.fecha.localeCompare(a.fecha))) {
    if (e.tipo === 'respuesta') {
      const d = e.datos as Record<string, unknown>;
      if (typeof d.actividad === 'string') { const r = idDeActividad(d.actividad); if (r) return r; }
      if (typeof d.concepto === 'string') { const r = idDeConcepto(d.concepto); if (r) return r; }
    }
    if (e.tipo === 'sesion') {
      const d = e.datos as Record<string, unknown>;
      const temas = d.temas as unknown[];
      if (Array.isArray(temas)) {
        for (const t of temas) {
          if (typeof t === 'string') { const r = idDeTema(t); if (r) return r; }
        }
      }
    }
  }
  return null;
}

/** Lo más reciente entre la última lectura de teoría y la elección a mano; null si no hay ninguna. */
export function asignaturaActual(paquetes: Paquete[], eventos: Evento[], eleccion: Eleccion | null): string | null {
  if (paquetes.length === 1) return paquetes[0]!.asignatura.id;

  const deApartado = new Map(paquetes.flatMap(p => apartados(p).map(a => [a, p.asignatura.id] as const)));
  let lectura: Eleccion | null = null;
  for (const e of eventos) {
    const id = e.tipo === 'apartado-leido' ? deApartado.get(e.datos.apartado as string) : undefined;
    if (id && (!lectura || e.fecha > lectura.fecha)) lectura = { id, fecha: e.fecha };
  }

  const elegida = eleccion && paquetes.some(p => p.asignatura.id === eleccion.id) ? eleccion : null;
  if (elegida && (!lectura || elegida.fecha > lectura.fecha)) return elegida.id;
  return lectura?.id ?? null;
}
