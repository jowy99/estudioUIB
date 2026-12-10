/** Lógica pura del horario de avisos push semanales. */

export type Horario = string[][];

export const MAX_HORAS = 6;

export const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'] as const;

export const HORARIO_DEFECTO: Horario = [
  ['19:15'],
  ['13:00', '19:15'],
  ['10:00', '14:00', '19:15'],
  ['10:00', '14:00', '19:15'],
  ['10:00', '14:00'],
  ['12:00', '16:00'],
  ['11:30', '17:20'],
];

/** Comprueba que `h` tenga formato HH:MM válido (00:00-23:59). */
export function horaValida(h: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(h);
}

/** Type-guard: `x` es un horario válido (7 días, horas ordenadas, sin repetir, ≤ MAX_HORAS). */
export function horarioValido(x: unknown): x is Horario {
  if (!Array.isArray(x) || x.length !== 7) return false;
  for (let d = 0; d < 7; d++) {
    const dia = x[d];
    if (!Array.isArray(dia)) return false;
    if (dia.length > MAX_HORAS) return false;
    const seen = new Set<string>();
    for (const h of dia) {
      if (typeof h !== 'string' || !horaValida(h)) return false;
      if (seen.has(h)) return false;
      seen.add(h);
    }
    // Comprobar orden
    for (let i = 1; i < dia.length; i++) {
      if (dia[i] < dia[i - 1]) return false;
    }
  }
  return true;
}

/** Devuelve una copia de `h` con `hora` añadida al día `dia`, ordenada. Si no se puede, devuelve `h` sin cambios. */
export function conHora(h: Horario, dia: number, hora: string): Horario {
  if (dia < 0 || dia > 6 || !horaValida(hora)) return h;
  const diaArr = h[dia] ?? [];
  if (diaArr.length >= MAX_HORAS) return h;
  if (diaArr.includes(hora)) return h;
  const copia = h.map(d => [...d]);
  copia[dia]! = [...diaArr, hora].sort();
  return copia;
}

/** Devuelve una copia de `h` sin `hora` del día `dia`. Si no estaba, devuelve `h` sin cambios. */
export function sinHora(h: Horario, dia: number, hora: string): Horario {
  const diaArr = h[dia] ?? [];
  if (!diaArr.includes(hora)) return h;
  const copia = h.map(d => [...d]);
  copia[dia]! = diaArr.filter(hh => hh !== hora);
  return copia;
}

/** Devuelve una copia de `h` con las horas del día `dia` repetidas en los 7 días. Si `dia` no es 0-6, devuelve `h` sin cambios. */
export function copiarADias(h: Horario, dia: number): Horario {
  if (!Number.isInteger(dia) || dia < 0 || dia > 6) return h;
  const horas = h[dia] ?? [];
  return h.map(() => [...horas]);
}

/** Número total de avisos en la semana. */
export function totalSemanal(h: Horario): number {
  return h.reduce((sum, dia) => sum + dia.length, 0);
}

/** Parsea un JSON de horario; si no es válido, devuelve una copia profunda del defecto. */
export function leerHorario(texto: string | null): Horario {
  try {
    const parsed = JSON.parse(texto ?? 'null');
    if (horarioValido(parsed)) return parsed;
  } catch {
    /* no es JSON válido */
  }
  return HORARIO_DEFECTO.map(d => [...d]);
}
