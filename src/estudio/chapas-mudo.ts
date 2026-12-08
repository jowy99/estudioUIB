// Colocador de chapas «al lado» (variante A): sitúa una chapa por ancla evitando
// solapamientos y cruces de líneas, priorizando las partes más difíciles.
// Coeficientes fijos: 2·c, 40, 3·c, 0.75·c, c+4, c/2+2; radios [1.5,2,2.6,3.3]·c; 24 ángulos de π/12.

export type Punto = { x: number; y: number };
/** Anclaje en unidades del viewBox; t = lado menor de la estructura (viewBox); pref = chapa preferente (viewBox), opcional. */
export type Ancla = { x: number; y: number; t: number; pref?: Punto };
export type Colocada = { ancla: Punto; chapa: Punto; linea: [Punto, Punto] | null };

const dist = (a: Punto, b: Punto): number => Math.hypot(a.x - b.x, a.y - b.y);

function cruzan(p1: Punto, p2: Punto, q1: Punto, q2: Punto): boolean {
  const o = (a: Punto, b: Punto, c: Punto): number =>
    Math.sign((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x));
  return o(p1, p2, q1) * o(p1, p2, q2) < 0 && o(q1, q2, p1) * o(q1, q2, p2) < 0;
}

export function colocarAlLado(
  anclas: Ancla[],
  vbW: number,
  vbH: number,
  W: number,
  c: number,
): { W: number; H: number; partes: Colocada[] } {
  const k = W / vbW;
  const H = vbH * k;
  const an: Ancla[] = anclas.map((a) => ({
    x: a.x * k,
    y: a.y * k,
    t: a.t * k,
    ...(a.pref ? { pref: { x: a.pref.x * k, y: a.pref.y * k } } : {}),
  }));
  const cx = an.reduce((s, a) => s + a.x, 0) / an.length;
  const cy = an.reduce((s, a) => s + a.y, 0) / an.length;
  const res: Colocada[] = new Array(an.length);
  const puestas: Colocada[] = [];

  const vecinos = (i: number): number =>
    an.filter((b, j) => j !== i && dist(an[i]!, b) < 2 * c).length;

  const orden = an
    .map((_, i) => i)
    .sort((i, j) => (an[i]!.t - vecinos(i) * 40) - (an[j]!.t - vecinos(j) * 40));

  for (const i of orden) {
    const a = an[i];
    if (!a) continue;

    // Preferente: si la parte tiene pref y está libre, usarlo.
    if (a.pref) {
      const prefEsc = a.pref;
      if (
        prefEsc.x >= c / 2 + 2 &&
        prefEsc.x <= W - c / 2 - 2 &&
        prefEsc.y >= c / 2 + 2 &&
        prefEsc.y <= H - c / 2 - 2 &&
        puestas.every((o) => dist(prefEsc, o.chapa) >= c + 4) &&
        an.every((b, j) => j === i || dist(prefEsc, b) >= c * 0.75)
      ) {
        const col: Colocada = {
          ancla: a,
          chapa: prefEsc,
          linea: dist(a, prefEsc) < c / 2 ? null : [a, prefEsc],
        };
        res[i] = col;
        puestas.push(col);
        continue;
      }
    }

    const libre = (q: Punto): boolean =>
      q.x >= c / 2 + 2 &&
      q.x <= W - c / 2 - 2 &&
      q.y >= c / 2 + 2 &&
      q.y <= H - c / 2 - 2 &&
      puestas.every((o) => dist(q, o.chapa) >= c + 4) &&
      an.every((b, j) => j === i || dist(q, b) >= c * 0.75);

    if (a.t >= 3 * c && vecinos(i) === 0 && libre(a)) {
      const col: Colocada = { ancla: a, chapa: { x: a.x, y: a.y }, linea: null };
      res[i] = col;
      puestas.push(col);
      continue;
    }

    let mejor: { q: Punto; coste: number } | null = null;
    const fuera = Math.atan2(a.y - cy, a.x - cx);

    for (const r of [1.5, 2, 2.6, 3.3]) {
      const radio = r * c;
      for (let s = 0; s < 24; s++) {
        const ang = fuera + (s % 2 ? 1 : -1) * Math.ceil(s / 2) * (Math.PI / 12);
        const q: Punto = { x: a.x + radio * Math.cos(ang), y: a.y + radio * Math.sin(ang) };
        if (!libre(q)) continue;
        const corta = puestas.filter((o) => o.linea && cruzan(a, q, o.ancla, o.chapa)).length;
        const coste = radio + Math.ceil(s / 2) * 4 + corta * 200;
        if (!mejor || coste < mejor.coste) mejor = { q, coste };
      }
    }

    const q: Punto = mejor
      ? mejor.q
      : { x: Math.min(W - c, a.x + 1.5 * c), y: a.y };
    const col: Colocada = { ancla: a, chapa: q, linea: [a, q] };
    res[i] = col;
    puestas.push(col);
  }

  return { W, H, partes: res };
}
