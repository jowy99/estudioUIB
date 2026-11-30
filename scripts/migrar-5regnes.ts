// Convierte el tema 8 de 5Regnes al formato de paquete. Solo LEE la carpeta de 5Regnes.
// Uso: node scripts/migrar-5regnes.ts ../5Regnes > contenido/22123-ciencies-experimentals-1/paquete.json
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';

const raiz = process.argv[2];
if (!raiz) { console.error('Indica la carpeta de 5Regnes'); process.exit(1); }
const leer = (f: string) => readFileSync(join(raiz, f), 'utf8');

// Los archivos de datos de 5Regnes asignan a window.X: se evalúan aislados, sin acceso a nada más.
function cargar(f: string): Record<string, any> {
  const ctx: { window: Record<string, any> } = { window: {} };
  vm.runInNewContext(leer(f), ctx, { timeout: 1000 });
  return ctx.window;
}
const { DADES } = cargar('tema-08/dades.js');
const { TERMES } = cargar('tema-08/termes.js');
const { ESSENCIAL } = cargar('tema-08/essencial.js');

const slug = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/l·l/g, 'll').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const limpiar = (s: string) => s.replace(/<\/?b>/g, '**').replace(/<\/?i>/g, '*').replace(/<[^>]+>/g, '').trim();
const idApartado = (n: string) => 't8-' + n.replace(/\./g, '-');

// ── Manual: capítulos 0-6 → subtemas; ## → apartados ──
const lineas = leer('tema-08/manual.md').split('\n');
type Bloque = Record<string, unknown>;
const subtemas: any[] = [];
let sub: any = null, apa: any = null, buf: string[] = [], titulo3 = '';

