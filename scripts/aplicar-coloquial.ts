// scripts/aplicar-coloquial.ts
// Script que carga los apuntes coloquiales (campo `sencillo`) en el paquete.

import { readFileSync, writeFileSync } from 'node:fs';

/**
 * Parsea un markdown en secciones. Cada sección `### N.M. Título` o
 * `#### N.M.P. Título` devuelve su id (`t4-N-M`) y los párrafos filtrados.
 * Un encabezado `#` o `##` cierra la sección en curso sin guardarla.
 */
export function secciones(md: string): Map<string, string[]> {
  const resultado = new Map<string, string[]>();
  let idActual: string | null = null;
  let lineasActuales: string[] = [];
  const seccionRegex = /^(#{3,6})\s+(\d+(?:\.\d+)*)\.\s+(.+)$/;
  const cierraRegex = /^#{1,2}\s/;

  const lineas = md.split('\n');

  let provisional = false;   // `## 8. Título` sin `###` debajo: el tema es a la vez su único apartado (t4-8-1)

  for (const linea of lineas) {
    const tema = linea.match(/^##\s+(\d+)\.\s/);
    if (tema) {
      if (idActual !== null) resultado.set(idActual, extraeParrafos(lineasActuales.join('\n')));
      idActual = `t4-${tema[1]}-1`;
      lineasActuales = [];
      provisional = true;
      continue;
    }
    const cierra = linea.match(cierraRegex);
    if (cierra) {
      provisional = false;
      if (idActual !== null) {
        resultado.set(idActual, extraeParrafos(lineasActuales.join('\n')));
        idActual = null;
        lineasActuales = [];
      }
      continue;
    }

    const match = linea.match(seccionRegex);
    if (match) {
      if (provisional) { idActual = null; lineasActuales = []; provisional = false; }
      const numbers = match[2]!.split('.');
      // Un subapartado (5.4.1) no es apartado en la app: su texto se suma al del padre (5.4).
      // En la app el encabezado del subapartado es un bloque de texto en negrita («**5.4.1. Título**»).
      if (numbers.length > 2 && idActual !== null) {
        lineasActuales.push('', `**${numbers.join('.')}. ${match[3]!.trim()}**`, '');
        continue;
      }
      if (idActual !== null) {
        resultado.set(idActual, extraeParrafos(lineasActuales.join('\n')));
      }
      idActual = `t4-${numbers.join('-')}`;
      lineasActuales = [];
      continue;
    }

    if (idActual !== null) {
      lineasActuales.push(linea);
    }
  }

  if (idActual !== null) {
    resultado.set(idActual, extraeParrafos(lineasActuales.join('\n')));
  }

  return resultado;
}

function extraeParrafos(contenido: string): string[] {
  const lineas = contenido.split('\n');
  const parrafos: string[] = [];
  let actual: string[] = [];

  let enCodigo = false;

  for (const linea of lineas) {
    if (linea.trim().startsWith('```')) { enCodigo = !enCodigo; continue; }
    if (enCodigo) continue;
    if (linea.trim() === '') {
      if (actual.length > 0) {
        parrafos.push(actual.join('\n'));
        actual = [];
      }
    } else {
      actual.push(linea);
    }
  }

  if (actual.length > 0) {
    parrafos.push(actual.join('\n'));
  }

  return parrafos.filter(p => {
    const trimmed = p.trim();
    if (trimmed === '' || trimmed === '---') return false;
    if (trimmed.startsWith('- ') || trimmed.startsWith('| ')) return false;
    if (/^\d+\.\s/.test(trimmed)) return false;
    if (trimmed.startsWith('**Idea central:**')) return false;
    return true;
  });
}

/**
 * Busca recursivamente un apartado con `id` y `bloques` dentro de
 * `paquete`, que puede tener apartados anidados a cualquier profundidad.
 */
function encontrarApartado(
  objeto: unknown,
  id: string,
): Record<string, unknown> | null {
  if (objeto === null || typeof objeto !== 'object') return null;

  const obj = objeto as Record<string, unknown>;

  if (obj.id === id && Array.isArray(obj.bloques)) {
    return obj;
  }

  for (const clave of Object.keys(obj)) {
    const valor = obj[clave];
    if (Array.isArray(valor)) {
      for (const elemento of valor) {
        const encontrado = encontrarApartado(elemento, id);
        if (encontrado) return encontrado;
      }
    } else if (typeof valor === 'object' && valor !== null) {
      const encontrado = encontrarApartado(valor, id);
      if (encontrado) return encontrado;
    }
  }

  return null;
}

/**
 * Repone en el texto coloquial los enlaces del glosario `[[id|texto]]` del bloque técnico:
 * enlaza la primera aparición literal (sin distinguir mayúsculas) de cada término que
 * no esté ya dentro de otro enlace. Los términos que no aparecen literalmente se devuelven en `sinHallar`.
 */
export function reponerEnlaces(tecnico: string, coloquial: string): { texto: string; sinHallar: string[] } {
  let texto = coloquial;
  const sinHallar: string[] = [];
  for (const m of tecnico.matchAll(/\[\[([^|\]]+)\|([^\]]+)\]\]/g)) {
    const id = m[1]!;
    const termino = m[2]!;
    const dentro = [...texto.matchAll(/\[\[[^\]]*\]\]/g)].map(x => [x.index!, x.index! + x[0].length] as const);
    const minus = texto.toLowerCase();
    let desde = 0;
    let pos = -1;
    while (true) {
      pos = minus.indexOf(termino.toLowerCase(), desde);
      if (pos < 0 || !dentro.some(([a, b]) => pos >= a && pos < b)) break;
      desde = pos + 1;
    }
    if (pos < 0) { sinHallar.push(termino); continue; }
    texto = `${texto.slice(0, pos)}[[${id}|${texto.slice(pos, pos + termino.length)}]]${texto.slice(pos + termino.length)}`;
  }
  return { texto, sinHallar };
}

