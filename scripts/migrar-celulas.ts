// Copia las 3 células interactivas de 5Regnes como diagramas del paquete. Solo LEE 5Regnes.
// Uso: node scripts/migrar-celulas.ts ../5Regnes
// Escribe contenido/22123-…/diagramas/cel-*.svg y diagramas-celulas.json (lo incorpora construir-22123.ts).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';

const raiz = process.argv[2];
if (!raiz) { console.error('Indica la carpeta de 5Regnes'); process.exit(1); }
const DESTINO = 'contenido/22123-ciencies-experimentals-1';
const app = readFileSync(join(raiz, 'tema-08/app.js'), 'utf8');

// El bloque de constantes de la célula (SVG, CELL_PARTS, CELL_NAMES, CELL_LABELS, CELL_POS), evaluado aislado
const ini = app.indexOf('const SVG = {');
const fin = app.indexOf('let cellType');
const ctx: Record<string, any> = {};
vm.runInNewContext(`${app.slice(ini, fin)}; resultado = { SVG, CELL_PARTS, CELL_NAMES, CELL_LABELS, CELL_POS };`, ctx, { timeout: 1000 });
const { SVG, CELL_PARTS, CELL_NAMES, CELL_POS } = ctx.resultado;

const datos: Record<string, any> = {};
vm.runInNewContext(readFileSync(join(raiz, 'tema-08/dades.js'), 'utf8'), { window: datos }, { timeout: 1000 });
const PARTS = datos.DADES.parts as Record<string, { nom: string; on: string; txt: string }>;

const IDS: Record<string, string> = { animal: 'cel-animal', vegetal: 'cel-vegetal', procariota: 'cel-procariota' };
const TITULOS: Record<string, string> = { animal: 'Cèl·lula animal', vegetal: 'Cèl·lula vegetal', procariota: 'Cèl·lula procariota (bacteri)' };
mkdirSync(join(DESTINO, 'diagramas'), { recursive: true });

const diagramas = Object.keys(SVG).map(tipo => {
  const svg = (SVG[tipo] as string)
    .replace(/<svg [^>]*>/, '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 300">')
    .replace(/class="part" data-p="/g, 'data-parte="')
    .replace(/^\s+/gm, '  ').trim();
  writeFileSync(join(DESTINO, 'diagramas', `${IDS[tipo]}.svg`), svg + '\n');
  return {
    id: IDS[tipo], titulo: TITULOS[tipo] ?? CELL_NAMES[tipo], archivo: `${IDS[tipo]}.svg`,
    partes: (CELL_PARTS[tipo] as string[]).map(p => ({
      id: p, nombre: PARTS[p]!.nom, info: `${PARTS[p]!.txt} *(${PARTS[p]!.on}.)*`,
      x: CELL_POS[tipo][p][0], y: CELL_POS[tipo][p][1],
    })),
  };
});
writeFileSync(join(DESTINO, 'diagramas-celulas.json'), JSON.stringify(diagramas, null, 2) + '\n');
console.log(diagramas.map(d => `${d.id}: ${d.partes.length} partes`).join('\n'));
