// Estructura de un tema para el esquema y el mapa conceptual: qué conceptos aparecen en cada apartado
// (por sus enlaces [[id|texto]] en la teoría) y el árbol tema → subtemas → apartados → conceptos.
import type { Concepto, Paquete, Tema } from '../contenido/esquema.ts';

/** Ids de concepto enlazados en un texto o estructura cualquiera, en orden de aparición y sin repetir. */
export function enlaces(x: unknown): string[] {
  return [...new Set([...JSON.stringify(x).matchAll(/\[\[([a-z0-9-]+)/g)].map(m => m[1]!))];
}

export interface NodoApartado { id: string; numero: string; titulo: string; conceptos: Concepto[] }
export interface NodoSubtema { id: string; numero: string; titulo: string; ideas: string[]; apartados: NodoApartado[]; conceptos: Concepto[] }
export interface Arbol { tema: Tema; subtemas: NodoSubtema[] }

/** Árbol del tema. Cada concepto se coloca solo en el primer apartado donde aparece (no se repite en el mapa). */
export function arbol(p: Paquete, temaId: string): Arbol | null {
  const tema = p.temas.find(t => t.id === temaId);
  if (!tema) return null;
  const porId = new Map(p.conceptos.filter(c => c.estado !== 'borrador').map(c => [c.id, c]));
  const vistos = new Set<string>();
  // Un concepto va al apartado que lo enlaza con [[…]]; si no, al de su primera actividad; si no, al primero que nombra el término
  const porActividad = new Map<string, string>();
  for (const act of p.actividades ?? []) for (const c of act.conceptos ?? []) if (!porActividad.has(c)) porActividad.set(c, act.apartado);
  const plano = (x: unknown) => JSON.stringify(x).toLocaleLowerCase('ca');
  const subtemas = tema.subtemas.map(s => {
    const apartados = s.apartados.map(a => {
      const texto = plano(a.bloques);
      const candidatos = [
        ...enlaces(a.bloques),
        ...[...porId.keys()].filter(id => porActividad.get(id) === a.id),
        ...[...porId.values()].filter(c => c.termino.length >= 4 && !porActividad.has(c.id) && texto.includes(c.termino.toLocaleLowerCase('ca'))).map(c => c.id),
      ];
      const conceptos = [...new Set(candidatos)].filter(id => porId.has(id) && !vistos.has(id)).map(id => { vistos.add(id); return porId.get(id)!; });
      return { id: a.id, numero: a.numero, titulo: a.titulo, conceptos };
    });
    return { id: s.id, numero: s.numero, titulo: s.titulo, ideas: s.ideas ?? [], apartados, conceptos: apartados.flatMap(a => a.conceptos) };
  });
  return { tema, subtemas };
}

/** Posiciones en círculo (para el mapa): `n` puntos alrededor de (cx, cy), empezando arriba. */
export function circulo(n: number, cx: number, cy: number, r: number): { x: number; y: number }[] {
  return Array.from({ length: n }, (_, k) => {
    const ang = -Math.PI / 2 + (2 * Math.PI * k) / Math.max(n, 1);
    return { x: Math.round((cx + r * Math.cos(ang)) * 10) / 10, y: Math.round((cy + r * Math.sin(ang)) * 10) / 10 };
  });
}
