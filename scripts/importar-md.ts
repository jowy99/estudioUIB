// Importador de apuntes en Markdown → teoría de un tema del paquete.
// Uso: node scripts/importar-md.ts <archivo.md> <prefijo>   (escribe el JSON por la salida estándar)
import { readFileSync } from 'node:fs';

type Bloque = Record<string, unknown>;
interface Apartado { id: string; numero: string; titulo: string; bloques: Bloque[]; esencial: string[] }
interface Subtema { id: string; numero: string; titulo: string; ideas: string[]; apartados: Apartado[] }
interface Concepto { id: string; termino: string; definicion: string }
export interface TemaImportado {
  tema: { id: string; numero: number; titulo: string; subtemas: Subtema[] };
  conceptos: Concepto[];
  fuentes: string[];
}

export const slug = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/l·l/g, 'll').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const sinNegrita = (s: string) => s.replace(/\*\*/g, '').trim();
const celdas = (fila: string) => fila.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());

/** Convierte las líneas de un trozo (sin encabezados) en bloques. */
function bloques(lineas: string[], tituloTabla: string): Bloque[] {
  const salida: Bloque[] = [];
  let i = 0;
  while (i < lineas.length) {
    const l = lineas[i]!.trim();
    if (!l || l === '---') { i++; continue; }
    if (l.startsWith('```')) {
      const dentro: string[] = [];
      i++;
      while (i < lineas.length && !lineas[i]!.trim().startsWith('```')) dentro.push(lineas[i++]!.replace(/\s+$/, ''));
      i++;
      salida.push({ tipo: 'esquema', texto: dentro.join('\n') });
      continue;
    }
    if (l.startsWith('|') && /^\|[\s:|-]+\|$/.test(lineas[i + 1]?.trim() ?? '')) {
      const cab = celdas(l);
      const filas: { cabecera: string; celdas: string[] }[] = [];
      i += 2;
      while (i < lineas.length && lineas[i]!.trim().startsWith('|')) {
        const c = celdas(lineas[i]!);
        filas.push({ cabecera: sinNegrita(c[0] ?? ''), celdas: c.slice(1) });
        i++;
      }
      salida.push({ tipo: 'tabla', titulo: tituloTabla, esquina: sinNegrita(cab[0] ?? ''), columnas: cab.slice(1), filas });
      continue;
    }
    const lista = /^(-|\*|\d+\.)\s+/.exec(l);
    if (lista) {
      const ordenada = /\d/.test(lista[1]!);
      const items: string[] = [];
      while (i < lineas.length && /^(-|\*|\d+\.)\s+/.test(lineas[i]!.trim())) {
        items.push(lineas[i]!.trim().replace(/^(-|\*|\d+\.)\s+/, ''));
        i++;
      }
      salida.push({ tipo: 'lista', ordenada, items });
      continue;
    }
    // Párrafo: líneas seguidas hasta una vacía, tabla o lista
    const par: string[] = [];
    while (i < lineas.length) {
      const x = lineas[i]!.trim();
      if (!x || x === '---' || x.startsWith('|') || /^(-|\*|\d+\.)\s+/.test(x)) break;
      par.push(x); i++;
    }
    const md = par.join(' ');
    const idea = /^\*\*Idea central:\*\*\s*/.exec(md);
    salida.push(idea ? { tipo: 'idea', md: md.slice(idea[0].length) } : { tipo: 'texto', md });
  }
  return salida;
}

/** Párrafos sueltos (para ideas, vocabulario y fuentes). */
function parrafos(lineas: string[]): string[] {
  const out: string[] = []; let act: string[] = [];
  for (const l of [...lineas, '']) {
    const x = l.trim();
    if (x && x !== '---') { if (/^\d+\.\s+/.test(x) && act.length) { out.push(act.join(' ')); act = []; } act.push(x); }
    else if (act.length) { out.push(act.join(' ')); act = []; }
  }
  return out;
}

