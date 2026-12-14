// Construye el paquete de Educació Física (22121) a partir de las presentaciones pasadas a Markdown
// (fuentes/22121/T*.md) y le añade los conceptos y actividades de contenido/22121-educacio-fisica/actividades/*.json.
// Uso: node --experimental-strip-types scripts/construir-22121.ts
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { importarMarkdown } from './importar-md.ts';

const DIR = 'fuentes/22121';
const DESTINO = 'contenido/22121-educacio-fisica/paquete.json';

// Un archivo = un tema (T1…T5). El tema 6 reunirá sus cuatro partes como subtemas cuando se importen.
const archivos = readdirSync(DIR).filter(f => /^T\d+_.*\.md$/.test(f)).sort((a, b) => parseInt(a.slice(1)) - parseInt(b.slice(1)));
// Prefijo de la asignatura: «t4» ya existe en Ciències y los identificadores no pueden repetirse.
const PREFIJO = 'ef-';
const temas = archivos.map(f => {
  const n = parseInt(f.slice(1));
  const t = importarMarkdown(readFileSync(`${DIR}/${f}`, 'utf8'), `${PREFIJO}t${n}`);
  return { ...t.tema, subtemas: t.tema.subtemas.map(s => ({ ...s, apartados: s.apartados.map(a => ({ ...a, bloques: a.bloques.map(b => (b.tipo === 'tabla' ? { ...b, plano: true } : b)), origen: 'original', estado: 'aprobado' })) })) };
});

// Preguntas y glosario, un JSON por tema (o por subtema en T6). El «pasaje» solo se conserva si es literal del apartado.
const EXTRAS = 'contenido/22121-educacio-fisica/actividades';
type Pieza = { id: string; apartado: string; conceptos?: string[]; pasaje?: string } & Record<string, unknown>;
const plano = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
const textos = (v: unknown): string[] => typeof v === 'string' ? [v] : Array.isArray(v) ? v.flatMap(textos)
  : v && typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => k === 'sencillo' ? [] : textos(x)) : [];
const delApartado = new Map(temas.flatMap(t => t.subtemas.flatMap(s => s.apartados.map(a => [a.id, plano(textos(a.bloques).join(' '))] as const))));
const extras = (existsSync(EXTRAS) ? readdirSync(EXTRAS).filter(f => f.endsWith('.json')).sort() : [])
  .map(f => JSON.parse(readFileSync(`${EXTRAS}/${f}`, 'utf8')) as { conceptos: Pieza[]; actividades: Pieza[] });
// Los JSON usan los ids sin prefijo (t4-4-1, t4-q1…): aquí se les añade.
const marcar = (x: Pieza) => ({
  ...x, id: PREFIJO + x.id, apartado: PREFIJO + x.apartado,
  ...(x.conceptos ? { conceptos: x.conceptos.map(c => PREFIJO + c) } : {}),
  origen: 'ampliacion', estado: 'aprobado',
});
const conceptos = extras.flatMap(e => e.conceptos.map(marcar));
const actividades = extras.flatMap(e => e.actividades.map(marcar)).map(({ pasaje, ...a }) =>
  pasaje && pasaje.trim().length >= 12 && delApartado.get(a.apartado)?.includes(plano(pasaje)) ? { ...a, pasaje } : a);

const paquete = {
  formato: 1,
  generado: { por: 'importación de las presentaciones del profesor (transcripción fiel)', fecha: new Date().toISOString().slice(0, 10), fuentes: archivos.map(f => `${DIR}/${f}`) },
  asignatura: {
    id: 'ef', codigo: '22121', nombre: 'Educació Física i Hàbits Saludables', nombreCorto: 'Educació Física',
    grado: 'GEIP', curso: 3, semestre: 1, creditos: 6, idioma: 'ca',
    color: { claro: '#2f7a3a', oscuro: '#7cc487' }, icono: 'ef',
  },
  temas,
  conceptos,
  actividades,
  diagramas: [],
};
writeFileSync(DESTINO, JSON.stringify(paquete, null, 2) + '\n');
console.log(`EF: ${temas.length} tema(s), ${temas.reduce((a, t) => a + t.subtemas.reduce((b, s) => b + s.apartados.length, 0), 0)} apartados, ${conceptos.length} conceptos, ${actividades.length} actividades`);