/**
 * Aplica los párrafos coloquiales a los bloques de texto del paquete.
 * Modifica `paquete` en el sitio.
 */
export function aplicar(
  paquete: unknown,
  md: string,
  ids: string[],
): { aplicados: string[]; errores: string[]; avisos: string[] } {
  const mapa = secciones(md);
  const aplicados: string[] = [];
  const errores: string[] = [];
  const avisos: string[] = [];

  for (const id of ids) {
    const parrafos = mapa.get(id);
    if (parrafos === undefined) {
      errores.push(`SIN SECCIÓN ${id}`);
      continue;
    }

    const apartado = encontrarApartado(paquete, id);
    if (!apartado) {
      errores.push(`SIN SECCIÓN ${id}`);
      continue;
    }

    const bloques = apartado.bloques as Record<string, unknown>[];
    const bloquesTexto = bloques.filter(b => (b.tipo === 'texto'));

    if (bloquesTexto.length !== parrafos.length) {
      errores.push(
        `NO CUADRA ${id}: bloques ${bloquesTexto.length}, párrafos ${parrafos.length}`,
      );
      continue;
    }

    for (let i = 0; i < parrafos.length; i++) {
      const bloque = bloquesTexto[i]! as Record<string, unknown>;
      const r = reponerEnlaces(String(bloque.md ?? ''), parrafos[i]!);
      bloque.sencillo = r.texto;
      for (const t of r.sinHallar) avisos.push(`SIN ENLACE ${id} «${t}»`);
    }

    aplicados.push(id);
  }

  return { aplicados, errores, avisos };
}

// Uso por consola: node --experimental-strip-types scripts/aplicar-coloquial.ts <archivo.md> <id,id,…> [--escribir]
if (process.argv[1]?.endsWith('aplicar-coloquial.ts')) {
  const args = process.argv.slice(2);
  const archivo = args[0];
  const ids = args[1]?.split(',').filter(Boolean) ?? [];
  const escribir = args.includes('--escribir');

  if (!archivo || ids.length === 0) {
    console.error(
      'Uso: node --experimental-strip-types scripts/aplicar-coloquial.ts <archivo.md> <id,id,…> [--escribir]',
    );
    process.exit(2);
  }

  const md = readFileSync(archivo, 'utf-8');
  const paquete = JSON.parse(
    readFileSync(
      'contenido/22123-ciencies-experimentals-1/paquete.json',
      'utf-8',
    ),
  ) as Record<string, unknown>;

  const { aplicados, errores, avisos } = aplicar(paquete, md, ids);
  for (const aviso of avisos) console.log(aviso);

  for (const id of aplicados) {
    console.log(`OK ${id}`);
  }
  for (const error of errores) {
    console.error(error);
  }

  if (escribir && errores.length === 0) {
    writeFileSync(
      'contenido/22123-ciencies-experimentals-1/paquete.json',
      JSON.stringify(paquete, null, 2) + '\n',
    );
  }

  process.exit(errores.length > 0 ? 1 : 0);
}
