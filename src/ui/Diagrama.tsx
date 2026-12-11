import { useEffect, useRef, useState, useCallback } from 'preact/hooks';
import { cargarSvg } from './svgs.ts';
import { colocarChapas } from '../estudio/etiquetas.ts';
import { createPortal } from 'preact/compat';
import { EtiquetasMargen } from './EtiquetasMargen.tsx';
import { EtiquetasBandas } from './EtiquetasBandas.tsx';
import { repartirBandas, repartirMixto } from '../estudio/etiquetas-bandas.ts';
import { azarDe, barajar } from '../estudio/juego.ts';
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
  const [hechas, setHechas] = useState<readonly string[]>([]);
  const [tipo, setTipo] = useState<'' | 'acierto' | 'fallo'>('');
  const [mal, setMal] = useState<string | null>(null);
  const [falloSvg, setFalloSvg] = useState(false);
  const [msg, setMsg] = useState('');
  const [globo, setGlobo] = useState<{ texto: string; x: number; y: number } | null>(null);

  // Contadores del juego en refs para evitar problemas de closure en setTimeout
  const primeraRef = useRef<Set<string>>(new Set());
  const fallidoRef = useRef<Set<string>>(new Set());
  const temporizadorRef = useRef<number | undefined>(undefined);
  const retoRef = useRef<HTMLDivElement>(null);

  const lienzoRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<HTMLDivElement>(null);
  const partesRef = useRef<Map<string, { nombre: string; x: number; y: number; info: string }>>(new Map());
  const viewBoxRef = useRef<{ w: number; h: number } | null>(null);
  const [vbListo, setVbListo] = useState(false);   // fuerza repintar las etiquetas al conocer el viewBox

  // Cargar SVG y resetear estado
  useEffect(() => {
    setSvg(null);
    setFalloSvg(false);
    setSel(null);
    setJugando(false);
    setRetoIdx(0);
    setRetoLista([]);
    reiniciarReto();
    setGlobo(null);
    partesRef.current.clear();
    viewBoxRef.current = null;
    cargarSvg(d.archivo).then(t => { if (t) setSvg(t); else { setSvg(''); setFalloSvg(true); } }).catch(() => { setSvg(''); setFalloSvg(true); });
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
    if (!juego) {
      const partes = div.querySelectorAll('[data-parte]');
      partes.forEach(el => {
        const id = el.getAttribute('data-parte');
        if (!id) return;
        const info = mapa.get(id);
        el.setAttribute('tabindex', '0');
        el.setAttribute('role', 'button');
        el.setAttribute('aria-label', info?.nombre ?? '');
      });
    }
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
      if (juego) return;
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
    return quitar;
  }, [svg]);

  // --- Selección ---
  const seleccionar = useCallback((id: string) => {
    if (jugando) return;
    setSel(prev => prev === id ? null : id);
  }, [jugando]);

  // --- Juego ---
  const reiniciarReto = (): void => {
    primeraRef.current = new Set();
    fallidoRef.current = new Set();
    window.clearTimeout(temporizadorRef.current);
    setHechas([]); setTipo(''); setMal(null); setMsg('');
  };

  const iniciarJuego = () => {
    const ids = barajar(d.partes.map(p => p.id), azarDe(new URLSearchParams(location.search)));
    setRetoLista(ids);
    setRetoIdx(0);
    setJugando(true);
    setSel(null);
    reiniciarReto();
  };

  const salirJuego = () => {
    setJugando(false);
    setRetoIdx(0);
    setRetoLista([]);
    reiniciarReto();
  };

  // Escape sale del juego aunque el foco no esté dentro del dibujo
  useEffect(() => {
    if (!jugando) return;
    const alEscape = (e: KeyboardEvent) => { if (e.key === 'Escape') salirJuego(); };
    window.addEventListener('keydown', alEscape);
    return () => window.removeEventListener('keydown', alEscape);
  }, [jugando]);

  const numeroDe = (id: string): number => retoLista.indexOf(id) + 1;
  const nombreDe = (id: string): string => partesRef.current.get(id)?.nombre ?? '';

  const confirmar = (id: string): void => {
    if (!jugando || tipo === 'acierto') return;
    const o = retoLista[retoIdx];
    if (!o) return;
    if (id === o) {
      const h = hechas.includes(o) ? hechas : [...hechas, o];
      if (!fallidoRef.current.has(o)) primeraRef.current.add(o);
      setHechas(h);
      setTipo('acierto');
      setMal(null);
      setMsg(h.length === retoLista.length
        ? `¡Completado! ${primeraRef.current.size} de ${retoLista.length} a la primera.`
        : `¡Correcto! Es ${nombreDe(o)}.`);
      retoRef.current?.scrollIntoView({ block: 'nearest' });
    } else {
      fallidoRef.current.add(o);
      setTipo('fallo');
      setMal(id);
      setMsg(`No es «${nombreDe(id)}», prueba otra vez`);
      window.clearTimeout(temporizadorRef.current);
      temporizadorRef.current = window.setTimeout(() => setMal(null), 700);
    }
  };

  const ir = (delta: number): void => {
    const i = Math.min(retoLista.length - 1, Math.max(0, retoIdx + delta));
    const o = retoLista[i];
    setRetoIdx(i);
    setMal(null);
    if (o && hechas.includes(o)) { setTipo('acierto'); setMsg(`Ya la encontraste: es ${nombreDe(o)}.`); }
    else { setTipo(''); setMsg(''); }
  };

  // Al desmontar, el temporizador del fallo no debe seguir vivo
  useEffect(() => () => window.clearTimeout(temporizadorRef.current), []);

  // Manejador de clic en parte (selección y juego)
  useEffect(() => {
    const div = svgRef.current;
    if (!div) return;

    const onClick = (e: MouseEvent) => {
      if (jugando) return;
      const target = e.target as HTMLElement;
      const parteEl = target.closest('[data-parte]');
      if (parteEl) {
        const id = parteEl.getAttribute('data-parte');
        if (!id) return;
        seleccionar(id);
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
          if (!jugando) seleccionar(id);
        }
      }
      if (e.key === 'Escape') {
        if (jugando) { salirJuego(); }
        else if (sel) { setSel(null); }
      }
    };

    div.addEventListener('click', onClick);
    div.addEventListener('keydown', onKeyDown);
    return () => {
      div.removeEventListener('click', onClick);
      div.removeEventListener('keydown', onKeyDown);
    };
  }, [sel, jugando, seleccionar]);

  useEffect(() => {
    svgRef.current?.querySelectorAll('[data-parte]').forEach(g => {
      if (g.getAttribute('data-parte') === sel) g.setAttribute('data-sel', ''); else g.removeAttribute('data-sel');
    });
  }, [sel, svg]);

  const retoActual = jugando ? retoLista[retoIdx] : null;
  const juegoTerminado = jugando && retoLista.length > 0 && hechas.length === retoLista.length;

  // Números del juego: capa <g id="nums"> dentro del SVG, con medidas constantes en píxeles
  useEffect(() => {
    const svgEl = svgRef.current?.querySelector('svg');
    if (!svgEl || !jugando) return;
    const NS = 'http://www.w3.org/2000/svg';
    const pintar = (): void => {
      svgEl.querySelector('#nums')?.remove();
      const ancho = svgEl.getBoundingClientRect().width;
      const vbAncho = svgEl.viewBox.baseVal.width;
      if (ancho === 0 || vbAncho === 0) return;
      const k = vbAncho / ancho;
      const vb = svgEl.viewBox.baseVal;
      const alto = svgEl.getBoundingClientRect().height;
      const pantalla = d.partes.map(p => ({ x: (p.x - vb.x) / k, y: (p.y - vb.y) / k }));
      const centros = colocarChapas(pantalla, ancho, alto, 24).map(c => ({ x: c.x * k + vb.x, y: c.y * k + vb.y }));
      const capa = document.createElementNS(NS, 'g');
      capa.setAttribute('id', 'nums');
      d.partes.forEach((p, i) => {
        const hecha = hechas.includes(p.id);
        const esReto = p.id === retoActual;
        if (!hecha && !esReto) return;
        const g = document.createElementNS(NS, 'g');
        g.setAttribute('class', 'num vis' + (esReto && !hecha ? ' res' : '') + (hecha ? ' hecho' : ''));
        g.setAttribute('data-n', String(numeroDe(p.id)));
        g.setAttribute('aria-hidden', 'true');
        const centro = centros[i]!;
        const guia = document.createElementNS(NS, 'line');
        guia.setAttribute('class', 'guia');
        guia.setAttribute('x1', String(p.x));
        guia.setAttribute('y1', String(p.y));
        guia.setAttribute('x2', String(centro.x));
        guia.setAttribute('y2', String(centro.y));
        guia.style.strokeWidth = String(1 * k);
        const punto = document.createElementNS(NS, 'circle');
        punto.setAttribute('class', 'punto');
        punto.setAttribute('cx', String(p.x));
        punto.setAttribute('cy', String(p.y));
        punto.setAttribute('r', String((esReto && !hecha ? 7 : 5) * k));
        punto.style.strokeWidth = String(2 * k);
        const c = document.createElementNS(NS, 'circle');
        c.setAttribute('class', 'circ');
        c.setAttribute('cx', String(centro.x));
        c.setAttribute('cy', String(centro.y));
        c.setAttribute('r', String(11 * k));
        c.style.strokeWidth = String(2 * k);
        const t = document.createElementNS(NS, 'text');
        t.setAttribute('x', String(centro.x));
        t.setAttribute('y', String(centro.y));
        t.style.fontSize = `${13 * k}px`;
        t.textContent = String(numeroDe(p.id));
        g.append(guia, punto, c, t);
        capa.append(g);
      });
      svgEl.append(capa);
    };
    svgEl.querySelectorAll('[data-parte]').forEach(el => {
      el.classList.toggle('res', el.getAttribute('data-parte') === retoActual);
    });
    pintar();
    const ro = new ResizeObserver(pintar);
    ro.observe(svgEl);
    return () => {
      ro.disconnect();
      svgEl.querySelector('#nums')?.remove();
      svgEl.querySelectorAll('[data-parte].res').forEach(el => el.classList.remove('res'));
    };
  }, [svg, jugando, retoActual, hechas]);

  const margen = !jugando && !juego;
  const vbv = viewBoxRef.current;
  const puntos = d.partes.map(p => ({ id: p.id, x: p.x, y: p.y }));
  const mixto = margen && vbv ? repartirMixto(puntos, vbv.w, 3) : null;
  const ladosIds = mixto ? mixto.lados : null;
  const repBandas = margen
    ? repartirBandas(mixto ? puntos.filter(p => mixto.centro.includes(p.id)) : puntos)
    : { arriba: [] as string[], abajo: [] as string[] };

  // --- Etiquetas ---
  const etiquetas = nombres && !margen && !jugando && viewBoxRef.current
    ? d.partes.map(p => ({
        ...p,
        izq: (p.x / viewBoxRef.current!.w) * 100,
        arr: (p.y / viewBoxRef.current!.h) * 100,
      }))
    : [];

  const claseFig = ['diagrama'];
  if (sel) claseFig.push('con-sel');
  if (jugando) claseFig.push('jugando');
  if (jugando && retoActual) claseFig.push('hay-res');
  if (margen) claseFig.push('dg-margen', 'dg-v-i');

  return (
    <>
      <figure class={claseFig.join(' ')}>
        <div class="dg-cab">
          <p class="dg-titulo">{d.titulo}</p>
          {!jugando && !margen && (
            <label class="dg-sw">
              <input type="checkbox" role="switch" checked={nombres} onChange={e => setNombres((e.target as HTMLInputElement).checked)} />
              Nombres
            </label>
          )}
          {juego && <button class="dg-btn" type="button" onClick={jugando ? salirJuego : iniciarJuego}>
            {jugando ? 'Salir del juego' : 'Encuentra la parte'}
          </button>}
        </div>

        {jugando && retoActual && (
          <div class={'dg-reto' + (tipo ? ' ' + tipo : '')} ref={retoRef}>
            <span class="dg-reto-q">¿Qué parte es este número?</span>
            <b class="dg-reto-nombre">Número {numeroDe(retoActual)}</b>
            <span class="dg-reto-n">{retoIdx + 1} de {retoLista.length}</span>
            <span class="dg-reto-msg" aria-live="polite">{msg || 'Toca su nombre en la lista'}</span>
            <span class="dg-reto-bar"><i style={{ '--p': `${(hechas.length / retoLista.length) * 100}%` }} /></span>
            <div class="dg-reto-nav">
              <button type="button" class="dg-ant" disabled={retoIdx === 0} onClick={() => ir(-1)}>← Anterior</button>
              <button type="button" class="dg-sig" disabled={tipo !== 'acierto' || retoIdx >= retoLista.length - 1} onClick={() => ir(1)}>Siguiente →</button>
            </div>
          </div>
        )}

        <div class="dg-lienzo" ref={lienzoRef}>
          {margen && viewBoxRef.current && repBandas.arriba.length > 0 && <EtiquetasBandas partes={d.partes} banda="arriba" ids={repBandas.arriba} vb={viewBoxRef.current} listo={vbListo && svg !== null} svgRef={svgRef} lienzoRef={lienzoRef} sel={sel} onSel={seleccionar} />}
          {!svg && <p class="dg-cargando" role="status">{falloSvg ? 'No se pudo cargar el dibujo.' : 'Cargando dibujo…'}</p>}
          <div class="dg-svg" ref={svgRef} dangerouslySetInnerHTML={{ __html: svg ?? '' }} />
          {margen && viewBoxRef.current && repBandas.abajo.length > 0 && <EtiquetasBandas partes={d.partes} banda="abajo" ids={repBandas.abajo} vb={viewBoxRef.current} listo={vbListo && svg !== null} svgRef={svgRef} lienzoRef={lienzoRef} sel={sel} onSel={seleccionar} />}

          {etiquetas.map(p => (
            <span
              key={p.id}
              class="dg-etq"
              style={{ left: `${p.izq}%`, top: `${p.arr}%` }}
              {...(sel === p.id ? { 'data-sel': '' } : {})}
            >
              <b class="dg-n">{d.partes.indexOf(d.partes.find(x => x.id === p.id)!) + 1}</b><span class="dg-t">{p.nombre}</span>
            </span>
          ))}

          {margen && <EtiquetasMargen ids={ladosIds ?? undefined} partes={d.partes} vb={viewBoxRef.current} listo={vbListo && svg !== null} svgRef={svgRef} lienzoRef={lienzoRef} sel={sel} onSel={seleccionar} />}
        </div>

        {jugando && (
          <>
            <h4 class="dg-lista-t">Partes · {hechas.length} de {retoLista.length} encontradas</h4>
            <ol class="dg-lista">
              {[...d.partes].sort((a, b) => a.nombre.localeCompare(b.nombre, 'ca')).map(p => (
                <li key={p.id}>
                  <button type="button" class={(hechas.includes(p.id) ? 'hecho ' : '') + (mal === p.id ? 'err' : '')} onClick={() => confirmar(p.id)}>
                    <span class="ch" aria-hidden="true">{hechas.includes(p.id) ? numeroDe(p.id) : ''}</span>
                    <span class="nm">{p.nombre}</span>
                    <span class="tick" aria-hidden="true">{hechas.includes(p.id) ? '✓' : ''}</span>
                  </button>
                </li>
              ))}
            </ol>
          </>
        )}

          {!margen && (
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
          )}

          <div class="dg-info" aria-live="polite">
            {sel && !jugando && (() => {
              const info = partesRef.current.get(sel);
              if (!info) return null;
              return (
                <>
                  <div class="dg-tit"><h4>{info.nombre}</h4><button class="dg-x" type="button" aria-label="Quitar selección" onClick={() => setSel(null)}>✕</button></div>
                  {md(info.info)}
                </>
              );
            })()}
            {!sel && !jugando && !juegoTerminado && <span>Toca una parte del dibujo o elige un nombre.</span>}
            {juegoTerminado && (
              <>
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
