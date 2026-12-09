/** Reparte los nombres de un dibujo en bandas superior/inferior o lados/centro. */
export type Punto = { id: string; x: number; y: number };

/**
 * partes: puntos del dibujo en px.
 * Ordena por y (empate: x); las primeras ceil(n/2) van a «arriba», el resto a «abajo».
 * Dentro de cada banda se ordena por x ascendente (empate: y). No modifica la entrada.
 * n = 0 → dos listas vacías.
 */
export function repartirBandas(
  partes: readonly Punto[],
): { arriba: string[]; abajo: string[] } {
  const sorted = [...partes].sort((a, b) => a.y - b.y || a.x - b.x);
  const n = sorted.length;
  const mid = Math.ceil(n / 2);

  const arriba = sorted
    .slice(0, mid)
    .sort((a, b) => a.x - b.x || a.y - b.y)
    .map(p => p.id);
  const abajo = sorted
    .slice(mid)
    .sort((a, b) => a.x - b.x || a.y - b.y)
    .map(p => p.id);

  return { arriba, abajo };
}

/**
 * partes: puntos del dibujo en px. ancho: ancho del lienzo. maxLado: máximo de puntos por lado.
 * Ordena por |x − ancho/2| descendente (empate: id alfabético);
 * las primeras min(maxLado * 2, n) van a «lados», el resto a «centro».
 * `lados` conserva ese orden (los más alejados del centro primero);
 * `centro` se devuelve en el orden original de la entrada. No modifica la entrada.
 */
export function repartirMixto(
  partes: readonly Punto[],
  ancho: number,
  maxLado: number,
): { lados: string[]; centro: string[] } {
  const centroSet = new Set<string>();
  partes.forEach(p => centroSet.add(p.id));

  const sorted = [...partes].sort((a, b) => {
    const da = Math.abs(a.x - ancho / 2);
    const db = Math.abs(b.x - ancho / 2);
    return da - db || a.id.localeCompare(b.id);
  });
  // sorted está ascendente por distancia; invierto para tener descendente
  sorted.reverse();

  const k = Math.min(maxLado * 2, partes.length);
  const lados = sorted.slice(0, k).map(p => {
    centroSet.delete(p.id);
    return p.id;
  });

  // centro: orden original de la entrada
  const centro = partes.filter(p => centroSet.has(p.id)).map(p => p.id);

  return { lados, centro };
}
