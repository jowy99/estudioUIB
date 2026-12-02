// Juego «Dibujo mudo» (propuesta 18): el dibujo sale con números en lugar de nombres.
// Tocas un número y luego su nombre (o al revés); al comprobar, cada número se marca bien o mal.
import { cargarSvg } from '../ui/svgs.ts';
import './juego.css';
import './clasifica.css';
import { useEffect, useState } from 'preact/hooks';
import type { Diagrama } from '../contenido/esquema.ts';
import type { Datos } from '../datos/useDatos.ts';
import { registrar } from '../datos/db.ts';
import { barajar } from '../estudio/juego.ts';
import { alPulsarEnlace, navegar, otraVez } from '../router.ts';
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
  const [nombres] = useState(() => d ? barajar(d.partes.map(p => p.id)) : []);
  const [asignado, setAsignado] = useState<Record<string, string>>({});   // número (id de parte) → nombre elegido (id)
  const [paso, setPaso] = useState(0);            // índice del número actual
  const [comprobado, setComprobado] = useState(false);
  const volver = '/juegos/mudo';

  useEffect(() => {
    if (!d) return;
    void cargarSvg(d.archivo).then(s => { if (s) setSvg(mudo(s)); });
  }, [d?.archivo]);

  if (!d) return <Estado tipo="vacio" titulo="No encontramos ese dibujo" texto="Elige otro dibujo de la lista." acciones={[{ texto: 'Ver dibujos', href: volver, principal: true }]} />;
  const estilo = { '--c': '#0b7a75', '--cd': '#7fd3cc' } as Record<string, string>;
  const aciertos = d.partes.filter(p => asignado[p.id] === p.id).length;

  const nombre = (pid: string) => d.partes.find(p => p.id === pid)?.nombre ?? '';
  const usados = new Set(Object.values(asignado));
  function elegir(nom: string) {
    if (comprobado) return;
    const num = d!.partes[paso]!.id;
    const nuevo = { ...asignado };
    for (const k of Object.keys(nuevo)) if (nuevo[k] === nom) delete nuevo[k];
    nuevo[num] = nom;
    setAsignado(nuevo);
    const n = d!.partes.length;
    for (let j = 1; j <= n; j++) { const sig = (paso + j) % n; if (!nuevo[d!.partes[sig]!.id]) { setPaso(sig); return; } }
  }
  function comprobar() {
    setComprobado(true);
    void registrar('sesion', { juego: 'mudo', aciertos, total: d!.partes.length, diagrama: d!.id });
  }

  return (
    <div class="p-juego p-clasifica" style={estilo}>
      <div class="ghead">
        <button class="iconbtn" aria-label="Salir del juego" onClick={() => navegar(volver)}>✕</button>
        <b class="mu-titulo">{d.titulo}</b>
        <span class="count" aria-live="polite">{comprobado ? `${aciertos}/${d.partes.length}` : `${Object.keys(asignado).length}/${d.partes.length}`}</span>
      </div>
      <div class="card mu-lienzo">
        {svg ? <div class="mu-svg" style={{ aspectRatio: `${svg.w} / ${svg.h}` }}>
          <div class="mu-dibujo" dangerouslySetInnerHTML={{ __html: svg.html }} />
          {d.partes.map((p, k) => {
            const pos = { left: `${p.x / svg.w * 100}%`, top: `${p.y / svg.h * 100}%` };
            if (comprobado) return <span class={`mu-num mu-fijo ${asignado[p.id] === p.id ? 'bien' : 'mal'}`} style={pos} aria-hidden="true">{k + 1}</span>;
            if (k !== paso) return null;
            return <span class="mu-num mu-actual" style={pos} aria-hidden="true">{k + 1}</span>;
          })}
        </div> : <p class="note">Cargando el dibujo…</p>}
      </div>
      {!comprobado ? <>
        <div class="mu-paso">
          <button class="iconbtn" aria-label="Número anterior" onClick={() => setPaso((paso + d.partes.length - 1) % d.partes.length)}>‹</button>
          <p class="cl-ayuda" aria-live="polite">¿Qué parte es el número {paso + 1}? <small>{paso + 1} de {d.partes.length}</small></p>
          <button class="iconbtn" aria-label="Número siguiente" onClick={() => setPaso((paso + 1) % d.partes.length)}>›</button>
        </div>
        <div class="mu-nombres" role="group" aria-label="Nombres">
          {nombres.map(n => {
            const actual = asignado[d.partes[paso]!.id];
            const num = Object.keys(asignado).find(k => asignado[k] === n);
            return <button class={`mu-nombre${actual === n ? ' sel' : ''}${usados.has(n) ? ' usado' : ''}`} aria-pressed={actual === n} onClick={() => elegir(n)}>
              {num && <span class="mu-chip">{d.partes.findIndex(p => p.id === num) + 1}</span>}{nombre(n)}</button>;
          })}
        </div>
        <button class="btn primary or-comprobar" disabled={Object.keys(asignado).length < d.partes.length} onClick={comprobar}>Comprobar</button>
      </> : <>
        <p class="mu-total" aria-live="polite"><b>{aciertos} de {d.partes.length}</b> {aciertos === d.partes.length ? '¡Todas bien!' : 'bien. Repasa las marcadas.'}</p>
        <ol class="mu-solucion">{d.partes.map((p, k) => <li class={asignado[p.id] === p.id ? 'bien' : 'mal'}><b>{k + 1}</b> {p.nombre}{asignado[p.id] !== p.id && <small> · pusiste «{nombre(asignado[p.id] ?? '')}»</small>}</li>)}</ol>
        <div class="res-actions">
          <button class="btn primary" onClick={otraVez}>Jugar otra vez</button>
          <a class="btn soft" href={volver} onClick={alPulsarEnlace}><Icono id="i-arrow" clase="ex-izq" />Otros dibujos</a>
        </div>
      </>}
    </div>
  );
}
