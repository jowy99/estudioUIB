// Construye el paquete de Educació Física (22121) a partir de las presentaciones pasadas a Markdown
// (fuentes/22121/T*.md). Solo teoría: sin actividades ni conceptos hasta que se encarguen.
// Uso: node --experimental-strip-types scripts/construir-22121.ts
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { importarMarkdown } from './importar-md.ts';

const DIR = 'fuentes/22121';
const DESTINO = 'contenido/22121-educacio-fisica/paquete.json';

// Un archivo = un tema (T1…T5). El tema 6 reunirá sus cuatro partes como subtemas cuando se importen.
const archivos = readdirSync(DIR).filter(f => /^T\d+_.*\.md$/.test(f)).sort((a, b) => parseInt(a.slice(1)) - parseInt(b.slice(1)));
const temas = archivos.map(f => {
  const n = parseInt(f.slice(1));
  const t = importarMarkdown(readFileSync(`${DIR}/${f}`, 'utf8'), `t${n}`);
  return { ...t.tema, subtemas: t.tema.subtemas.map(s => ({ ...s, apartados: s.apartados.map(a => ({ ...a, bloques: a.bloques.map(b => (b.tipo === 'tabla' ? { ...b, plano: true } : b)), origen: 'original', estado: 'aprobado' })) })) };
});

const paquete = {
  formato: 1,
  generado: { por: 'importación de las presentaciones del profesor (transcripción fiel)', fecha: new Date().toISOString().slice(0, 10), fuentes: archivos.map(f => `${DIR}/${f}`) },
  asignatura: {
    id: 'ef', codigo: '22121', nombre: 'Educació Física i Hàbits Saludables', nombreCorto: 'Educació Física',
    grado: 'GEIP', curso: 3, semestre: 1, creditos: 6, idioma: 'ca',
    color: { claro: '#2f7a3a', oscuro: '#7cc487' }, icono: 'ef',
  },
  temas,
  conceptos: [],
  actividades: [],
  diagramas: [],
};
writeFileSync(DESTINO, JSON.stringify(paquete, null, 2) + '\n');
console.log(`EF: ${temas.length} tema(s), ${temas.reduce((a, t) => a + t.subtemas.reduce((b, s) => b + s.apartados.length, 0), 0)} apartados`);
