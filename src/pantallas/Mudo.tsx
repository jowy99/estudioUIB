// Juego «Dibujo mudo»: eliges el nombre del número activo; los números aparecen según avanzas, la parte activa se resalta y los avisos llevan ✓/✕ de color.
import { cargarSvg } from '../ui/svgs.ts';
import './juego.css';
import './mudo.css';
import { useEffect, useRef, useState, useMemo } from 'preact/hooks';
import type { Diagrama } from '../contenido/esquema.ts';
import type { Datos } from '../datos/useDatos.ts';
import { registrar } from '../datos/db.ts';
import { colocarAlLado } from '../estudio/chapas-mudo.ts';
import { alPulsarEnlace, navegar, otraVez } from '../router.ts';
import { Cerrar } from '../ui/Cerrar.tsx';
import { Estado } from '../ui/Estado.tsx';
import { Icono } from '../ui/Iconos.tsx';

/** SVG sin textos (para que no chive los nombres) y su viewBox. */
function mudo(svg: string): { html: string; w: number; h: number } {
  const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
  const raiz = doc.documentElement;
  raiz.querySelectorAll('text, title, desc').forEach(t => t.remove());
  const vb = (raiz.getAttribute('viewBox') ?? '0 0 100 100').split(/[\s,]+/).map(Number);
  raiz.setAttribute('aria-hidden', 'true'); raiz.removeAttribute('width'); raiz.removeAttribute('height');
  return { html: raiz.outerHTML, w: vb[2] || 100, h: vb[3] || 100 };
}

