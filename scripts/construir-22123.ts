// Construye el paquete de 22123 a partir del T4 (teoría) y las actividades migradas de 5Regnes.
// Las actividades se recolocan en el apartado del T4 que más vocabulario comparte con ellas;
// las que no encajan quedan en borrador (no se usan).
// Uso: node scripts/construir-22123.ts
import { readFileSync, writeFileSync } from 'node:fs';
import { importarMarkdown } from './importar-md.ts';

const FUENTE = 'fuentes/22123/T4_Els_grans_grups_d_organismes_CA.md';
const DESTINO = 'contenido/22123-ciencies-experimentals-1/paquete.json';
const MINIMO = 2;   // palabras significativas compartidas para darla por buena

// Capítulo antiguo de 5Regnes (t8-N) → capítulo del T4
const CAPITULO: Record<string, string> = { 't8-0': 't4-1', 't8-1': 't4-2', 't8-2': 't4-3', 't8-3': 't4-4', 't8-4': 't4-5', 't8-5': 't4-6', 't8-6': 't4-7' };

const VACIAS = new Set('aquest aquesta aquests aquestes perque perquè tambe també entre sense sobre segons poden pot tenen te són sont molt molts moltes altres altre quan com amb dels les els una uns unes cada totes tots tota tot mateix mateixa fals vertader cert certa'.split(' '));
const palabras = (s: string) => new Set(s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/l·l/g, 'll').split(/[^a-z]+/).filter(w => w.length >= 5 && !VACIAS.has(w)));

const viejo = JSON.parse(readFileSync(DESTINO, 'utf8'));
const t4 = importarMarkdown(readFileSync(FUENTE, 'utf8'), 't4');

const apartados = t4.tema.subtemas.flatMap(s => s.apartados.map(a => ({ s: s.id, a, w: palabras(`${a.titulo} ${JSON.stringify(a.bloques)}`) })));
// Peso de cada palabra: más raro en el tema, más significativo
const df = new Map<string, number>();
for (const x of apartados) for (const w of x.w) df.set(w, (df.get(w) ?? 0) + 1);

let aprobadas = 0;
const actividades = viejo.actividades.map((act: { id: string; apartado: string; estado?: string }) => {
  const prefijo = act.apartado.split('-').slice(0, 2).join('-');
  const cap = prefijo.startsWith('t4') ? prefijo : CAPITULO[prefijo];   // permite volver a ejecutarlo
  const { id: _i, apartado: _a, conceptos: _c, ...texto } = act as Record<string, unknown>;
  const w = palabras(JSON.stringify(texto));
  let mejor = { id: '', p: 0, n: 0 };
  for (const x of apartados) {
    if (x.s !== cap) continue;
    let p = 0, n = 0;
    for (const k of w) if (x.w.has(k)) { p += 1 / df.get(k)!; n++; }
    if (p > mejor.p) mejor = { id: x.a.id, p, n };
  }
  const encaja = mejor.n >= MINIMO;
  if (encaja) aprobadas++;
  return { ...act, apartado: mejor.id || apartados.find(x => x.s === cap)!.a.id, estado: encaja ? 'aprobado' : 'borrador' };
});

// Conceptos: vocabulario del T4 + los antiguos que usan las actividades (sin su apartado antiguo)
const usados = new Set(actividades.flatMap((a: { conceptos: string[] }) => a.conceptos));
const conceptos = [...t4.conceptos];
for (const c of viejo.conceptos) if (usados.has(c.id) && !conceptos.some(x => x.id === c.id)) { const { apartado: _, ...resto } = c; conceptos.push(resto); }

// Términos enlazados: la primera vez que sale un término del vocabulario del T4 en cada apartado
const escapar = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const terminos = t4.conceptos.map(c => ({ id: c.id, re: new RegExp(`(?<![\\p{L}·\\[|])(${escapar(c.termino)})(?![\\p{L}·\\]])`, 'iu') }));
let enlaces = 0;
for (const s of t4.tema.subtemas) for (const a of s.apartados) {
  const usados = new Set<string>();
  const enlazar = (md: string) => {
    for (const t of terminos) {
      if (usados.has(t.id)) continue;
      const nuevo = md.replace(t.re, `[[${t.id}|$1]]`);
      if (nuevo !== md) { usados.add(t.id); enlaces++; md = nuevo; }
    }
    return md;
  };
  for (const b of a.bloques as Record<string, unknown>[]) {
    if ((b.tipo === 'texto' || b.tipo === 'idea') && typeof b.md === 'string') b.md = enlazar(b.md);
    if (b.tipo === 'lista') b.items = (b.items as string[]).map(enlazar);
  }
}

// Diagramas (de scripts/migrar-celulas.ts) y dónde se muestran
const diagramas = ['diagramas-celulas.json', 'diagramas-t4.json'].flatMap(f => JSON.parse(readFileSync(`contenido/22123-ciencies-experimentals-1/${f}`, 'utf8')));
const DONDE: Record<string, string[]> = { 't4-1-1': ['cel-procariota', 'cel-animal', 'cel-vegetal'], 't4-2-1': ['cel-procariota'], 't4-5-1': ['cel-vegetal'], 't4-4-1': ['bolet'], 't4-4-7': ['bolet'], 't4-5-8': ['saba'], 't4-5-9': ['flor'] };
for (const s of t4.tema.subtemas) for (const a of s.apartados) for (const d of DONDE[a.id] ?? []) a.bloques.push({ tipo: 'diagrama', diagrama: d });

const paquete = {
  ...viejo,
  generado: { por: 'importación del T4 + actividades de 5Regnes recolocadas', fecha: new Date().toISOString().slice(0, 10), fuentes: [FUENTE] },
  temas: [{ ...t4.tema, subtemas: t4.tema.subtemas.map(s => ({ ...s, apartados: s.apartados.map(a => ({ ...a, origen: 'original', estado: 'aprobado' })) })) }],
  conceptos,
  actividades,
  diagramas,
};
writeFileSync(DESTINO, JSON.stringify(paquete, null, 2) + '\n');
console.log(`T4: ${apartados.length} apartados, ${enlaces} términos enlazados, ${conceptos.length} conceptos; actividades ${aprobadas}/${actividades.length} recolocadas, ${actividades.length - aprobadas} en borrador`);
