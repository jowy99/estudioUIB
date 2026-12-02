import { useEffect, useRef, useState, useCallback } from 'preact/hooks';
import { cargarSvg } from './svgs.ts';
import { createPortal } from 'preact/compat';
import './diagrama.css';
import type { Diagrama as DatosDiagrama } from '../contenido/esquema.ts';


export function Diagrama({ d, md, juego }: { d: DatosDiagrama; md: (texto: string) => preact.ComponentChild; juego?: { alSalir: () => void } }): preact.JSX.Element {
  const [svg, setSvg] = useState<string | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [nombres, setNombres] = useState(() => {
    try { return localStorage.getItem('dg-nombres') === 'true'; } catch { return false; }
  });
  const [jugando, setJugando] = useState(!!juego);
  const [retoIdx, setRetoIdx] = useState(0);
  const [retoLista, setRetoLista] = useState<readonly string[]>([]);
  const [feedback, setFeedback] = useState<'ok' | 'mal' | null>(null);
  const punteroRef = useRef({ x: 0, y: 0 });
  const [globo, setGlobo] = useState<{ texto: string; x: number; y: number } | null>(null);

  // Contadores del juego en refs para evitar problemas de closure en setTimeout
  const aciertosRef = useRef(0);
  const aPrimeraRef = useRef(0);
  const fallidoRef = useRef<Set<string>>(new Set());

  const lienzoRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<HTMLDivElement>(null);
  const partesRef = useRef<Map<string, { nombre: string; x: number; y: number; info: string }>>(new Map());
  const manejadoresRef = useRef<(() => void)[]>([]);
  const viewBoxRef = useRef<{ w: number; h: number } | null>(null);
  const [, setVbListo] = useState(false);   // fuerza repintar las etiquetas al conocer el viewBox

  // Cargar SVG y resetear estado
  useEffect(() => {
    setSvg(null);
    setSel(null);
    setJugando(false);
    setRetoIdx(0);
    setRetoLista([]);
    aciertosRef.current = 0;
    aPrimeraRef.current = 0;
    fallidoRef.current = new Set();
    setFeedback(null);
    setGlobo(null);
    partesRef.current.clear();
    viewBoxRef.current = null;
    manejadoresRef.current.forEach(fn => fn());
    manejadoresRef.current = [];

    cargarSvg(d.archivo).then(setSvg).catch(() => setSvg(''));
  }, [d.archivo, d.partes]);

  // Iniciar juego automáticamente al montar
  useEffect(() => {
    if (juego) iniciarJuego();
  }, []);

  // Insertar SVG y añadir atributos ARIA
  useEffect(() => {
    if (!svg) return;
    const mapa = new Map(d.partes.map(p => [p.id, { nombre: p.nombre, x: p.x, y: p.y, info: p.info }]));
    partesRef.current = mapa;

    const div = svgRef.current;
    if (!div) return;
    div.innerHTML = svg;
    const svgEl = div.querySelector('svg');

    // Guardar viewBox
    if (svgEl) {
      const vb = svgEl.getAttribute('viewBox');
      if (vb) {
        const partes = vb.split(/[\s,]+/).map(Number);
        if (partes.length === 4) { viewBoxRef.current = { w: partes[2]!, h: partes[3]! }; setVbListo(true); }
      }
    }

    // Añadir atributos ARIA a cada parte
    const partes = div.querySelectorAll('[data-parte]');
    partes.forEach(el => {
      const id = el.getAttribute('data-parte');
      if (!id) return;
      const info = mapa.get(id);
      el.setAttribute('tabindex', '0');
      el.setAttribute('role', 'button');
      el.setAttribute('aria-label', info?.nombre ?? '');
    });
  }, [svg]);

  // Guardar preferencia de nombres
  useEffect(() => {
    try { localStorage.setItem('dg-nombres', String(nombres)); } catch { /* noop */ }
  }, [nombres]);

  // --- Hover globo ---
  useEffect(() => {
    const div = svgRef.current;
    if (!div) return;

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const target = e.target as HTMLElement;
      const parteEl = target.closest('[data-parte]');
      if (parteEl) {
        const id = parteEl.getAttribute('data-parte');
        const info = id ? partesRef.current.get(id) : undefined;
        if (info) {
          const vx = e.clientX + 14;
          const vy = e.clientY + 14;
          const vw = window.innerWidth;
          const vh = window.innerHeight;
          const anchoGlobo = 120;
          const altoGlobo = 32;
          let fx = vx;
          let fy = vy;
          if (vx + anchoGlobo > vw) fx = e.clientX - anchoGlobo - 14;
          if (vy + altoGlobo > vh) fy = e.clientY - altoGlobo - 14;
          setGlobo({ texto: info.nombre, x: fx, y: fy });
        }
      } else {
        setGlobo(null);
      }
    };

    const ocultar = () => setGlobo(null);
    div.addEventListener('pointermove', onMove, { passive: true });
    div.addEventListener('pointerleave', ocultar);
    window.addEventListener('scroll', ocultar, { passive: true, capture: true });
    const quitar = () => {
      div.removeEventListener('pointermove', onMove);
      div.removeEventListener('pointerleave', ocultar);
      window.removeEventListener('scroll', ocultar, { capture: true });
    };
    manejadoresRef.current.push(quitar);
    return quitar;
  }, [svg]);

  // --- Selección ---
  const seleccionar = useCallback((id: string) => {
    if (jugando) return;
    setSel(prev => prev === id ? null : id);
  }, [jugando]);

  // --- Juego ---
  const iniciarJuego = () => {
    const ids = d.partes.map(p => p.id);
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j]!, ids[i]!];
    }
    setRetoLista(ids);
    setRetoIdx(0);
    aciertosRef.current = 0;
    aPrimeraRef.current = 0;
    fallidoRef.current = new Set();
    setJugando(true);
    setSel(null);
    setFeedback(null);
  };

  const salirJuego = () => {
    setJugando(false);
    setRetoIdx(0);
    setRetoLista([]);
    aciertosRef.current = 0;
    aPrimeraRef.current = 0;
    fallidoRef.current = new Set();
    setFeedback(null);
  };

  const manejarTocParteJuego = useCallback((id: string) => {
    if (!jugando || feedback) return;
    const esperado = retoLista[retoIdx];
    if (!esperado) return;

    // Marca la parte tocada (verde o temblor) durante 600 ms
    const el = svgRef.current?.querySelector(`[data-parte="${id}"]`);
    const clase = id === esperado ? 'ok' : 'mal';
    el?.classList.add(clase);
    setTimeout(() => el?.classList.remove(clase), 600);

    if (id === esperado) {
      aciertosRef.current++;
      if (!fallidoRef.current.has(id)) aPrimeraRef.current++;
      setFeedback('ok');
      setTimeout(() => {
        setFeedback(null);
        setRetoIdx(i => i + 1);   // al pasar del último, juegoTerminado
      }, 600);
    } else {
      fallidoRef.current.add(id);
      setFeedback('mal');
      const info = partesRef.current.get(id);
      if (info) {
        setGlobo({ texto: info.nombre, x: Math.min(punteroRef.current.x + 14, innerWidth - 140), y: punteroRef.current.y + 14 });
        setTimeout(() => setGlobo(null), 1000);
      }
      setTimeout(() => setFeedback(null), 600);
    }
  }, [jugando, feedback, retoLista, retoIdx]);

  // Manejador de clic en parte (selección y juego)
  useEffect(() => {
    const div = svgRef.current;
    if (!div) return;

    const onClick = (e: MouseEvent) => {
      punteroRef.current = { x: e.clientX, y: e.clientY };
      const target = e.target as HTMLElement;
      const parteEl = target.closest('[data-parte]');
      if (parteEl) {
        const id = parteEl.getAttribute('data-parte');
        if (!id) return;
        if (jugando) {
          manejarTocParteJuego(id);
        } else {
          seleccionar(id);
        }
      } else if (!jugando && sel) {
        setSel(null);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const target = e.target as HTMLElement;
        const parteEl = target.closest('[data-parte]');
        if (parteEl) {
          e.preventDefault();
          const id = parteEl.getAttribute('data-parte');
          if (!id) return;
          if (jugando) {
            manejarTocParteJuego(id);
          } else {
            seleccionar(id);
          }
        }
      }
      if (e.key === 'Escape') {
        if (jugando) { salirJuego(); }
        else if (sel) { setSel(null); }
      }
    };

    div.addEventListener('click', onClick);
    div.addEventListener('keydown', onKeyDown);
    manejadoresRef.current.push(() => div.removeEventListener('click', onClick));
    manejadoresRef.current.push(() => div.removeEventListener('keydown', onKeyDown));
    return () => {
      div.removeEventListener('click', onClick);
      div.removeEventListener('keydown', onKeyDown);
    };
  }, [sel, jugando, seleccionar, manejarTocParteJuego]);

  useEffect(() => {
    svgRef.current?.querySelectorAll('[data-parte]').forEach(g => {
      if (g.getAttribute('data-parte') === sel) g.setAttribute('data-sel', ''); else g.removeAttribute('data-sel');
    });
  }, [sel, svg]);

  const retoActual = jugando ? retoLista[retoIdx] : null;
  const juegoTerminado = jugando && retoIdx >= retoLista.length;

  // --- Etiquetas ---
  const etiquetas = nombres && !jugando && viewBoxRef.current
    ? d.partes.map(p => ({
        ...p,
        izq: (p.x / viewBoxRef.current!.w) * 100,
        arr: (p.y / viewBoxRef.current!.h) * 100,
      }))
    : [];

  const claseFig = ['diagrama'];
  if (sel) claseFig.push('con-sel');
  if (jugando) claseFig.push('jugando');

  return (
    <>
      <figure class={claseFig.join(' ')}>
        <div class="dg-cab">
          <p class="dg-titulo">{d.titulo}</p>
          <label class="dg-sw">
            <input type="checkbox" role="switch" checked={nombres} onChange={e => setNombres((e.target as HTMLInputElement).checked)} />
            Nombres
          </label>
          {juego && <button class="dg-btn" type="button" onClick={jugando ? salirJuego : iniciarJuego}>
            {jugando ? 'Salir del juego' : 'Encuentra la parte'}
          </button>}
        </div>

        {jugando && retoActual && (
          <p class="dg-reto" aria-live="polite">
            Toca: <b>{partesRef.current.get(retoActual)?.nombre ?? ''}</b> · {retoIdx + 1} de {d.partes.length}
          </p>
        )}

        <div class="dg-lienzo" ref={lienzoRef}>
          {!svg && <p class="dg-cargando">Cargando dibujo…</p>}
          <div class="dg-svg" ref={svgRef} dangerouslySetInnerHTML={{ __html: svg ?? '' }} />

          {etiquetas.map(p => (
            <span
              key={p.id}
              class="dg-etq"
              style={{ left: `${p.izq}%`, top: `${p.arr}%` }}
            >
              <b class="dg-n">{d.partes.indexOf(d.partes.find(x => x.id === p.id)!) + 1}</b><span class="dg-t">{p.nombre}</span>
            </span>
          ))}
        </div>

          <div class="dg-chips" role="group" aria-label="Partes">
            {d.partes.map(p => (
              <button
                key={p.id}
                class="dg-chip"
                aria-pressed={sel === p.id ? 'true' : undefined}
                onClick={() => seleccionar(p.id)}
              >
                {nombres && <b class="dg-n">{d.partes.indexOf(p) + 1}</b>}{p.nombre}
              </button>
            ))}
          </div>

          <div class="dg-info" aria-live="polite">
            {sel && !jugando && (() => {
              const info = partesRef.current.get(sel);
              if (!info) return null;
              return (
                <>
                  <h4>{info.nombre}</h4>
                  {md(info.info)}
                  <button class="dg-quitar" type="button" onClick={() => setSel(null)}>Quitar selección ✕</button>
                </>
              );
            })()}
            {!sel && !jugando && !juegoTerminado && <span>Toca una parte del dibujo o elige un nombre.</span>}
            {juegoTerminado && (
              <>
                <h4>¡Hecho!</h4>
                <p>{aPrimeraRef.current} de {d.partes.length} a la primera.</p>
                <button class="dg-btn" type="button" onClick={iniciarJuego}>Otra vez</button>
                {juego ? <button class="dg-btn" type="button" onClick={juego.alSalir}>Volver a los dibujos</button>
                  : <button class="dg-btn" type="button" onClick={salirJuego}>Salir</button>}
              </>
            )}
          </div>
      </figure>

      {createPortal(<div class="dg-globo" style={globo ? { left: `${globo.x}px`, top: `${globo.y}px` } : { display: 'none' }}>
        {globo?.texto}
      </div>, document.body)}
    </>
  );
}
