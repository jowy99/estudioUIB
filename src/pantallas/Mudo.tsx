// Juego «Dibujo mudo» (propuesta 18): el dibujo sale con números en lugar de nombres.
// Tocas un número y luego su nombre (o al revés); al comprobar, cada número se marca bien o mal.
import './juego.css';
import './clasifica.css';
import { useEffect, useState } from 'preact/hooks';
import type { Diagrama } from '../contenido/esquema.ts';
import type { Datos } from '../datos/useDatos.ts';
import { recargarDatos } from '../datos/useDatos.ts';
import { registrar } from '../datos/db.ts';
import { barajar } from '../estudio/juego.ts';
import { alPulsarEnlace, navegar } from '../router.ts';
import { Estado } from '../ui/Estado.tsx';
import { Icono } from '../ui/Iconos.tsx';

const SVGS = import.meta.glob('../../contenido/*/diagramas/*.svg', { query: '?raw', import: 'default' }) as Record<string, () => Promise<string>>;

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
  const [marcado, setMarcado] = useState<string | null>(null);            // número seleccionado
  const [nombreSel, setNombreSel] = useState<string | null>(null);        // nombre seleccionado
  const [comprobado, setComprobado] = useState(false);
  const volver = '/juegos/mudo';

  useEffect(() => {
    if (!d) return;
    const k = Object.keys(SVGS).find(x => x.endsWith('/' + d.archivo));
    if (k) void SVGS[k]!().then(s => setSvg(mudo(s)));
  }, [d?.archivo]);

  if (!d) return <Estado tipo="vacio" titulo="No encontramos ese dibujo" texto="Elige otro dibujo de la lista." acciones={[{ texto: 'Ver dibujos', href: volver, principal: true }]} />;
  const estilo = { '--c': '#0b7a75', '--cd': '#7fd3cc' } as Record<string, string>;
  const aciertos = d.partes.filter(p => asignado[p.id] === p.id).length;

  const nombre = (pid: string) => d.partes.find(p => p.id === pid)?.nombre ?? '';
  const usados = new Set(Object.values(asignado));
  function unir(num: string, nom: string) {
    setAsignado(a => { const r = { ...a }; for (const k of Object.keys(r)) if (r[k] === nom) delete r[k]; r[num] = nom; return r; });
    setMarcado(null); setNombreSel(null);
  }
  const tocarNumero = (num: string) => { if (comprobado) return; if (nombreSel) unir(num, nombreSel); else setMarcado(m => m === num ? null : num); };
  const tocarNombre = (nom: string) => { if (comprobado) return; if (marcado) unir(marcado, nom); else setNombreSel(n => n === nom ? null : nom); };
  function comprobar() {
    setComprobado(true);
    void registrar('sesion', { juego: 'mudo', aciertos, total: d!.partes.length, diagrama: d!.id }).then(recargarDatos);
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
            const elegido = asignado[p.id];
            const estado = comprobado ? (elegido === p.id ? ' bien' : ' mal') : marcado === p.id ? ' sel' : elegido ? ' lleno' : '';
            return <button class={`mu-num${estado}`} style={{ left: `${p.x / svg.w * 100}%`, top: `${p.y / svg.h * 100}%` }}
              aria-label={`Número ${k + 1}${elegido ? `: ${nombre(elegido)}` : ''}`} aria-pressed={marcado === p.id} onClick={() => tocarNumero(p.id)}>{k + 1}</button>;
          })}
        </div> : <p class="note">Cargando el dibujo…</p>}
      </div>
      {!comprobado ? <>
        <p class="cl-ayuda">Toca un número y después su nombre.</p>
        <div class="mu-nombres" role="group" aria-label="Nombres">
          {nombres.map(n => {
            const num = Object.keys(asignado).find(k => asignado[k] === n);
            return <button class={`mu-nombre${nombreSel === n ? ' sel' : ''}${usados.has(n) ? ' usado' : ''}`} aria-pressed={nombreSel === n} onClick={() => tocarNombre(n)}>
              {num && <span class="mu-chip">{d.partes.findIndex(p => p.id === num) + 1}</span>}{nombre(n)}</button>;
          })}
        </div>
        <button class="btn primary or-comprobar" disabled={Object.keys(asignado).length < d.partes.length} onClick={comprobar}>Comprobar</button>
      </> : <>
        <p class="mu-total" aria-live="polite"><b>{aciertos} de {d.partes.length}</b> {aciertos === d.partes.length ? '¡Todas bien!' : 'bien. Repasa las marcadas.'}</p>
        <ol class="mu-solucion">{d.partes.map((p, k) => <li class={asignado[p.id] === p.id ? 'bien' : 'mal'}><b>{k + 1}</b> {p.nombre}{asignado[p.id] !== p.id && <small> · pusiste «{nombre(asignado[p.id] ?? '')}»</small>}</li>)}</ol>
        <div class="res-actions">
          <button class="btn primary" onClick={() => location.reload()}>Jugar otra vez</button>
          <a class="btn soft" href={volver} onClick={alPulsarEnlace}><Icono id="i-arrow" clase="ex-izq" />Otros dibujos</a>
        </div>
      </>}
    </div>
  );
}
