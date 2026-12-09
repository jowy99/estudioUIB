/** Reparte los nombres de un dibujo en dos columnas laterales sin que se solapen (píxeles del lienzo). */
export type Anc = { id: string; x: number; y: number };
export type Lado = 'i' | 'd';
export type Puesta = { id: string; lado: Lado; top: number };

/**
 * anclas: punto de cada parte en px. alto: altura en px de la etiqueta de cada id.
 * Mitad izquierda = las que tienen menor x (ceil(n/2)); el resto, a la derecha.
 * En cada lado se ordena por y y se baja cada etiqueta lo justo para no pisar la anterior; si la última
 * se sale de altoTotal se sube lo posible. Nunca devuelve top < 0.
 */
export function repartir(anclas: Anc[], alto: Record<string, number>, altoTotal: number, hueco: number): Puesta[] {
  const porX = [...anclas].sort((a, b) => a.x - b.x || a.y - b.y);
  const nIzq = Math.ceil(porX.length / 2);
  const lados: [Lado, Anc[]][] = [['i', porX.slice(0, nIzq)], ['d', porX.slice(nIzq)]];
  const salida: Puesta[] = [];
  for (const [lado, grupo] of lados) {
    const g = [...grupo].sort((a, b) => a.y - b.y);
    const tops: number[] = [];
    let fin = -hueco;
    g.forEach(a => {
      const h = alto[a.id] ?? 0;
      const t = Math.max(a.y - h / 2, fin + hueco, 0);
      tops.push(t);
      fin = t + h;
    });
    let limite = altoTotal;
    for (let i = g.length - 1; i >= 0; i--) {
      const h = alto[g[i]!.id] ?? 0;
      tops[i] = Math.min(tops[i]!, limite - h);
      limite = tops[i]! - hueco;
    }
    fin = -hueco;
    g.forEach((a, i) => {
      const h = alto[a.id] ?? 0;
      tops[i] = Math.max(tops[i]!, fin + hueco, 0);
      fin = tops[i]! + h;
      salida.push({ id: a.id, lado, top: tops[i]! });
    });
  }
  return salida;
}
