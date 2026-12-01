// Informe tras un simulacro: aciertos por tema y conceptos flojos (los de las preguntas falladas).
import type { Paquete } from '../contenido/esquema.ts';
import type { PreguntaExamen } from './simulacro.ts';

export interface InformeTema { id: string; titulo: string; aciertos: number; total: number }
export interface Informe { temas: InformeTema[]; flojos: string[]; falladas: string[] }

export function informe(ps: PreguntaExamen[], correctas: boolean[], paquetes: Paquete[]): Informe {
  const temaDe = new Map<string, { id: string; titulo: string }>();
  for (const p of paquetes) for (const t of p.temas) for (const s of t.subtemas) for (const a of s.apartados) temaDe.set(a.id, { id: t.id, titulo: `Tema ${t.numero}. ${t.titulo}` });
  const temas = new Map<string, InformeTema>();
  const cuenta = new Map<string, number>();
  const falladas: string[] = [];
  ps.forEach((p, i) => {
    const t = temaDe.get(p.actividad.apartado) ?? { id: '?', titulo: 'Otros' };
    const x = temas.get(t.id) ?? { ...t, aciertos: 0, total: 0 };
    x.total++; if (correctas[i]) x.aciertos++; else { falladas.push(p.actividad.id); for (const c of p.actividad.conceptos) cuenta.set(c, (cuenta.get(c) ?? 0) + 1); }
    temas.set(t.id, x);
  });
  return { temas: [...temas.values()].sort((a, b) => a.aciertos / a.total - b.aciertos / b.total), flojos: [...cuenta.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([c]) => c), falladas };
}
