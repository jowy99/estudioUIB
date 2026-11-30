// Buscador: términos, apartados y preguntas de todos los paquetes, sin importar acentos.
import type { Actividad, Bloque, Paquete } from '../contenido/esquema.ts';

export interface Resultado {
  tipo: 'termino' | 'apartado' | 'pregunta';
  id: string;            // concepto.id, apartado.id o actividad.id
  titulo: string;        // término · «4.1. Títol» · enunciado de la pregunta
  extracto: string;      // definición · trozo del texto alrededor de la coincidencia · «Asignatura · 4.1»
  apartado?: string;     // a dónde llevar
  asignatura: string;    // paquete.asignatura.nombreCorto
}

/** Quita el Markdown permitido: negritas, cursivas y enlaces [[id|texto]]. */
const sinMarcas = (s: string) => s.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, id: string, t?: string) => t ?? id).replace(/\*+/g, '');

/** Minúsculas, sin acentos, «l·l» → «ll» y sin Markdown. */
export function normalizar(s: string): string {
  return sinMarcas(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/l·l/g, 'll');
}

const recortar = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);

/** Trozo del texto limpio alrededor de la primera coincidencia. Se busca en una versión normalizada
 *  carácter a carácter (misma longitud) para que las posiciones coincidan con el texto original. */
function extracto(limpio: string, consulta: string): string {
  const plano = limpio.normalize('NFD').replace(/[̀-ͯ]/g, '');   // NFD+quitar marcas puede cambiar la longitud…
  const base = plano.length === limpio.length ? plano.toLowerCase() : limpio.toLowerCase();   // …si cambia, usa el original
  const q = consulta.replace(/ll/g, 'l·l');
  let i = base.indexOf(consulta);
  if (i < 0) i = base.indexOf(q);
  if (i < 0) return recortar(limpio, 100);
  const ini = Math.max(0, i - 40), fin = Math.min(limpio.length, i + consulta.length + 60);
  return (ini > 0 ? '…' : '') + limpio.slice(ini, fin).trim() + (fin < limpio.length ? '…' : '');
}

function textoDeBloques(bloques: Bloque[]): string {
  return bloques.map(b => {
    switch (b.tipo) {
      case 'texto': case 'idea': case 'error': case 'aula': case 'desplegable': return b.md;
      case 'lista': return b.items.join(' · ');
      case 'tabla': return [b.titulo, ...b.columnas, ...b.filas.flatMap(f => [f.cabecera, ...f.celdas])].join(' · ');
      case 'contraste': return `${b.a.titulo}: ${b.a.md} · ${b.b.titulo}: ${b.b.md}`;
      default: return '';
    }
  }).join(' ');
}

const enunciado = (a: Actividad) => a.tipo === 'vf' ? a.afirmacion : a.tipo === 'clasificar' || a.tipo === 'ordenar' ? a.enunciado : a.pregunta;

export function buscar(paquetes: Paquete[], consulta: string, max = 30): Resultado[] {
  const q = normalizar(consulta).trim();
  if (q.length < 2) return [];
  const terminos: (Resultado & { empieza: boolean })[] = [], apartados: Resultado[] = [], preguntas: Resultado[] = [];

  for (const p of paquetes) {
    const asignatura = p.asignatura.nombreCorto;
    const numeros = new Map<string, string>();
    for (const c of p.conceptos) {
      const t = normalizar(c.termino);
      if (t.includes(q)) terminos.push({ tipo: 'termino', id: c.id, titulo: c.termino, extracto: recortar(sinMarcas(c.definicion), 120), apartado: c.apartado, asignatura, empieza: t.startsWith(q) });
    }
    for (const t of p.temas) for (const s of t.subtemas) for (const a of s.apartados) {
      numeros.set(a.id, a.numero);
      const limpio = sinMarcas(`${a.titulo}. ${textoDeBloques(a.bloques)}`);
      if (normalizar(limpio).includes(q)) apartados.push({ tipo: 'apartado', id: a.id, titulo: `${a.numero}. ${a.titulo}`, extracto: extracto(limpio, q), apartado: a.id, asignatura });
    }
    for (const a of p.actividades) {
      if (a.estado === 'borrador' || !normalizar(enunciado(a)).includes(q)) continue;
      preguntas.push({ tipo: 'pregunta', id: a.id, titulo: sinMarcas(enunciado(a)), extracto: `${asignatura} · ${numeros.get(a.apartado) ?? ''}`, apartado: a.apartado, asignatura });
    }
  }
  terminos.sort((a, b) => Number(b.empieza) - Number(a.empieza));
  return [...terminos.map(({ empieza: _, ...r }) => r), ...apartados, ...preguntas].slice(0, max);
}
