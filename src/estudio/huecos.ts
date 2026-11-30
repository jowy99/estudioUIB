// «Completa los huecos»: frases de los apuntes con un término del vocabulario oculto.
// Se generan solas a partir de los enlaces [[id|texto]] del texto de cada apartado.
import type { Paquete } from '../contenido/esquema.ts';

export interface Hueco { id: string; apartado: string; concepto: string; antes: string; despues: string; correcta: string; opciones: string[] }

const ENLACE = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g;
const limpio = (s: string) => s.replace(ENLACE, (_, id: string, t?: string) => t ?? id).replace(/\*+/g, '').replace(/\s+/g, ' ');
const frases = (md: string) => md.split(/(?<=[.!?])\s+(?=[A-ZÀ-Ý«(])/);
const clave = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Todos los huecos posibles (una frase por enlace, la primera vez que sale cada concepto en el apartado). */
export function huecos(paquetes: Paquete[], temas?: string[]): Hueco[] {
  const r: Hueco[] = [];
  for (const p of paquetes) for (const t of p.temas) {
    if (temas && !temas.includes(t.id)) continue;
    for (const s of t.subtemas) {
      // términos visibles del subtema: sirven de distractores
      const textos = new Map<string, string>();
      const items: Omit<Hueco, 'opciones'>[] = [];
      for (const a of s.apartados) {
        const vistos = new Set<string>();
        for (const b of a.bloques ?? []) {
          if (b.tipo !== 'texto' && b.tipo !== 'idea') continue;
          for (const f of frases(b.md)) {
            for (const m of f.matchAll(ENLACE)) {
              const id = m[1]!, visible = (m[2] ?? id).trim();
              textos.set(clave(visible), visible);
              if (vistos.has(id)) continue;
              const antes = limpio(f.slice(0, m.index)), despues = limpio(f.slice(m.index! + m[0].length));
              const largo = antes.length + visible.length + despues.length;
              if (largo < 40 || largo > 230 || antes.trim().length + despues.trim().length < 25) continue;
              vistos.add(id);
              items.push({ id: `hueco:${a.id}:${id}`, apartado: a.id, concepto: id, antes, despues, correcta: visible });
            }
          }
        }
      }
      for (const it of items) {
        const otros = [...textos.values()].filter(x => clave(x) !== clave(it.correcta)).slice(0, 12);
        if (otros.length < 2) continue;
        r.push({ ...it, opciones: [it.correcta, ...otros] });
      }
    }
  }
  return r;
}
