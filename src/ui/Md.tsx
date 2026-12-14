// Texto con el Markdown permitido (**negrita**, *cursiva*), sin enlaces de glosario: para juegos, exámenes y esquemas.
// En Teoría se usa otra versión que además abre la definición de los términos enlazados.
import { trocear } from '../contenido/markdown.ts';

export function Md({ md }: { md: string }) {
  return <>{trocear(md).map(t => { let el: preact.ComponentChild = t.texto; if (t.url) el = <a href={t.url} target="_blank" rel="noopener noreferrer">{t.texto}</a>; if (t.cursiva) el = <em>{el}</em>; if (t.negrita) el = <strong>{el}</strong>; return el; })}</>;
}
