// Propone, para cada actividad, la frase del apartado que mejor la explica (campo `pasaje`).
// Uso: node --experimental-strip-types scripts/sugerir-pasajes.ts [paquete.json]
// Escribe docs/pasajes-sugeridos.md (tabla para revisar) y docs/pasajes.json ({ idActividad: pasaje }, editable).
// No toca el paquete: aplicarlo es otro paso, tras la revisión.
import { readFileSync, writeFileSync } from 'node:fs';

const ruta = process.argv.slice(2).find(a => !a.startsWith('--')) ?? 'contenido/22123-ciencies-experimentals-1/paquete.json';
const p = JSON.parse(readFileSync(ruta, 'utf8')) as {
  temas: { subtemas: { apartados: { id: string; bloques: unknown[] }[] }[] }[];
  conceptos: { id: string; termino: string; apartado?: string }[];
  actividades: Record<string, unknown>[] & { id: string; tipo: string; apartado: string; conceptos: string[] }[];
};

const quitar = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const plano = (s: string) => s.replace(/\*\*/g, '').replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, '$2').replace(/\[\[([^\]]+)\]\]/g, '$1');
const palabras = (s: string) => new Set(quitar(plano(s)).split(/[^a-z0-9]+/).filter(w => w.length >= 4));
/** Todos los strings de un valor, sin la versión coloquial (`sencillo`), igual que `validar`. */
const textos = (v: unknown): string[] => typeof v === 'string' ? [v]
  : Array.isArray(v) ? v.flatMap(textos)
  : v && typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => k === 'sencillo' ? [] : textos(x)) : [];

// Frases de cada apartado: trozos de texto con espacios, partidos tras . ! ? ; (en bruto: tal cual están en el paquete)
const frases = new Map<string, string[]>();
for (const t of p.temas) for (const s of t.subtemas) for (const a of s.apartados) {
  const fs = textos(a.bloques).filter(x => x.includes(' ') && x.length >= 25)
    .flatMap(x => x.split(/(?<=[.!?])\s+(?=[A-ZÀ-Ú*\[«"'])/u)).map(x => x.trim()).filter(x => plano(x).length >= 25);
  frases.set(a.id, fs);
}

const todas = [...frases].flatMap(([ap, fs]) => fs.map(f => ({ ap, f })));
const dfG = new Map<string, number>();
for (const { f } of todas) for (const w of palabras(f)) dfG.set(w, (dfG.get(w) ?? 0) + 1);

const filas: { id: string; tipo: string; apartado: string; pregunta: string; pasaje: string; confianza: string; aviso: string }[] = [];
for (const a of p.actividades) {
  const cs = a.conceptos.map(id => p.conceptos.find(k => k.id === id)).filter(Boolean);
  const dicho = (k: string) => typeof a[k] === 'string' ? (a[k] as string) : '';
  const pregunta = dicho('pregunta') || dicho('afirmacion') || dicho('enunciado') || dicho('titulo') || '(sin enunciado)';
  const consulta = palabras([pregunta, dicho('correcta'), dicho('explicacion'), ...cs.map(k => k!.termino)].join(' '));
  const pesoG = (w: string) => Math.log((todas.length + 1) / ((dfG.get(w) ?? 0) + 0.5));
  const puntuar = (f: string) => { const ws = palabras(f); let t = 0; for (const w of consulta) if (ws.has(w)) t += pesoG(w); return t / Math.sqrt(1 + Math.abs(plano(f).length - 160) / 160); };
  const todos = todas.map(x => ({ ...x, s: puntuar(x.f) })).sort((x, y) => y.s - x.s);
  const puntos = todos.filter(x => x.ap === a.apartado);
  const fuera = todos.find(x => x.ap !== a.apartado);
  const [mejor, segunda] = puntos;
  const margen = mejor && segunda ? (mejor.s - segunda.s) / (mejor.s || 1) : 1;
  const confianza = !mejor || mejor.s < 2 ? 'baja' : margen > 0.25 && mejor.s >= 5 ? 'alta' : 'media';
  const dist = fuera && mejor && fuera.s >= 5 && fuera.s > mejor.s * 1.3 ? `mejor en ${fuera.ap}: «${plano(fuera.f).slice(0, 140)}»` : (mejor && fuera && !cs.length ? '' : '');
  filas.push({ id: a.id, tipo: a.tipo, apartado: a.apartado, pregunta: plano(pregunta), pasaje: mejor ? mejor.f : '', confianza, aviso: dist });
}

const celda = (s: string) => s.replace(/\|/g, '\\|').replace(/\s+/g, ' ');
const altas = filas.filter(f => f.confianza === 'alta');
let md = `# Pasajes de «¿Por qué?» para revisar (${altas.length} de ${filas.length}, confianza alta)\n\nGenerado por \`scripts/sugerir-pasajes.ts\`. Las otras ${filas.length - altas.length} actividades siguen con el panel (definición y explicación). Di qué id cambia y a qué frase, o cuál se quita.\n\n| id | apartado | pregunta | pasaje que se marcará | aviso |\n|---|---|---|---|---|\n`;
for (const f of altas) md += `| ${f.id} | ${f.apartado} | ${celda(f.pregunta)} | ${celda(plano(f.pasaje))} | ${f.aviso ? 'su respuesta está mejor en otro apartado' : ''} |\n`;
writeFileSync('docs/pasajes-sugeridos.md', md);
const aprobados = Object.fromEntries(altas.map(f => [f.id, f.pasaje]));
writeFileSync('docs/pasajes.json', JSON.stringify(aprobados, null, 2) + '\n');
console.log(`alta ${altas.length} · media ${filas.filter(f => f.confianza === 'media').length} · baja ${filas.filter(f => f.confianza === 'baja').length}`);

// --escribir: copia al paquete el `pasaje` de cada id de docs/pasajes.json (ya revisado). Sin esta opción no se toca nada.
if (process.argv.includes('--escribir')) {
  const revisados = JSON.parse(readFileSync('docs/pasajes.json', 'utf8')) as Record<string, string>;
  const paquete = JSON.parse(readFileSync(ruta, 'utf8')) as { actividades: { id: string; pasaje?: string }[] };
  let n = 0;
  for (const a of paquete.actividades) { const t = revisados[a.id]; if (t !== undefined && a.pasaje !== t) { a.pasaje = t; n++; } }
  writeFileSync(ruta, JSON.stringify(paquete, null, 2) + '\n');
  console.log(`escritos ${n} pasajes en ${ruta}`);
}