export function Mudo({ datos }: { datos: Datos }): preact.JSX.Element {
  const q = new URLSearchParams(location.search);
  const id = q.get('diagrama');
  const d: Diagrama | undefined = datos.paquetes.flatMap(p => p.diagramas).find(x => x.id === id);
  const [svg, setSvg] = useState<{ html: string; w: number; h: number } | null>(null);
  const [paso, setPaso] = useState(0);                                   // índice del número que toca
  const [fallos, setFallos] = useState<Record<string, number>>({});      // id de parte → fallos antes de acertar
  const [malo, setMalo] = useState<string | null>(null);                 // último id fallado
  const [ancho, setAncho] = useState(0);                                 // ancho de .mv-lienzo
  const lienzo = useRef<HTMLDivElement>(null);
  const dibujo = useRef<HTMLDivElement>(null);
  const [tams, setTams] = useState<Record<string, number> | null>(null); // lado menor de cada estructura
  const [bien, setBien] = useState<string | null>(null);                 // id de la última parte acertada
  const volver = '/juegos/mudo';
  const total = d?.partes.length ?? 0;
  const terminado = total > 0 && paso >= total;

  useEffect(() => {
    if (!d) return;
    void cargarSvg(d.archivo).then(s => { if (s) setSvg(mudo(s)); });
  }, [d?.archivo]);

  // ResizeObserver sobre .mv-lienzo para medir el ancho de contenido
  useEffect(() => {
    const el = lienzo.current;
    if (!el) return;
    const medir = () => { const cs = getComputedStyle(el); setAncho(Math.round(el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight))); };
    medir();
    const ro = new ResizeObserver(() => medir());
    ro.observe(el);
    return () => ro.disconnect();
  }, [svg]);

  // Calcular lado menor de cada estructura en unidades del viewBox
  useEffect(() => {
    if (!svg || ancho <= 0 || tams !== null) return;
    const el = dibujo.current;
    if (!el) return;
    const map: Record<string, number> = {};
    for (const p of d!.partes) {
      const g = el.querySelector(`[data-parte="${p.id}"]`);
      if (g) {
        try { const b = (g as SVGGraphicsElement).getBBox(); map[p.id] = Math.min(b.width, b.height); }
        catch { map[p.id] = 0; }
      } else { map[p.id] = 0; }
    }
    setTams(map);
  }, [svg, ancho]);

  // Foco en el dibujo
  useEffect(() => {
    dibujo.current?.querySelectorAll('[data-parte]').forEach(el => el.classList.toggle('act', !terminado && el.getAttribute('data-parte') === d?.partes[paso]?.id));
  }, [svg, paso, terminado, tams]);

  const opciones = useMemo(() =>
    d ? d.partes.map((p, orig) => ({ id: p.id, nombre: p.nombre, orig })).sort((a, b) => a.nombre.localeCompare(b.nombre, 'ca')) : [],
    [d?.id]
  );

  const c = ancho >= 600 ? 24 : 22;
  const col = svg && ancho > 0 && d ? colocarAlLado(
    d.partes.map(p => ({ x: p.x, y: p.y, t: tams?.[p.id] ?? 0, pref: p.chapa })),
    svg.w, svg.h, ancho, c
  ) : null;
  const aciertos = d?.partes.filter(p => !fallos[p.id]).length ?? 0;

  const contador = terminado ? `${aciertos}/${total}` : svg && ancho > 0 ? `${paso}/${total}` : '';

  function elegir(nom: string) {
    if (terminado) return;
    const parte = d!.partes[paso]!;
    if (nom === parte.id) {
      setMalo(null);
      setBien(parte.id);
      setPaso(paso + 1);
      if (paso + 1 >= d!.partes.length) {
        void registrar('sesion', { juego: 'mudo', aciertos: d!.partes.filter(p => !fallos[p.id]).length, total: d!.partes.length, diagrama: d!.id });
      }
    } else {
      setFallos({ ...fallos, [parte.id]: (fallos[parte.id] ?? 0) + 1 });
      setMalo(nom);
      setBien(null);
    }
  }

  const nombre = (pid: string) => d!.partes.find(p => p.id === pid)?.nombre ?? '';

  if (!d) return <Estado tipo="vacio" titulo="No encontramos ese dibujo" texto="Elige otro dibujo de la lista." acciones={[{ texto: 'Ver dibujos', href: volver, principal: true }]} />;

  return (
    <div class="p-juego p-mudo">
      <div class="ghead">
        <Cerrar onClick={() => navegar(volver)} />
        <b class="mv-titulo">{d.titulo}</b>
        <span class="count" aria-live="polite">{contador}</span>
      </div>
      <div class="card mv-lienzo" ref={lienzo}>
        {svg ? <div class="mv-zona" style={{ height: col ? `${col.H}px` : undefined, '--c': `${c}px` }}>
          <div class={'mv-dibujo' + (!terminado ? ' foco' : '')} ref={dibujo} style={{ left: 0, top: 0, width: `${ancho}px`, height: `${ancho * svg.h / svg.w}px` }} dangerouslySetInnerHTML={{ __html: svg.html }} />
          {col && tams ? <>
            <svg class="mv-guias" viewBox={`0 0 ${ancho} ${col.H}`} aria-hidden="true">
              {d.partes.map((p, i) => {
                if (!terminado && i > paso) return null;
                if (!col.partes[i]?.linea) return null;
                const [a, c2] = col.partes[i]!.linea;
                const act = i === paso && !terminado ? ' act' : '';
                return <polyline key={p.id} class={act} points={`${a.x},${a.y} ${c2.x},${c2.y}`} />;
              })}
            </svg>
            {d.partes.map((p, i) => {
              if (!terminado && i > paso) return null;
              if (!col.partes[i]?.linea) return null;
              const a = col.partes[i]!.ancla;
              const act = i === paso && !terminado ? ' act' : '';
              return <span key={`a-${p.id}`} class={`mv-ancla${act}`} style={{ left: `${a.x}px`, top: `${a.y}px` }} aria-hidden="true" />;
            })}
            {d.partes.map((p, i) => {
              if (!terminado && i > paso) return null;
              const ch = col.partes[i]?.chapa;
              if (!ch) return null;
              let cls = 'mv-chapa';
              if (!terminado && i === paso) cls += ' act';
              else if (terminado) cls += (fallos[p.id] ?? 0) > 0 ? ' repaso' : ' ok';
              return <span key={`c-${p.id}`} class={cls} style={{ left: `${ch.x}px`, top: `${ch.y}px` }} aria-hidden="true">{i + 1}</span>;
            })}
          </> : null}
        </div> : <p class="note">Cargando el dibujo…</p>}
      </div>
      {!terminado ? <>
        {(() => {
          const aviso = <div class={'mv-aviso' + (malo ? ' mal' : bien ? ' ok' : '')} role="status" aria-live="polite">
                {malo ? <><span class="mv-aviso-ico" aria-hidden="true">✕</span><span>No es «{nombre(malo)}». Prueba otra.</span></> : bien ? (() => { const n = d!.partes.findIndex(pp => pp.id === bien) + 1; return <><span class="mv-aviso-ico" aria-hidden="true">✓</span><span>¡Correcto! El {n} es «{nombre(bien)}».</span></>; })() : null}
              </div>;
          const juego: preact.JSX.Element = <>
            <p class="mv-pregunta" id="mv-preg" aria-live="polite">¿Qué estructura es el número {paso + 1}?</p>
            {aviso}
            <div class="mv-opciones" role="group" aria-labelledby="mv-preg">
              {opciones.map(o => {
                let cls = 'mv-op';
                let contenido: preact.JSX.Element;
                if (o.orig < paso) {
                  cls += ' hecha';
                  contenido = <><span class="mv-num">{o.orig + 1}</span><span>{o.nombre}</span><span class="mv-ico" aria-hidden="true">✓</span></>;
                } else if (o.id === malo) {
                  cls += ' mal';
                  contenido = <><span>{o.nombre}</span><span class="mv-ico" aria-hidden="true">✕</span></>;
                } else {
                  contenido = <span>{o.nombre}</span>;
                }
                if (o.nombre.length > 24) cls += ' larga';
                if (o.id === bien) cls += ' recien';
                return <button key={o.id} type="button" class={cls} disabled={o.orig < paso} onClick={() => elegir(o.id)}>{contenido}</button>;
              })}
            </div>
          </>;
          return <div class="mv-juego">{juego}</div>;
        })()}
      </> : <>
        <p class="mv-total" aria-live="polite"><b>{aciertos} de {total}</b> a la primera<span>{aciertos < total ? 'En naranja, las que te costaron más intentos.' : '¡Perfecto!'}</span></p>
        <ol class="mv-lista">
          {d.partes.map((p, i) => {
            const n = fallos[p.id] ?? 0;
            return <li key={p.id}><span class={`mv-chapa ${n > 0 ? 'repaso' : 'ok'}`} aria-hidden="true">{i + 1}</span><span class="mv-nom">{p.nombre}</span>{
              n === 0 ? <span class="mv-est ok">✓ A la primera</span>
              : n === 1 ? <span class="mv-est repaso">↻ 1 fallo</span>
              : <span class="mv-est repaso">↻ {n} fallos</span>
            }</li>;
          })}
        </ol>
        <div class="res-actions">
          <button class="btn primary" onClick={otraVez}>Jugar otra vez</button>
          <a class="btn soft" href={volver} onClick={alPulsarEnlace}><Icono id="i-arrow" clase="ex-izq" />Otros dibujos</a>
        </div>
      </>}
    </div>
  );
}