export function importarMarkdown(md: string, prefijo: string): TemaImportado {
  const lineas = md.split(/\r?\n/);
  const h1 = lineas.find(l => /^#\s/.test(l)) ?? '';
  const mh1 = /^#\s+(?:T-?)?(\d+)\.\s*(.*)$/.exec(h1);
  const tema = { id: prefijo, numero: Number(mh1?.[1] ?? 0), titulo: (mh1?.[2] ?? h1.replace(/^#\s+/, '')).trim(), subtemas: [] as Subtema[] };
  const conceptos: Concepto[] = [];
  const fuentes: string[] = [];

  // Secciones de nivel 2 numeradas
  const secciones: { num: string; titulo: string; cuerpo: string[] }[] = [];
  for (const l of lineas) {
    const m = /^##\s+(\d+)\.\s*(.*)$/.exec(l);
    if (m) { secciones.push({ num: m[1]!, titulo: m[2]!.trim(), cuerpo: [] }); continue; }
    if (/^##\s/.test(l)) { secciones.push({ num: '', titulo: l.slice(3).trim(), cuerpo: [] }); continue; }  // Índex u otras: se ignoran
    secciones[secciones.length - 1]?.cuerpo.push(l);
  }

  for (const sec of secciones) {
    if (!sec.num) continue;
    if (/^Vocabulari/i.test(sec.titulo)) {
      for (const p of parrafos(sec.cuerpo)) {
        const m = /^\*\*(.+?):\*\*\s*(.+)$/.exec(p);
        if (m) conceptos.push({ id: slug(m[1]!), termino: m[1]!.trim(), definicion: m[2]!.trim() });
      }
      continue;
    }
    if (/^Fonts/i.test(sec.titulo)) {
      for (const p of parrafos(sec.cuerpo)) fuentes.push(sinNegrita(p.replace(/^\d+\.\s+/, '')).replace(/<(https?:[^>]+)>/g, '$1'));
      continue;
    }
    const sub: Subtema = { id: `${prefijo}-${sec.num}`, numero: sec.num, titulo: sec.titulo, ideas: [], apartados: [] };
    const inicio = sec.cuerpo.findIndex(l => /^###\s/.test(l));
    if (inicio < 0) {
      sub.apartados.push({ id: `${sub.id}-1`, numero: sec.num, titulo: sec.titulo, bloques: bloques(sec.cuerpo, sec.titulo), esencial: [] });
    } else {
      sub.ideas = parrafos(sec.cuerpo.slice(0, inicio));
      let ap: Apartado | null = null; let trozo: string[] = []; let tituloTabla = '';
      const cerrar = () => { if (ap) ap.bloques.push(...bloques(trozo, tituloTabla)); trozo = []; };
      for (const l of sec.cuerpo.slice(inicio)) {
        const m3 = /^###\s+([\d.]+?)\.?\s+(.*)$/.exec(l);
        const m4 = /^####\s+([\d.]+?)\.?\s+(.*)$/.exec(l);
        if (m3) {
          cerrar();
          ap = { id: `${prefijo}-${m3[1]!.replace(/\./g, '-')}`, numero: m3[1]!, titulo: m3[2]!.trim(), bloques: [], esencial: [] };
          sub.apartados.push(ap); tituloTabla = ap.titulo;
        } else if (m4 && ap) {
          cerrar();
          ap.bloques.push({ tipo: 'texto', md: `**${m4[1]}. ${m4[2]!.trim()}**` });
          tituloTabla = m4[2]!.trim();
        } else trozo.push(l);
      }
      cerrar();
    }
    sub.apartados = sub.apartados.filter(a => a.bloques.length > 0);
    tema.subtemas.push(sub);
  }
  return { tema, conceptos, fuentes };
}

if (import.meta.main) {
  const [archivo, prefijo] = process.argv.slice(2);
  if (!archivo || !prefijo) { console.error('Uso: node scripts/importar-md.ts <archivo.md> <prefijo>'); process.exit(1); }
  console.log(JSON.stringify(importarMarkdown(readFileSync(archivo, 'utf8'), prefijo), null, 2));
}
