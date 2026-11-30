// Fechas de examen que añade la persona (se guardan en los ajustes locales, clave 'examenes').

export interface FechaExamen { id: string; asignatura: string; titulo: string; fecha: string }   // fecha: AAAA-MM-DD

/** Días que faltan desde `hoy` hasta la fecha (0 = hoy; negativo = ya pasó). */
export function diasHasta(fecha: string, hoy: Date): number {
  const [a, m, d] = fecha.split('-').map(Number);
  const objetivo = Date.UTC(a!, m! - 1, d!);
  const base = Date.UTC(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  return Math.round((objetivo - base) / 86_400_000);
}

/** El examen más cercano que aún no ha pasado (incluido hoy), o null. */
export function proximo(lista: FechaExamen[], hoy: Date): FechaExamen | null {
  return lista.filter(e => diasHasta(e.fecha, hoy) >= 0).sort((a, b) => a.fecha.localeCompare(b.fecha))[0] ?? null;
}
