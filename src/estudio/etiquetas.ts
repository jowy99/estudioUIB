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
