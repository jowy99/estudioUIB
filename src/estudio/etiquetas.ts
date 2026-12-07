// Colocación de etiquetas sobre un dibujo: aparta las que se pisan.
export interface Caja { x: number; y: number; w: number; h: number }   // centro (x, y) y tamaño, en px

/** Aparta cajas que se pisan, empujando cada pareja por el eje de menor solape. Devuelve los nuevos centros; no modifica la entrada. Las cajas se mantienen dentro de [0, ancho] × [0, alto]. Las de índice en `fijas` no se mueven: las demás se apartan de ellas. */
export function apartar(cajas: Caja[], ancho: number, alto: number, hueco = 3, fijas: ReadonlySet<number> = new Set()): { x: number; y: number }[] {
  const p = cajas.map(c => ({ x: c.x, y: c.y }));
  for (let it = 0; it < 300; it++) {
    let mov = false;
    for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) {
      const fi = fijas.has(i), fj = fijas.has(j);
      if (fi && fj) continue;
      const a = p[i]!, b = p[j]!, ca = cajas[i]!, cb = cajas[j]!;
      const dx = b.x - a.x, dy = b.y - a.y;
      const ox = (ca.w + cb.w) / 2 + hueco - Math.abs(dx);
      const oy = (ca.h + cb.h) / 2 + hueco - Math.abs(dy);
      if (ox <= 0 || oy <= 0) continue;
      mov = true;
      const pa = fi ? 0 : fj ? 1 : 0.5, pb = fj ? 0 : fi ? 1 : 0.5;   // reparto del empujón
      if (oy <= ox) { const s = dy >= 0 ? 1 : -1; a.y -= s * oy * pa; b.y += s * oy * pb; }
      else { const s = dx >= 0 ? 1 : -1; a.x -= s * ox * pa; b.x += s * ox * pb; }
    }
    for (let i = 0; i < p.length; i++) { if (fijas.has(i)) continue; const c = cajas[i]!, q = p[i]!; q.x = Math.max(c.w / 2, Math.min(ancho - c.w / 2, q.x)); q.y = Math.max(c.h / 2, Math.min(alto - c.h / 2, q.y)); }
    if (!mov) break;
  }
  return p;
}

/** Cuenta las parejas de cajas que se solapan (si solo se tocan, no cuentan). `centros` son las posiciones de cada caja. */
export function pisadas(cajas: Caja[], centros: { x: number; y: number }[]): number {
  let n = 0;
  for (let i = 0; i < cajas.length; i++) for (let j = i + 1; j < cajas.length; j++) {
    const a = cajas[i]!, b = cajas[j]!, ca = centros[i]!, cb = centros[j]!;
    if ((a.w + b.w) / 2 - Math.abs(cb.x - ca.x) > 0 && (a.h + b.h) / 2 - Math.abs(cb.y - ca.y) > 0) n++;
  }
  return n;
}

/** ¿Caben todas las etiquetas con nombre sin pisarse en cada paso del juego? En el paso k están puestas las k primeras y el punto k (un obstáculo fijo) marca el número que toca; al final están todas. */
export function cabe(nombres: Caja[], puntos: Caja[], ancho: number, alto: number): boolean {
  for (let k = 0; k <= nombres.length; k++) {
    const cajas = k < nombres.length ? [...nombres.slice(0, k), puntos[k]!] : nombres.slice();
    const c = apartar(cajas, ancho, alto, 3, new Set(k < nombres.length ? [k] : []));
    if (pisadas(cajas, c) > 0) return false;
  }
  return true;
}

/** Sitio de la chapa con el número de cada punto: prueba desplazamientos en orden y elige el primero libre. Devuelve los centros de las chapas, uno por punto. */
export function colocarChapas(puntos: { x: number; y: number }[], ancho: number, alto: number, chapa: number): { x: number; y: number }[] {
  const desplazamientos = [
    [18, -18], [-18, -18], [18, 18], [-18, 18],
    [30, 0], [-30, 0], [0, -30], [0, 30],
    [44, -26], [-44, -26], [44, 26], [-44, 26], [26, -44], [-26, -44], [26, 44], [-26, 44],
    [56, 0], [-56, 0], [0, -56], [0, 56], [48, -48], [-48, -48], [48, 48], [-48, 48],
  ] as const;

  const centros: { x: number; y: number }[] = [];

  for (let k = 0; k < puntos.length; k++) {
    const p = puntos[k]!;
    let mejor = { x: p.x, y: p.y };
    let mejorScore = Infinity;

    for (const [dx, dy] of desplazamientos) {
      const x = p.x + dx;
      const y = p.y + dy;

      // fuera: distancia al exterior del lienzo
      const fuera = Math.max(0, chapa / 2 - x) + Math.max(0, x + chapa / 2 - ancho)
                  + Math.max(0, chapa / 2 - y) + Math.max(0, y + chapa / 2 - alto);

      // pisa: chapa colisiona con otra chapa ya colocada
      let pisa = false;
      for (const c of centros) {
        if (Math.abs(x - c.x) <= chapa + 3 && Math.abs(y - c.y) <= chapa + 3) {
          pisa = true;
          break;
        }
      }

      // pisa: chapa colisiona con algún punto (todos, incluido el propio p)
      if (!pisa) {
        const umbral = (chapa + 14) / 2 + 3;
        for (const q of puntos) {
          if (Math.abs(x - q.x) <= umbral && Math.abs(y - q.y) <= umbral) {
            pisa = true;
            break;
          }
        }
      }

      const score = fuera + (pisa ? 1000 : 0);
      if (fuera === 0 && !pisa) {
        centros.push({ x, y });
        break;
      }
      if (score < mejorScore) {
        mejor = { x, y };
        mejorScore = score;
      }
    }

    if (centros.length <= k) centros.push({ x: Math.min(Math.max(mejor.x, chapa / 2), ancho - chapa / 2), y: Math.min(Math.max(mejor.y, chapa / 2), alto - chapa / 2) });
  }

  return centros;
}
