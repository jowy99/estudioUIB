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

// Los temas 1 a 5 llegan como un solo bloque: se reparten en tarjetas (los ids de apartado no cambian).
const TARJETAS: Record<number, [string, string[]][]> = {
  1: [
    ['Què són i quins hi ha', ['1.1', '1.2']],
    ['Cooperatiu i Educació Esportiva', ['1.3', '1.4']],
    ['Comprensiu i Responsabilitat', ['1.5', '1.6']],
    ['Aventura i alfabetització motora', ['1.7', '1.8']],
    ['Actituds i salut', ['1.9', '1.12']],
    ['Tècnica amb joc i material propi', ['1.10', '1.11']],
    ['Hibridació de models', ['1.13']],
  ],
  2: [
    ['Conceptes i situació actual', ['2.1', '2.2', '2.3']],
    ['Educació per a la salut i CEPS', ['2.4', '2.5']],
    ['Programes CSPAP, CATCH i SPARK', ['2.6', '2.7']],
    ['Educació física optimitzada', ['2.8']],
  ],
  3: [
    ['Educació per a la salut', ['3.1', '3.2']],
    ['Intensitat, mode i freqüència', ['3.3', '3.4', '3.5']],
    ['Obesitat i temps de compromís', ['3.6', '3.7']],
    ['Competència motriu i hàbits', ['3.8', '3.9']],
    ['Recursos i currículum', ['3.10', '3.11', '3.12']],
  ],
  4: [
    ['CSPAP i factors predictius', ['4.1', '4.2']],
    ['Escola, patis i pauses actives', ['4.3', '4.4', '4.5']],
    ['Transport i deures actius', ['4.6', '4.7']],
    ['Extraescolars i oci actiu', ['4.8', '4.9']],
    ['Educació física de qualitat', ['4.10', '4.11']],
  ],
  5: [
    ['Principis i estils d’ensenyança', ['5.1', '5.2']],
    ['Instrucció, descobriment i disseny', ['5.3', '5.4', '5.5']],
    ['Estratègies i gestió de la classe', ['5.6', '5.7']],
    ['Avaluació de l’educació física', ['5.8', '5.9']],
    ['Alumnat, professorat i instruments', ['5.10', '5.11', '5.12', '5.13', '5.14']],
  ],
};
for (const [n, tarjetas] of Object.entries(TARJETAS)) {
  const t = temas.find(x => x.id === `${PREFIJO}t${n}`)!;
  const apartados = t.subtemas.flatMap(s => s.apartados);
  const ideas = t.subtemas.flatMap(s => s.ideas);
  const repartidos = tarjetas.flatMap(([, nums]) => nums);
  if (repartidos.length !== apartados.length || apartados.some(a => !repartidos.includes(a.numero))) throw new Error(`T${n}: las tarjetas no cubren todos los apartados`);
  t.subtemas = tarjetas.map(([titulo, nums], i) => ({
    id: `${t.id}-${i + 1}`, numero: String(i + 1), titulo, ideas: i === 0 ? ideas : [],
    apartados: nums.map(x => apartados.find(a => a.numero === x)!),
  }));
}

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

// Términos enlazados, como en Ciències: la primera vez que sale en cada apartado un término del vocabulario de su tema.
// No entra en enlaces ya puestos ni en direcciones web; los términos largos van antes para no partirlos.
// Los de SOLO_EN_SU_SUBTEMA se definen para ese subtema (en la fuerza, «intensitat» no es la de la resistencia).
const SOLO_EN_SU_SUBTEMA = new Set(['t6b-c-intensitat', 't6b-c-frequencia'].map(id => PREFIJO + id));
const escapar = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
for (const t of temas) {
  const vistos = new Set<string>();
  const terminos = (conceptos as unknown as { id: string; apartado: string; termino: string }[])
    .filter(c => t.subtemas.some(s => s.apartados.some(a => a.id === c.apartado)))
    .filter(c => !vistos.has(c.termino.toLowerCase()) && vistos.add(c.termino.toLowerCase()))
    .sort((a, b) => b.termino.length - a.termino.length)
    .map(c => ({ id: c.id, apartado: c.apartado, re: new RegExp(`(?<![\\p{L}·/._=-])(${escapar(c.termino)})(?![\\p{L}·/_=-])`, 'iu') }));
  for (const s of t.subtemas) for (const a of s.apartados) {
    const usados = new Set<string>();
    const enlazar = (md: string) => {
      const trozos = md.split(/(\[\[[^\]]*\]\]|https?:\/\/\S+)/);
      for (const x of terminos) {
        if (usados.has(x.id)) continue;
        if (SOLO_EN_SU_SUBTEMA.has(x.id) && !s.apartados.some(y => y.id === x.apartado)) continue;
        for (let i = 0; i < trozos.length; i += 2) {
          if (!x.re.test(trozos[i]!)) continue;
          const partes = trozos[i]!.replace(x.re, `\u0000[[${x.id}|$1]]\u0000`).split('\u0000');
          trozos.splice(i, 1, ...partes);
          usados.add(x.id);
          break;
        }
      }
      return trozos.join('');
    };
    for (const b of a.bloques as unknown as Record<string, unknown>[]) {
      if ((b.tipo === 'texto' || b.tipo === 'idea') && typeof b.md === 'string') b.md = enlazar(b.md);
      if (b.tipo === 'lista') b.items = (b.items as string[]).map(enlazar);
    }
  }
}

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
