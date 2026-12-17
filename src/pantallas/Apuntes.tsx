// Pantalla de apuntes: glosario por asignatura con buscador y repaso en tarjetas.
import { textoPlano as limpio } from '../contenido/util.ts';
import { useState, useMemo, useRef } from 'preact/hooks';
import { Tarjetas } from '../ui/Tarjetas.tsx';
import { Icono } from '../ui/Iconos.tsx';
import { Estado } from '../ui/Estado.tsx';
import { ElegirAsignatura } from './Juegos.tsx';
import { SelectorAsignatura } from '../ui/SelectorAsignatura.tsx';
import { PLAN_3 } from '../contenido/plan.ts';
import type { TemaResumen } from '../estudio/resumen-propio.ts';
import { normalizar } from '../estudio/buscar.ts';
import type { Datos } from '../datos/useDatos.ts';
import './apuntes.css';
import './imprimir.css';
import { miResumen } from '../estudio/resumen-propio.ts';
import { alPulsarEnlace } from '../router.ts';
import { mazo } from '../estudio/mazo.ts';
import { esIOS } from '../ui/plataforma.ts';
import { pedirPdf } from '../datos/sincronizar.ts';
import { avisar } from '../ui/Toast.tsx';

export function Apuntes({ datos }: { datos: Datos }): preact.JSX.Element {
  const [filtro, setFiltro] = useState('');
  const [repasando, setRepasando] = useState(false);
  const [abierto, setAbierto] = useState<{ termino: string; definicion: string } | null>(null);
  const detalle = useRef<HTMLDialogElement>(null);
  const abrirTermino = (c: { termino: string; definicion: string }) => { setAbierto(c); detalle.current?.showModal(); };
  const [vista, setVista] = useState<'glosario' | 'resumen'>(() => location.hash === '#resumen' || location.hash === '#notas' ? 'resumen' : 'glosario');

  const paquetes = useMemo(() =>
    datos.paquetes.filter(p => p.conceptos.length > 0),
    [datos.paquetes]
  );

  // Por defecto, la primera asignatura con conceptos
  // Con varias asignaturas se empieza en la pantalla de elegir; con una sola, directo al glosario
  const [asig, setAsig] = useState<string | null>(paquetes.length === 1 ? paquetes[0]!.asignatura.id : null);

  const asignaturas = useMemo(() =>
    paquetes.map(p => p.asignatura),
    [datos.paquetes]
  );

  const conceptosAsig = useMemo(() => {
    if (!asig) return [];
    const p = datos.paquetes.find(p => p.asignatura.id === asig);
    if (!p) return [];
    return p.conceptos.slice().sort((a, b) =>
      a.termino.localeCompare(b.termino, 'ca')
    );
  },
  [asig, datos.paquetes]);

  const nombreCorto = useMemo(() => {
    if (!asig) return '';
    const p = datos.paquetes.find(p => p.asignatura.id === asig);
    return p?.asignatura.nombreCorto ?? '';
  },
  [asig, datos.paquetes]);

  const colorAsig = useMemo(() => {
    const c = datos.paquetes.find(p => p.asignatura.id === asig)?.asignatura.color;
    return (c ? { '--c': c.claro, '--cd': c.oscuro } : {}) as Record<string, string>;
  }, [asig, datos.paquetes]);

  const filtrados = useMemo(() => {
    if (!filtro.trim()) return conceptosAsig;
    const q = normalizar(filtro);
    return conceptosAsig.filter(c =>
      normalizar(c.termino).includes(q) || normalizar(c.definicion).includes(q)
    );
  },
  [filtro, conceptosAsig]);

  return (
    <div class="p-apuntes">
      <h1 class="ap-h1">Apuntes</h1>
      <div class="segmentos ap-vistas" role="tablist" aria-label="Qué ver">
        <button role="tab" aria-selected={vista === 'glosario'} onClick={() => { setVista('glosario'); history.replaceState(null, '', '/apuntes'); }}>Glosario</button>
        <button role="tab" aria-selected={vista === 'resumen'} onClick={() => { setVista('resumen'); history.replaceState(null, '', '/apuntes#resumen'); }}>Mi resumen</button>
      </div>
      {vista === 'resumen' ? (() => { const r = miResumen(datos.paquetes, datos.eventos); return r.length === 0
        ? <Estado tipo="vacio" titulo="Tu resumen está vacío" texto="Subraya frases en la teoría o escribe notas: aparecerán aquí ordenadas por tema." acciones={[{ texto: 'Ir a la teoría', href: `/asignatura/${datos.paquetes[0]?.asignatura.id}`, principal: true }]} />
        : <MiResumen resumen={r} />
      })() : <>
      {asig === null ? (
        <ElegirAsignatura datos={{ ...datos, paquetes }} elegir={setAsig} titulo="" sub="¿De qué asignatura quieres ver el glosario?" accion="Ver" seguir={false}
          tiene={p => p.conceptos.length > 0} meta={p => `${p.conceptos.length} ${p.conceptos.length === 1 ? 'término' : 'términos'}`} vacio="Sin glosario todavía" />
      ) : <>
      <p class="ap-sub">Glosario · {nombreCorto} · {conceptosAsig.length} {conceptosAsig.length === 1 ? 'término' : 'términos'}</p>

      {asignaturas.length > 1 && (
        <SelectorAsignatura selector={{ actual: asig!, elegir: id => { setAsig(id); setFiltro(''); setRepasando(false); }, opciones: PLAN_3.map(p => { const pkg = datos.paquetes.find(q => q.asignatura.id === p.id); const tiene = pkg != null && pkg.conceptos.length > 0; return { id: p.id, nombreCorto: p.nombreCorto, tiene, meta: tiene ? `${pkg.conceptos.length} ${pkg.conceptos.length === 1 ? 'término' : 'términos'}` : 'Sin glosario todavía' }; }) }} />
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
          {filtro && <button type="button" class="ap-cancelar" onClick={() => setFiltro('')}>Cancelar</button>}
        </label>
        <button class="btn primary" onClick={() => setRepasando(!repasando)}>
          {repasando ? 'Ver la lista' : 'Repasar en tarjetas'}
        </button>
      </div>
      {repasando ? (() => {
        const ordenados = mazo(filtrados.map(c => c.id), datos.eventos);
        const nToca = ordenados.filter(c => c.estado === 'toca').length;
        const nNuevas = ordenados.filter(c => c.estado === 'nueva').length;
        const nAprendidas = ordenados.filter(c => c.estado === 'aprendida').length;
        return (
          <>
            <h2>Tus tarjetas</h2>
            <p class="ap-sub">{nToca} para hoy · {nNuevas} nuevas · {nAprendidas} aprendidas</p>
            <Tarjetas
              tarjetas={ordenados.map(c => ({
                id: c.id,
                frente: filtrados.find(f => f.id === c.id)!.termino,
                dorso: `**${filtrados.find(f => f.id === c.id)!.termino}:** ${filtrados.find(f => f.id === c.id)!.definicion}`,
                estado: c.estado,
              }))}
              md={t => limpio(t)}
              valorar
            />
          </>
        );
      })() : (
        <ul class="ap-lista" role="list" style={colorAsig}>
          {filtrados.map(c => (
            <li key={c.id}>
              <div class="card ap-item" role="button" tabIndex={0}
                onClick={() => abrirTermino(c)}
                onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrirTermino(c); } }}>
                <b class="ap-t">{c.termino}</b>
                <span class="ap-d">{limpio(c.definicion)}</span>
              </div>
            </li>
          ))}
        </ul>
      )}

      <dialog class="ap-detalle" ref={detalle} aria-label="Término" onClick={e => { if (e.target === e.currentTarget) detalle.current?.close(); }}>
        {abierto && <>
          <div class="sheet-h"><h2>{abierto.termino}</h2>
            <button type="button" class="iconbtn" aria-label="Cerrar" onClick={() => detalle.current?.close()}>✕</button></div>
          <p>{limpio(abierto.definicion)}</p>
        </>}
      </dialog>

      {filtrados.length === 0 && !repasando && (
        <p class="ap-vacio">Ningún término con «{filtro}».</p>
      )}
      </>}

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

/** Portada de la hoja impresa (solo se ve al imprimir). */
function Portada({ resumen }: { resumen: TemaResumen[] }) {
  const asignaturas = [...new Set(resumen.map(t => t.asignatura))];
  const unaAsignatura = asignaturas.length === 1;
  const titulo = unaAsignatura ? asignaturas[0]! : 'Mis apuntes';
  const subtitulo = resumen.length === 1 ? resumen[0]!.titulo : unaAsignatura ? `${resumen.length} temas` : `${asignaturas.length} asignaturas`;
  const fecha = new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
  return (
    <header class="rs-portada">
      <p class="rs-marca">Brot</p>
      <h1>{titulo}</h1>
      <p class="rs-sub">{subtitulo}</p>
      <p class="rs-meta">Subrayados y notas · {fecha}</p>
    </header>
  );
}


/** iPhone/iPad: el PDF lo hace el servidor y se abre la hoja de compartir (Guardar en Archivos, AirDrop…). */
function BotonPdf({ resumen }: { resumen: TemaResumen[] }) {
  const [estado, setEstado] = useState<'listo' | 'haciendo' | 'compartir'>('listo');
  const archivo = useRef<File | null>(null);
  const pulsar = async () => {
    try {
      if (estado !== 'compartir' || !archivo.current) {
        setEstado('haciendo');
        archivo.current = new File([await pedirPdf(resumen)], 'mis-apuntes.pdf', { type: 'application/pdf' });
      }
      const f = archivo.current;
      if (!navigator.canShare?.({ files: [f] })) {
        const u = URL.createObjectURL(f);
        window.open(u, '_blank');
        setTimeout(() => URL.revokeObjectURL(u), 60_000);
        archivo.current = null; setEstado('listo'); return;
      }
      try { await navigator.share({ files: [f], title: 'Mis apuntes' }); }
      catch (e) {
        if ((e as Error).name === 'NotAllowedError') { setEstado('compartir'); return; }
        if ((e as Error).name !== 'AbortError') throw new Error('No se pudo abrir el menú de compartir.');
      }
      archivo.current = null; setEstado('listo');
    } catch (e) { archivo.current = null; setEstado('listo'); avisar((e as Error).message, 'error', 4000); }
  };
  return (
    <button class="btn soft rs-imprimir" onClick={() => void pulsar()} disabled={estado === 'haciendo'} aria-busy={estado === 'haciendo'}>
      {estado === 'haciendo' ? 'Preparando PDF…' : estado === 'compartir' ? 'Compartir PDF' : 'Guardar en PDF'}
    </button>
  );
}

function MiResumen({ resumen }: { resumen: TemaResumen[] }) {
  return (
    <>
      {esIOS() ? <BotonPdf resumen={resumen} /> : <button class="btn soft rs-imprimir" onClick={() => window.print()}>Imprimir o guardar en PDF</button>}
      <Portada resumen={resumen} />
      {resumen.map(t => (
        <section key={t.id}>
          <h2 class="rs-tema">{t.titulo}<small>{t.asignatura}</small></h2>
          {t.apartados.map(a => (
            <article class="rs-ap" key={a.id}>
              <h3><a href={`/teoria/${a.id}`} onClick={alPulsarEnlace}>{a.titulo}</a></h3>
              <ul class="ap-subs">{a.subrayados.map(s => <li key={s}><mark>{s}</mark></li>)}</ul>
              {a.nota && <p class="rs-nota">{a.nota}</p>}
            </article>
          ))}
        </section>
      ))}
    </>
  );
}
