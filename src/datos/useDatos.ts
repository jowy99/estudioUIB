// Carga los paquetes de contenido y los eventos guardados, y los ofrece a las pantallas.
// Los paquetes incluidos en la web se validan al compilar y se copian en la base local la primera vez (o si cambian).
import { useEffect, useState } from 'preact/hooks';
import type { Paquete } from '../contenido/esquema.ts';
import { ajuste, bd, guardarPaquete, paquetes as paquetesGuardados, todosLosEventos } from './db.ts';
import type { Evento } from './eventos.ts';
import { sinMalas } from '../estudio/juego.ts';
import type { FechaExamen } from '../estudio/examenes.ts';
import type { ConfigSimulacros } from '../estudio/simulacros.ts';
import { CONFIG_SIMULACROS } from '../estudio/simulacros.ts';

/** objetivo: días de estudio por semana para la racha (ajuste «objetivo-dias», 4 por defecto). */
/** descanso: días de descanso (0 = lunes … 6 = domingo; ajuste «descanso-dias», sábado y domingo por defecto). */
export interface Datos { paquetes: Paquete[]; eventos: Evento[]; examenes: FechaExamen[]; simulacros: ConfigSimulacros; objetivo: number; descanso: number[] }

// Paquetes que vienen con la web (cada uno en su propio fragmento, se carga bajo demanda)
const INCLUIDOS = [
  () => import('../../contenido/22123-ciencies-experimentals-1/paquete.json'),
  () => import('../../contenido/22121-educacio-fisica/paquete.json'),
];

async function cargar(): Promise<Datos> {
  for (const imp of INCLUIDOS) {
    // Validado al compilar (pnpm validar, se ejecuta antes de vite build)
    const paquete = (await imp()).default as unknown as Paquete;
    const guardado = await bd.paquetes.get(paquete.asignatura.id);
    if (!guardado || JSON.stringify(guardado.paquete) !== JSON.stringify(paquete)) await guardarPaquete(paquete);
  }
  return { paquetes: await paquetesGuardados(), eventos: await todosLosEventos(), examenes: await ajuste<FechaExamen[]>('examenes', []), simulacros: await ajuste('simulacros', CONFIG_SIMULACROS), objetivo: await ajuste<number>('objetivo-dias', 4), descanso: await ajuste<number[]>('descanso-dias', [5, 6]) };
}

let cache: Promise<Datos> | null = null;
/** Vuelve a leer la base local (después de registrar eventos). */
export function recargarDatos() { cache = null; dispatchEvent(new Event('datos')); }

// Un evento nuevo se añade a lo que ya está en memoria (lista nueva, sin releer la base): los cálculos
// guardan en caché por lista de eventos, así que la lista nunca se modifica, se sustituye.
if (typeof addEventListener === 'function') addEventListener('brot-evento', e => {
  const ev = (e as CustomEvent<Evento>).detail;
  if (!cache) return;
  cache = cache.then(d => d.eventos.some(x => x.id === ev.id) ? d : { ...d, eventos: [...d.eventos, ev] });
  dispatchEvent(new Event('datos'));
});

const vistas = new WeakMap<Datos, Datos>();   // una vez por lectura: las pantallas reciben siempre el mismo objeto
function visibles(d: Datos): Datos {
  let v = vistas.get(d);
  if (!v) { const paquetes = sinMalas(d.paquetes, d.eventos); vistas.set(d, v = paquetes === d.paquetes ? d : { ...d, paquetes }); }
  return v;
}

export function useDatos(): Datos | null {
  const [datos, setDatos] = useState<Datos | null>(null);
  useEffect(() => {
    let vivo = true;
    const leer = () => { (cache ??= cargar()).then(d => { if (vivo) setDatos(visibles(d)); }); };
    leer();
    addEventListener('datos', leer);
    return () => { vivo = false; removeEventListener('datos', leer); };
  }, []);
  return datos;
}
