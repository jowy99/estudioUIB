// Utilidades comunes sobre el contenido de los paquetes.
import type { Paquete } from './esquema.ts';
import { trocear } from './markdown.ts';

/** Apartado por id con su paquete, tema y subtema (null si no existe). */
export function localizar(paquetes: Paquete[], id: string) {
  for (const p of paquetes) for (const t of p.temas) for (const s of t.subtemas) {
    const a = s.apartados.find(x => x.id === id);
    if (a) return { p, t, s, a };
  }
  return null;
}

/** Texto sin marcas de Markdown: quita **negrita**, *cursiva* y deja solo el texto de los enlaces [[id|texto]]. */
export function textoPlano(md: string): string {
  return trocear(md).map(t => t.texto).join('');
}
