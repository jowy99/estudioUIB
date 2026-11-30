// Carga los paquetes de contenido y los eventos guardados, y los ofrece a las pantallas.
// Los paquetes incluidos en la web se validan y se copian en la base local la primera vez (o si cambian).
import { useEffect, useState } from 'preact/hooks';
import type { Paquete } from '../contenido/esquema.ts';
import { validarPaquete } from '../contenido/validar.ts';
import { bd, guardarPaquete, paquetes as paquetesGuardados, todosLosEventos } from './db.ts';
import type { Evento } from './eventos.ts';

export interface Datos { paquetes: Paquete[]; eventos: Evento[] }

// Paquetes que vienen con la web (cada uno en su propio fragmento, se carga bajo demanda)
const INCLUIDOS = [() => import('../../contenido/22123-ciencies-experimentals-1/paquete.json')];

async function cargar(): Promise<Datos> {
  for (const imp of INCLUIDOS) {
    const crudo = (await imp()).default;
    const r = validarPaquete(crudo);
    if (!r.ok) { console.error('Paquete incluido no válido', r.errores.slice(0, 5)); continue; }
    const guardado = await bd.paquetes.get(r.paquete.asignatura.id);
    if (!guardado || JSON.stringify(guardado.paquete) !== JSON.stringify(r.paquete)) await guardarPaquete(r.paquete);
  }
  return { paquetes: await paquetesGuardados(), eventos: await todosLosEventos() };
}

let cache: Promise<Datos> | null = null;
/** Vuelve a leer la base local (después de registrar eventos). */
export function recargarDatos() { cache = null; dispatchEvent(new Event('datos')); }

export function useDatos(): Datos | null {
  const [datos, setDatos] = useState<Datos | null>(null);
  useEffect(() => {
    let vivo = true;
    const leer = () => { (cache ??= cargar()).then(d => { if (vivo) setDatos(d); }); };
    leer();
    addEventListener('datos', leer);
    return () => { vivo = false; removeEventListener('datos', leer); };
  }, []);
  return datos;
}
