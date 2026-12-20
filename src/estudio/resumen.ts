import { malas, type Evento } from '../datos/eventos.ts';

export interface Misiones { respondidasHoy: number; leidoHoy: boolean; asignaturasSemana: number }

// Devuelve el lunes de la semana de d a las 00:00:00.000 hora local.
export function inicioSemana(d: Date): Date {
  const dia = d.getDay(); // 0=domingo, 1=lunes, …
  const diff = dia === 0 ? 6 : dia - 1;
  const lunes = new Date(d);
  lunes.setDate(lunes.getDate() - diff);
  lunes.setHours(0, 0, 0, 0);
  return lunes;
}

// true si a y b comparten año, mes y día en hora local.
export function mismoDia(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear()
    && a.getMonth() === b.getMonth()
    && a.getDate() === b.getDate();
}

// Array de 7 booleanos (lunes → domingo) de la semana de ahora.
export function diasEstudiados(eventos: Evento[], ahora: Date): boolean[] {
  const inicio = inicioSemana(ahora);
  const resultado: boolean[] = [false, false, false, false, false, false, false];

  for (const evento of eventos) {
    if (evento.tipo !== 'respuesta' && evento.tipo !== 'apartado-leido') continue;

    const fecha = new Date(evento.fecha);
    if (fecha < inicio || fecha >= new Date(inicio.getTime() + 7 * 86400000)) continue;

    const dia = fecha.getDay();
    const indice = dia === 0 ? 6 : dia - 1;
    resultado[indice] = true;
  }

  return resultado;
}

// IDs de actividad cuya última respuesta fue un fallo, ordenados de más reciente a más antigua.
export function erroresPendientes(eventos: Evento[]): string[] {
  // Última respuesta de cada actividad (por fecha); salen las que terminaron en fallo
  const ultima = new Map<string, Evento>();
  for (const e of eventos) {
    if (e.tipo !== 'respuesta') continue;
    const act = e.datos.actividad as string;
    if (act.startsWith('tarjeta:')) continue;   // las tarjetas de Apuntes tienen su propio repaso
    const prev = ultima.get(act);
    if (!prev || e.fecha > prev.fecha || (e.fecha === prev.fecha && e.id > prev.id)) ultima.set(act, e);
  }
  const fuera = malas(eventos);
  return [...ultima.entries()]
    .filter(([id, e]) => e.datos.acierto === false && !fuera.has(id))
    .sort((x, y) => (x[1].fecha < y[1].fecha ? 1 : x[1].fecha > y[1].fecha ? -1 : 0))
    .map(([id]) => id);
}

// Apartado del evento 'apartado-leido' más reciente, o null.
export function ultimoApartado(eventos: Evento[]): string | null {
  const leidos = eventos.filter(e => e.tipo === 'apartado-leido');
  if (leidos.length === 0) return null;

  const ultimo = leidos.reduce((a, b) => a.fecha > b.fecha ? a : b);
  return ultimo.datos.apartado as string;
}

// Resumen de misiones del día y la semana.
export function misiones(eventos: Evento[], ahora: Date): Misiones {
  const inicio = inicioSemana(ahora);

  let respondidasHoy = 0;
  let leidoHoy = false;
  const asignaturas = new Set<string>();

  for (const evento of eventos) {
    const fecha = new Date(evento.fecha);
    if (fecha < inicio) continue;

    if (evento.tipo === 'respuesta') {
      if (mismoDia(fecha, ahora)) respondidasHoy++;
      const asignatura = evento.datos.asignatura as string;
      if (asignatura) asignaturas.add(asignatura);
    }

    if (evento.tipo === 'apartado-leido') {
      if (mismoDia(fecha, ahora)) leidoHoy = true;
      const asignatura = evento.datos.asignatura as string;
      if (asignatura) asignaturas.add(asignatura);
    }
  }

  return {
    respondidasHoy,
    leidoHoy,
    asignaturasSemana: asignaturas.size,
  };
}
