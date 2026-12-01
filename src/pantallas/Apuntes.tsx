// Pantalla de apuntes: glosario por asignatura con buscador y repaso en tarjetas.
import { useState, useMemo } from 'preact/hooks';
import { Tarjetas } from '../ui/Tarjetas.tsx';
import { Icono } from '../ui/Iconos.tsx';
import { normalizar } from '../estudio/buscar.ts';
import type { Concepto } from '../contenido/esquema.ts';
import type { Datos } from '../datos/useDatos.ts';
import './apuntes.css';
import { notas, subrayados } from '../estudio/marcas.ts';
import { alPulsarEnlace } from '../router.ts';

/** Limpia marcadores de negrita del texto Markdown. */
function limpio(md: string): string {
  return md.replace(/\*\*/g, '');
}

export function Apuntes({ datos }: { datos: Datos }): preact.JSX.Element {
  const [filtro, setFiltro] = useState('');
  const [repasando, setRepasando] = useState(false);
  const [vista, setVista] = useState<'glosario' | 'notas'>(() => location.hash === '#notas' ? 'notas' : 'glosario');

  const paquetes = useMemo(() =>
    datos.paquetes.filter(p => p.conceptos.length > 0),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [datos.paquetes]
  );

  // Por defecto, la primera asignatura con conceptos
  const primera = paquetes[0]?.asignatura.id ?? null;
  const [asig, setAsig] = useState<string | null>(primera);

  const asignaturas = useMemo(() =>
    paquetes.map(p => p.asignatura),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [datos.paquetes]
  );

  const conceptosAsig = useMemo(() => {
    if (!asig) return [];
    const p = datos.paquetes.find(p => p.asignatura.id === asig);
    if (!p) return [];
    return p.conceptos.slice().sort((a, b) =>
      a.termino.localeCompare(b.termino, 'ca')
    );
  }, // eslint-disable-next-line react-hooks/exhaustive-deps
  [asig, datos.paquetes]);

  const nombreCorto = useMemo(() => {
    if (!asig) return '';
    const p = datos.paquetes.find(p => p.asignatura.id === asig);
    return p?.asignatura.nombreCorto ?? '';
  }, // eslint-disable-next-line react-hooks/exhaustive-deps
  [asig, datos.paquetes]);

  const filtrados = useMemo(() => {
    if (!filtro.trim()) return conceptosAsig;
    const q = normalizar(filtro);
    return conceptosAsig.filter(c =>
      normalizar(c.termino).includes(q) || normalizar(c.definicion).includes(q)
    );
  }, // eslint-disable-next-line react-hooks/exhaustive-deps
  [filtro, conceptosAsig]);

  // Apartados con nota o subrayados, en el orden de los apuntes
  const marcadas = useMemo(() => {
    const ns = notas(datos.eventos), subs = subrayados(datos.eventos);
    return datos.paquetes.flatMap(p => p.temas.flatMap(t => t.subtemas.flatMap(s => s.apartados.map(a => ({
      a, asig: p.asignatura.nombreCorto, nota: ns.get(a.id) ?? '', subs: subs.filter(x => x.apartado === a.id),
    }))))).filter(x => x.nota || x.subs.length);
  }, [datos.eventos, datos.paquetes]);

  return (
    <div class="p-apuntes">
      <h1 class="ap-h1">Apuntes</h1>
      <div class="segmentos ap-vistas" role="tablist" aria-label="Qué ver">
        <button role="tab" aria-selected={vista === 'glosario'} onClick={() => { setVista('glosario'); history.replaceState(null, '', '/apuntes'); }}>Glosario</button>
        <button role="tab" aria-selected={vista === 'notas'} onClick={() => { setVista('notas'); history.replaceState(null, '', '/apuntes#notas'); }}>Tus notas{marcadas.length ? ` · ${marcadas.length}` : ''}</button>
      </div>
      {vista === 'notas' ? <TusNotas apartados={marcadas} /> : <>
      <p class="ap-sub">Glosario · {nombreCorto} · {conceptosAsig.length} términos</p>

      {asignaturas.length > 1 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--s2)', marginBottom: 'var(--s2)' }}>
          {asignaturas.map(a => (
            <button
              key={a.id}
              class="chip"
              aria-pressed={asig === a.id}
              onClick={() => setAsig(a.id)}
            >
              {a.nombreCorto}
            </button>
          ))}
        </div>
      )}

      <div class="ap-acciones">
        <label class="ap-campo">
          <Icono id="i-search" />
          <input
            type="search"
            placeholder="Buscar en el glosario"
            value={filtro}
            onInput={e => setFiltro((e.target as HTMLInputElement).value)}
            aria-label="Buscar en el glosario"
          />
        </label>
        <button class="btn primary" onClick={() => setRepasando(!repasando)}>
          {repasando ? 'Ver la lista' : 'Repasar en tarjetas'}
        </button>
      </div>

      {repasando ? (
        <Tarjetas
          tarjetas={filtrados.slice(0, 24).map(c => ({
            id: c.id,
            frente: c.termino,
            dorso: `**${c.termino}:** ${c.definicion}`,
          }))}
          md={t => limpio(t)}
        />
      ) : (
        <dl class="ap-lista">
          {filtrados.map(c => (
            <div class="card ap-item" key={c.id}>
              <dt>{c.termino}</dt>
              <dd>{limpio(c.definicion)}</dd>
            </div>
          ))}
        </dl>
      )}

      {filtrados.length === 0 && !repasando && (
        <p class="ap-vacio">Ningún término con «{filtro}».</p>
      )}

      </>}
      {paquetes.length === 0 && vista === 'glosario' && (
        <div class="card ap-vacio">
          <b>Sin apuntes todavía</b>
          <p>Cuando añadas apuntes de una asignatura, su glosario aparecerá aquí.</p>
        </div>
      )}
    </div>
  );
}

type Marcada = { a: { id: string; numero: string; titulo: string }; asig: string; nota: string; subs: { id: string; texto: string }[] };
/** Tus notas y subrayados de todos los apartados, con enlace a cada uno. */
function TusNotas({ apartados }: { apartados: Marcada[] }) {
  if (!apartados.length) return <div class="card ap-vacio"><b>Aún no tienes notas</b><p>En cualquier apartado de teoría, selecciona texto para subrayarlo o escribe en «Tus notas» al final. Lo verás todo aquí.</p></div>;
  return (
    <ul class="ap-notas">
      {apartados.map(m => (
        <li class="card ap-nota">
          <a class="ap-nota-t" href={`/teoria/${m.a.id}`} onClick={alPulsarEnlace}><small>{m.asig}</small>{m.a.numero} {m.a.titulo}</a>
          {m.nota && <p class="ap-nota-texto">{m.nota}</p>}
          {m.subs.length > 0 && <ul class="ap-subs">{m.subs.map(x => <li>{x.texto}</li>)}</ul>}
        </li>
      ))}
    </ul>
  );
}
