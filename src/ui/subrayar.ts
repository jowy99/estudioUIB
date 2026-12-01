// Pinta los subrayados con la API de resaltado de CSS (::highlight), sin tocar el DOM del texto.
// Busca cada texto en el contenido visible de `raiz` aunque cruce negritas, enlaces o cursivas.

const NOMBRE = 'brot-sub';
export const resaltadoDisponible = () => typeof CSS !== 'undefined' && 'highlights' in CSS && typeof Highlight !== 'undefined';

/** Rangos de la primera aparición de cada texto (espacios colapsados) dentro de `raiz`. */
export function rangos(raiz: Node, textos: string[]): Range[] {
  const nodos: Text[] = [];
  const paseo = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
  for (let n = paseo.nextNode(); n; n = paseo.nextNode()) nodos.push(n as Text);
  // Texto plano normalizado y, para cada carácter, de qué nodo y posición viene
  let plano = ''; const origen: [Text, number][] = []; let espacio = true;
  for (const n of nodos) for (let i = 0; i < n.data.length; i++) {
    const c = n.data[i]!;
    if (/\s/.test(c)) { if (espacio) continue; plano += ' '; espacio = true; } else { plano += c; espacio = false; }
    origen.push([n, i]);
  }
  const r: Range[] = [];
  for (const t of textos) {
    const k = plano.indexOf(t);
    if (k < 0) continue;
    const [n0, i0] = origen[k]!, [n1, i1] = origen[k + t.length - 1]!;
    const rango = document.createRange(); rango.setStart(n0, i0); rango.setEnd(n1, i1 + 1); r.push(rango);
  }
  return r;
}

/** Pinta (o borra, con lista vacía) los subrayados dentro de `raiz`. */
export function pintar(raiz: Node | null, textos: string[]) {
  if (!resaltadoDisponible()) return;
  if (!raiz || !textos.length) { CSS.highlights.delete(NOMBRE); return; }
  CSS.highlights.set(NOMBRE, new Highlight(...rangos(raiz, textos)));
}
