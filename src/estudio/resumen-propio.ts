// «Mi resumen»: lo subrayado y las notas de cada apartado, en el orden del temario.
import type { Paquete } from '../contenido/esquema.ts';
import type { Evento } from '../datos/eventos.ts';

export interface ApartadoResumen { id: string; titulo: string; subrayados: string[]; nota: string }
export interface TemaResumen { id: string; titulo: string; asignatura: string; apartados: ApartadoResumen[] }

export function miResumen(paquetes: Paquete[], eventos: Evento[]): TemaResumen[] {
  const quitados = new Set(eventos.filter(e => e.tipo === 'subrayado' && typeof e.datos.quita === 'string').map(e => String(e.datos.quita)));
  const sub = new Map<string, string[]>(), nota = new Map<string, string>();
  for (const e of [...eventos].sort((a, b) => a.fecha.localeCompare(b.fecha))) {
    const ap = typeof e.datos.apartado === 'string' ? e.datos.apartado : null;
    if (!ap) continue;
    if (e.tipo === 'subrayado' && typeof e.datos.texto === 'string' && !quitados.has(e.id)) sub.set(ap, [...(sub.get(ap) ?? []), e.datos.texto]);
    if (e.tipo === 'nota' && typeof e.datos.texto === 'string') nota.set(ap, e.datos.texto.trim());
  }
  const r: TemaResumen[] = [];
  for (const p of paquetes) for (const t of p.temas) {
    const apartados = t.subtemas.flatMap(s => s.apartados).map(a => ({ id: a.id, titulo: `${a.numero}. ${a.titulo}`, subrayados: sub.get(a.id) ?? [], nota: nota.get(a.id) ?? '' }))
      .filter(a => a.subrayados.length || a.nota);
    if (apartados.length) r.push({ id: t.id, titulo: `Tema ${t.numero}. ${t.titulo}`, asignatura: p.asignatura.nombreCorto, apartados });
  }
  return r;
}
