// Plan hasta un simulacro: reparte los apartados sin leer de sus temas entre los días que quedan
// (el último día antes del simulacro es de repaso). Se recalcula cada vez, así se reajusta solo si un día no estudias.
import type { FechaExamen } from './examenes.ts';
import type { TemaLectura } from './simulacros.ts';

export interface DiaPlan { fecha: string; apartados: string[]; repaso: boolean }
const DIA = 86_400_000;
const clave = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function plan(sim: FechaExamen, temas: TemaLectura[], leidos: Set<string>, ahora: Date): DiaPlan[] {
  const hoy = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
  const [a, m, d] = sim.fecha.split('-').map(Number);
  const dias = Math.round((new Date(a!, m! - 1, d!).getTime() - hoy.getTime()) / DIA);
  if (dias <= 0) return [];
  const suyos = temas.filter(t => sim.temas?.length ? sim.temas.includes(t.id) : t.asignatura === sim.asignatura);
  const pendientes = suyos.flatMap(t => t.apartados).filter(x => !leidos.has(x));
  const lectura = Math.max(1, dias - 1);            // días para leer; el último, repaso
  const r: DiaPlan[] = [];
  let k = 0;
  for (let i = 0; i < dias; i++) {
    const fecha = clave(new Date(hoy.getTime() + i * DIA));
    if (i === dias - 1 && dias > 1) { r.push({ fecha, apartados: [], repaso: true }); continue; }
    const cuantos = Math.ceil((pendientes.length - k) / (lectura - i));
    r.push({ fecha, apartados: pendientes.slice(k, k + cuantos), repaso: k + cuantos >= pendientes.length });
    k += cuantos;
  }
  return r;
}
