// Conceptos que enseña «Definiciones» en un juego: los que declara la actividad más cualquier término
// del glosario que aparezca en su enunciado u opciones (sin mirar la explicación). Máximo 8.
import type { Actividad, Concepto } from '../contenido/esquema.ts';

const IGNORAR = new Set(['id', 'apartado', 'tipo', 'estado', 'conceptos', 'explicacion']);
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

function textos(v: unknown, fuera: string[]): void {
  if (typeof v === 'string') fuera.push(v);
  else if (Array.isArray(v)) for (const x of v) textos(x, fuera);
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (!IGNORAR.has(k)) textos(x, fuera);
}

export function conceptosDe(a: Actividad, todos: Concepto[]): Concepto[] {
  const declarados = todos.filter(c => a.conceptos.includes(c.id));
  const ya = new Set(declarados.map(c => c.id));
  const piezas: string[] = [];
  textos(a, piezas);
  const texto = ` ${norm(piezas.join(' · '))} `;
  const hallados = todos.filter(c => {
    const t = norm(c.termino);
    return !ya.has(c.id) && t.length > 3 && new RegExp(`[^a-z0-9]${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}s?[^a-z0-9]`).test(texto);
  });
  return [...declarados, ...hallados].slice(0, 8);
}
