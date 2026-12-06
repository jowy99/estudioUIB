// Juego «Dibujo mudo»: sale un número cada vez; eliges su nombre y, si aciertas, la chapa con su número se queda en la parte y el nombre pasa a la leyenda.
import { cargarSvg } from '../ui/svgs.ts';
import './juego.css';
import './clasifica.css';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Diagrama } from '../contenido/esquema.ts';
import type { Datos } from '../datos/useDatos.ts';
import { registrar } from '../datos/db.ts';
import { colocarChapas } from '../estudio/etiquetas.ts';
import { barajar } from '../estudio/juego.ts';
import { alPulsarEnlace, navegar, otraVez } from '../router.ts';
import { Estado } from '../ui/Estado.tsx';
import { Cerrar } from '../ui/Cerrar.tsx';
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

  if (!d) return <Estado tipo="vacio" titulo="No encontramos ese dibujo" texto="Elige otro dibujo de la lista." acciones={[{ texto: 'Ver dibujos', href: volver, principal: true }]} />;
  const estilo = { '--c': '#0b7a75', '--cd': '#7fd3cc' } as Record<string, string>;
  const nombre = (pid: string) => d.partes.find(p => p.id === pid)?.nombre ?? '';
  const primera = d.partes.filter(p => !fallos[p.id]).length;            // aciertos a la primera
  const hechos = new Set(d.partes.slice(0, paso).map(p => p.id));
  const resueltas = d.partes.slice(0, paso);

  // Puntos en px y sitio de cada chapa (calculado una vez con las 9 partes); nada hasta tener medida.
  const listo = svg !== null && medida.w > 0;
  const puntos = listo ? d.partes.map(p => ({ x: p.x / svg.w * medida.w, y: p.y / svg.h * medida.h })) : [];
  const chapa = window.innerWidth >= 640 ? 24 : 22;
  const centros = listo ? colocarChapas(puntos, medida.w, medida.h, chapa) : [];
  const visibles = Math.min(terminado ? total : paso + 1, puntos.length);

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

  return (
    <div class="p-juego p-clasifica" style={estilo}>
      <div class="ghead">
        <Cerrar onClick={() => navegar(volver)} />
        <b class="mu-titulo">{d.titulo}</b>
        <span class="count" aria-live="polite">{terminado ? `${primera}/${total}` : `${paso}/${total}`}</span>
      </div>
      <div class="card mu-lienzo">
        {svg ? <div class="mu-svg" ref={lienzo} style={{ aspectRatio: `${svg.w} / ${svg.h}` }}>
          <div class="mu-dibujo" dangerouslySetInnerHTML={{ __html: svg.html }} />
          {listo && centros.length ? <>
            <svg class="mu-guias" viewBox={`0 0 ${medida.w} ${medida.h}`} aria-hidden="true">
              {d.partes.slice(0, visibles).map((p, k) => <line key={p.id} x1={puntos[k]!.x} y1={puntos[k]!.y} x2={centros[k]!.x} y2={centros[k]!.y} />)}
            </svg>
            {d.partes.slice(0, visibles).map((p, k) => (
              <span key={`p-${p.id}`} class={`mu-punto${k === paso ? ' mu-punto-act' : ''}`} style={{ left: `${puntos[k]!.x}px`, top: `${puntos[k]!.y}px` }} aria-hidden="true" />
            ))}
            {d.partes.slice(0, visibles).map((p, k) => (
              <span key={`c-${p.id}`} class={k === paso ? 'mu-actual' : `mu-etq${fallos[p.id] ? ' fallo' : ''}`} style={{ left: `${centros[k]!.x}px`, top: `${centros[k]!.y}px` }} aria-hidden="true">{k + 1}</span>
            ))}
          </> : null}
        </div> : <p class="note">Cargando el dibujo…</p>}
      </div>
      {resueltas.length ? <ol class="mu-leyenda">{resueltas.map((p, k) => <li key={p.id}><b>{k + 1}</b> {p.nombre}</li>)}</ol> : null}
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
