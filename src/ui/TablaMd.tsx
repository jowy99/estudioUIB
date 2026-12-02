// Idea clave con Markdown: si trae una tabla, la pinta como tabla (ancho) o tarjetas (estrecho).
import { partirTabla } from '../contenido/markdown.ts';

type Props = { md: string; texto: (s: string) => preact.ComponentChild; clase?: string };

export function Idea({ md, texto, clase }: Props): preact.JSX.Element {
  const t = partirTabla(md);
  if (!t) return <p class={clase}>{texto(md)}</p>;
  return (
    <div class={clase}>
      {t.antes && <p>{texto(t.antes)}</p>}
      <div class="md-tabla" role="table" aria-label="Tabla comparativa" style={`--n:${t.cabecera.length}`}>
        <div class="md-fila md-cab" role="row">{t.cabecera.map(c => <div role="columnheader">{texto(c)}</div>)}</div>
        {t.filas.map(f => (
          <div class="md-fila" role="row">{f.map((c, i) => <div role="cell" data-label={t.cabecera[i] ?? ''}>{texto(c)}</div>)}</div>
        ))}
      </div>
      {t.despues && <p>{texto(t.despues)}</p>}
    </div>
  );
}
