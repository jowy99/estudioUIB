// Intérprete del Markdown permitido en el contenido: **negrita**, *cursiva* y [[id|texto]].
// Solo trocea el texto; la pantalla pinta cada trozo como elemento, nunca con innerHTML.

export interface Trozo { texto: string; negrita?: true; cursiva?: true; concepto?: string }

interface Formato { negrita: boolean; cursiva: boolean }

function trozo(texto: string, f: Formato, concepto?: string): Trozo {
  const t: Trozo = { texto };
  if (f.negrita) t.negrita = true;
  if (f.cursiva) t.cursiva = true;
  if (concepto !== undefined) t.concepto = concepto;
  return t;
}

/** Busca el cierre de un marcador saltándose los enlaces [[…]]. */
function cierre(md: string, desde: number, marca: string): number {
  for (let i = desde; i < md.length; i++) {
    if (md.startsWith('[[', i)) { const fin = md.indexOf(']]', i + 2); if (fin < 0) return -1; i = fin + 1; continue; }
    if (marca === '*') {
      // una cursiva no cierra con el primer asterisco de un **
      if (md.startsWith('**', i)) { const fin = cierre(md, i + 2, '**'); if (fin < 0) return -1; i = fin + 1; continue; }
      if (md[i] === '*') return i;
    } else if (md.startsWith('**', i)) {
      // ***x***: el cierre de la negrita es el último par del grupo de asteriscos
      let j = i; while (md[j] === '*') j++;
      return j - 2 >= desde ? j - 2 : i;
    }
  }
  return -1;
}

function analizar(md: string, f: Formato, salida: Trozo[]) {
  let texto = '';
  const vaciar = () => { if (texto) salida.push(trozo(texto, f)); texto = ''; };
  let i = 0;
  while (i < md.length) {
    if (md.startsWith('[[', i)) {
      const fin = md.indexOf(']]', i + 2);
      if (fin > i + 2) {
        vaciar();
        const dentro = md.slice(i + 2, fin);
        const barra = dentro.indexOf('|');
        const id = barra < 0 ? dentro : dentro.slice(0, barra);
        const visible = barra < 0 ? dentro : dentro.slice(barra + 1);
        if (visible) salida.push(trozo(visible, f, id));
        i = fin + 2; continue;
      }
    }
    if (md.startsWith('**', i) && !f.negrita) {
      const fin = cierre(md, i + 2, '**');
      if (fin > i + 2) { vaciar(); analizar(md.slice(i + 2, fin), { ...f, negrita: true }, salida); i = fin + 2; continue; }
    }
    if (md[i] === '*' && !f.cursiva && !md.startsWith('**', i)) {
      const fin = cierre(md, i + 1, '*');
      if (fin > i + 1) { vaciar(); analizar(md.slice(i + 1, fin), { ...f, cursiva: true }, salida); i = fin + 1; continue; }
    }
    texto += md[i]; i++;
  }
  vaciar();
}

const igual = (a: Trozo, b: Trozo) => a.negrita === b.negrita && a.cursiva === b.cursiva && a.concepto === undefined && b.concepto === undefined;

export function trocear(md: string): Trozo[] {
  const crudo: Trozo[] = [];
  analizar(md, { negrita: false, cursiva: false }, crudo);
  const salida: Trozo[] = [];
  for (const t of crudo) {
    const ultimo = salida[salida.length - 1];
    if (ultimo && igual(ultimo, t)) ultimo.texto += t.texto; else salida.push(t);
  }
  return salida;
}
