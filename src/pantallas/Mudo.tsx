// Juego «Dibujo mudo»: sale un número cada vez; eliges su nombre y, si aciertas, la etiqueta se queda en la parte.
import { cargarSvg } from '../ui/svgs.ts';
import './juego.css';
import './clasifica.css';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Diagrama } from '../contenido/esquema.ts';
import type { Datos } from '../datos/useDatos.ts';
import { registrar } from '../datos/db.ts';
import { apartar, cabe, type Caja } from '../estudio/etiquetas.ts';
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
  const [paso, setPaso] = useState(0);                                   // índice del número que toca
  const [fallos, setFallos] = useState<Record<string, number>>({});      // id de parte → fallos antes de acertar
  const [malo, setMalo] = useState<string | null>(null);                 // último nombre fallado (se pone rojo un momento)
  const [medida, setMedida] = useState({ w: 0, h: 0 });                  // tamaño en px del dibujo
  const lienzo = useRef<HTMLDivElement>(null);
  const medidor = useRef<HTMLDivElement>(null);
  const [anchos, setAnchos] = useState<number[]>([]);                    // ancho real en px de cada etiqueta con nombre
  const volver = '/juegos/mudo';
  const total = d?.partes.length ?? 0;
  const terminado = total > 0 && paso >= total;

  useEffect(() => {
    if (!d) return;
    void cargarSvg(d.archivo).then(s => { if (s) setSvg(mudo(s)); });
  }, [d?.archivo]);

  useEffect(() => {
    const el = lienzo.current;
    if (!el) return;
    const medir = () => setMedida({ w: el.clientWidth, h: el.clientHeight });
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, [svg]);

  useEffect(() => {
    const el = medidor.current;
    if (!el) return;
    const w = Array.from(el.children).map(c => (c as HTMLElement).offsetWidth);
    setAnchos(prev => prev.length === w.length && prev.every((v, i) => v === w[i]) ? prev : w);
  }, [svg, medida.w]);

  if (!d) return <Estado tipo="vacio" titulo="No encontramos ese dibujo" texto="Elige otro dibujo de la lista." acciones={[{ texto: 'Ver dibujos', href: volver, principal: true }]} />;
  const estilo = { '--c': '#0b7a75', '--cd': '#7fd3cc' } as Record<string, string>;
  const nombre = (pid: string) => d.partes.find(p => p.id === pid)?.nombre ?? '';
  const primera = d.partes.filter(p => !fallos[p.id]).length;            // aciertos a la primera
  const hechos = new Set(d.partes.slice(0, paso).map(p => p.id));
  const punto = (k: number) => ({ x: d.partes[k]!.x / (svg?.w ?? 1) * medida.w, y: d.partes[k]!.y / (svg?.h ?? 1) * medida.h });
  const conNombre: Caja[] = svg && medida.w > 0 && anchos.length === d.partes.length ? d.partes.map((_, k) => ({ ...punto(k), w: anchos[k]!, h: 24 })) : [];
  const puntos: Caja[] = svg && medida.w > 0 ? d.partes.map((_, k) => ({ ...punto(k), w: 30, h: 30 })) : [];
  const estrecho = medida.w > 0 && (conNombre.length === 0 || !cabe(conNombre, puntos, medida.w, medida.h));   // sin sitio para los nombres: solo número + leyenda

  function elegir(nom: string) {
    if (terminado) return;
    const parte = d!.partes[paso]!;
    if (nom === parte.id) {
      setMalo(null);
      setPaso(paso + 1);
      if (paso + 1 >= d!.partes.length) {
        void registrar('sesion', { juego: 'mudo', aciertos: d!.partes.filter(p => !fallos[p.id]).length, total: d!.partes.length, diagrama: d!.id });
      }
    } else {
      setFallos({ ...fallos, [parte.id]: (fallos[parte.id] ?? 0) + 1 });
      setMalo(nom);
      setTimeout(() => setMalo(null), 700);
    }
  }

  // Etiquetas ya acertadas (tamaño estimado en px) + el punto del número que toca, que es un obstáculo fijo: así ninguna lo tapa.
  const resueltas = d.partes.slice(0, paso);
  const cajas: Caja[] = svg && medida.w > 0
    ? [
        ...resueltas.map((p, k) => ({ x: p.x / svg.w * medida.w, y: p.y / svg.h * medida.h, w: estrecho ? 30 : anchos[k] ?? 30, h: 24 })),
        ...(terminado ? [] : [{ x: d.partes[paso]!.x / svg.w * medida.w, y: d.partes[paso]!.y / svg.h * medida.h, w: 30, h: 30 }]),
      ]
    : [];
  const centros = cajas.length ? apartar(cajas, medida.w, medida.h, 3, new Set(terminado ? [] : [resueltas.length])) : [];

  return (
    <div class="p-juego p-clasifica" style={estilo}>
      <div class="ghead">
        <button class="iconbtn" aria-label="Salir del juego" onClick={() => navegar(volver)}>✕</button>
        <b class="mu-titulo">{d.titulo}</b>
        <span class="count" aria-live="polite">{terminado ? `${primera}/${total}` : `${paso}/${total}`}</span>
      </div>
      <div class="card mu-lienzo">
        {svg ? <div class="mu-svg" ref={lienzo} style={{ aspectRatio: `${svg.w} / ${svg.h}` }}>
          <div class="mu-dibujo" dangerouslySetInnerHTML={{ __html: svg.html }} />
          <div class="mu-medidor" ref={medidor} aria-hidden="true">{d.partes.map((p, k) => <span key={p.id} class="mu-med"><b>{k + 1}</b>{p.nombre}</span>)}</div>
          {centros.length ? <svg class="mu-guias" viewBox={`0 0 ${medida.w} ${medida.h}`} aria-hidden="true">
            {resueltas.map((p, k) => <g key={p.id}><line x1={cajas[k]!.x} y1={cajas[k]!.y} x2={centros[k]!.x} y2={centros[k]!.y} /><circle cx={cajas[k]!.x} cy={cajas[k]!.y} r="2.5" /></g>)}
          </svg> : null}
          {centros.length ? resueltas.map((p, k) => (
            <span key={p.id} class={`mu-etq${fallos[p.id] ? ' fallo' : ''}${estrecho ? ' mu-solo' : ''}`} style={{ left: `${centros[k]!.x}px`, top: `${centros[k]!.y}px` }}>
              <b>{k + 1}</b>{estrecho ? null : p.nombre}
            </span>
          )) : null}
          {!terminado ? <span class="mu-num mu-actual" style={{ left: `${d.partes[paso]!.x / svg.w * 100}%`, top: `${d.partes[paso]!.y / svg.h * 100}%` }} aria-hidden="true">{paso + 1}</span> : null}
        </div> : <p class="note">Cargando el dibujo…</p>}
      </div>
      {estrecho && resueltas.length ? <ol class="mu-leyenda">{resueltas.map((p, k) => <li key={p.id}><b>{k + 1}</b> {p.nombre}</li>)}</ol> : null}
      {!terminado ? <>
        <p class="cl-ayuda mu-pregunta" aria-live="polite">¿Qué parte es el número {paso + 1}? <small>{paso + 1} de {total}</small></p>
        <div class="mu-nombres" role="group" aria-label="Nombres">
          {nombres.filter(n => !hechos.has(n)).map(n => <button key={n} class={`mu-nombre${malo === n ? ' mal' : ''}`} onClick={() => elegir(n)}>{nombre(n)}</button>)}
        </div>
        <p class="mu-aviso" role="status" aria-live="polite">{malo ? `No es «${nombre(malo)}». Prueba otra.` : ''}</p>
      </> : <>
        <p class="mu-total" aria-live="polite"><b>{primera} de {total}</b> a la primera{primera === total ? '. ¡Perfecto!' : '. Las marcadas en naranja te costaron más.'}</p>
        <div class="res-actions">
          <button class="btn primary" onClick={otraVez}>Jugar otra vez</button>
          <a class="btn soft" href={volver} onClick={alPulsarEnlace}><Icono id="i-arrow" clase="ex-izq" />Otros dibujos</a>
        </div>
      </>}
    </div>
  );
}