function vaciar() {
  if (!apa || !buf.length) { buf = []; return; }
  const txt = buf.join('\n').trim(); buf = [];
  if (!txt) return;
  const ls = txt.split('\n');
  if (ls.every(l => l.startsWith('|'))) {
    const celdas = (l: string) => l.split('|').slice(1, -1).map(c => c.trim());
    const [cab, , ...resto] = ls;
    const cols = celdas(cab!);
    apa.bloques.push({ tipo: 'tabla', titulo: titulo3 || apa.titulo, ...(cols[0] ? { esquina: cols[0].replace(/\*\*/g, '') } : {}), columnas: cols.slice(1),
      filas: resto.map(l => { const c = celdas(l); return { cabecera: c[0]!.replace(/\*\*/g, ''), celdas: c.slice(1) }; }) });
  } else if (ls.every(l => /^(- |\d+\. )/.test(l))) {
    apa.bloques.push({ tipo: 'lista', ordenada: /^\d+\. /.test(ls[0]!), items: ls.map(l => l.replace(/^(- |\d+\. )/, '')) });
  } else {
    // Un párrafo puede llevar varias marcas [PRECISIÓ] seguidas: cada una va a su propio bloque
    for (const trozo of txt.split(/(?=\*\*\[(?:PRECISIÓ|CLASSIFICACIÓ CLÀSSICA|VISIÓ ACTUAL)\]\*\*)/)) {
      const t = trozo.trim(); if (!t) continue;
      if (t.startsWith('**[PRECISIÓ]**')) apa.bloques.push({ tipo: 'error', md: t.replace('**[PRECISIÓ]**', '').trim() });
      else apa.bloques.push({ tipo: 'texto', md: t });
    }
  }
}
let capitulo = -1;
for (const l of lineas) {
  const h1 = l.match(/^# (\d+)\. (.+)/), h2 = l.match(/^## (\d+\.\d+)\. (.+)/), h3 = l.match(/^### (.+)/);
  if (h1) { vaciar(); capitulo = +h1[1]!; apa = null;
    if (capitulo <= 6) { sub = { id: `t8-${capitulo}`, numero: String(capitulo), titulo: h1[2]!.trim(), ideas: (DADES.idees[capitulo] ?? []).map(limpiar), apartados: [] }; subtemas.push(sub); }
    else sub = null;
    continue; }
  if (!sub) continue;
  if (h2) { vaciar(); titulo3 = '';
    apa = { id: idApartado(h2[1]!), numero: h2[1]!, titulo: h2[2]!.trim(), bloques: [] as Bloque[], esencial: (ESSENCIAL['s' + h2[1]!.replace('.', '-')]?.clau ?? []).map(limpiar) };
    sub.apartados.push(apa); continue; }
  if (h3) { vaciar(); titulo3 = h3[1]!.trim(); if (apa) apa.bloques.push({ tipo: 'texto', md: `**${titulo3}**` }); continue; }
  if (l.trim() === '') { vaciar(); continue; }
  // una tabla o lista justo después de un párrafo sin línea en blanco: cortar
  if (buf.length && (l.startsWith('|') !== buf[buf.length - 1]!.startsWith('|'))) vaciar();
  buf.push(l);
}
vaciar();

// ── Glosario (capítulo 7) + términos extra ──
const conceptos: any[] = [], vistos = new Set<string>();
const glos = lineas.slice(lineas.findIndex(l => l.startsWith('# 7.')), lineas.findIndex(l => l.startsWith('# 8.')));
const anadir = (termino: string, definicion: string) => {
  const id = slug(termino); if (!id || vistos.has(id)) return; vistos.add(id);
  conceptos.push({ id, termino, definicion: limpiar(definicion) });
};
for (const l of glos) { const m = l.match(/^- \*\*(.+?):\*\* (.+)/); if (m) anadir(m[1]!, m[2]!); }
for (const t of TERMES) anadir(t.term, t.def);

// ── Fuentes (capítulo 8) ──
const fuentes = lineas.slice(lineas.findIndex(l => l.startsWith('# 8.')), lineas.findIndex(l => l.startsWith('# 9.')))
  .filter(l => l.startsWith('- ')).map(l => l.slice(2).replace(/\*\*/g, '').trim());

// ── Actividades ──
const apartados = new Set(subtemas.flatMap(s => s.apartados.map((a: any) => a.id)));
const apartadoDe = (s: string, c: number) => apartados.has(idApartado(s)) ? idApartado(s) : subtemas[c]?.apartados[0]?.id;
const actividades: any[] = [];
DADES.preguntes.forEach((q: any, i: number) => actividades.push({ tipo: 'test', id: `t8-q${i + 1}`, apartado: apartadoDe(q.s, q.c),
  pregunta: limpiar(q.q), correcta: limpiar(q.o[0]), distractores: q.o.slice(1).map(limpiar), explicacion: limpiar(q.e) }));
DADES.mites.forEach((m: any, i: number) => actividades.push({ tipo: 'vf', id: `t8-vf${i + 1}`, apartado: apartadoDe(m.s, m.c),
  afirmacion: limpiar(m.t), verdadera: !!m.v, explicacion: limpiar(m.e) }));
const REGNES = [['monera', 'Moneres', 1], ['protoctists', 'Protoctists', 2], ['fongs', 'Fongs', 3], ['plantes', 'Plantes', 4], ['animals', 'Animals', 5], ['cap-regne', 'Cap regne (no cel·lular)', 0]] as const;
actividades.push({ tipo: 'clasificar', id: 't8-classifica', apartado: subtemas[6].apartados[0].id,
  enunciado: 'A quin regne pertany cada organisme (classificació en cinc regnes)?',
  categorias: REGNES.map(([id, nombre]) => ({ id, nombre })),
  elementos: DADES.organismes.map((o: any) => ({ texto: `**${o.n}** (*${o.sci}*): ${limpiar(o.p)}`,
    categoria: REGNES.find(r => r[2] === o.k)![0], explicacion: limpiar(o.e) })) });

// Vincular cada actividad con los conceptos del glosario que aparecen en su texto (automático, revisable)
const norm = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const patrones = conceptos.filter(c => c.termino.length >= 4).map(c => ({ id: c.id, re: new RegExp(`(^|[^a-z])${norm(c.termino).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![a-z])`) }));
for (const a of actividades) {
  const t = norm(JSON.stringify([a.pregunta, a.correcta, a.afirmacion, a.explicacion, a.enunciado]));
  a.conceptos = patrones.filter(p => p.re.test(t)).map(p => p.id).slice(0, 6);
}

const paquete = {
  formato: 1,
  generado: { por: 'migración automática desde 5Regnes (tema 8)', fecha: new Date().toISOString().slice(0, 10), fuentes },
  asignatura: { id: 'ce1', codigo: '22123', nombre: 'Ciències Experimentals i la seva Didàctica I (Biologia-Química)', nombreCorto: 'Ciències Exp. I',
    grado: 'GEIP', curso: 3, semestre: 1, creditos: 6, idioma: 'ca', color: { claro: '#0b7a75', oscuro: '#5cc4bd' }, icono: 'ce' },
  temas: [{ id: 't8', numero: 8, titulo: 'Els cinc regnes', subtemas }],
  conceptos,
  actividades,
};
process.stdout.write(JSON.stringify(paquete, null, 1) + '\n');
