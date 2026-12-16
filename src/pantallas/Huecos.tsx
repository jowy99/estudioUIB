// Juego «Completa los huecos»: arrastra (o toca) la palabra que falta en una frase de tus apuntes.
import './juego.css';
import './huecos.css';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Datos } from '../datos/useDatos.ts';
import { registrar } from '../datos/db.ts';
import { huecos, type Hueco } from '../estudio/huecos.ts';
import { azarDe, barajar } from '../estudio/juego.ts';
import { alPulsarEnlace, navegar, otraVez } from '../router.ts';
import { Estado } from '../ui/Estado.tsx';
import { Cerrar } from '../ui/Cerrar.tsx';
import { Icono } from '../ui/Iconos.tsx';
import { destinoPorQue } from '../estudio/porque.ts';

interface Pregunta extends Hueco { chips: string[] }

export function Huecos({ datos }: { datos: Datos }): preact.JSX.Element {
  const q = new URLSearchParams(location.search);
  const [preguntas] = useState<Pregunta[]>(() => {
    const temas = q.get('temas')?.split(',').filter(Boolean);
    const n = Number(q.get('n') ?? 10) || 10;
    const azar = azarDe(q);
    return barajar(huecos(datos.paquetes, temas), azar).slice(0, n)
      .map(h => ({ ...h, chips: barajar([h.correcta, ...barajar(h.opciones.slice(1), azar).slice(0, 3)], azar) }));
  });
  const [i, setI] = useState(0);
  const [puesta, setPuesta] = useState<string | null>(null);     // palabra colocada en el hueco
  const [resultados, setResultados] = useState<boolean[]>([]);
  const [acabada, setAcabada] = useState(false);
  const [arrastre, setArrastre] = useState<{ texto: string; x: number; y: number } | null>(null);
  const [encima, setEncima] = useState(false);
  const hueco = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!acabada) return;
    void registrar('sesion', { juego: 'huecos', aciertos: resultados.filter(Boolean).length, total: resultados.length });
  }, [acabada]);

  if (!preguntas.length) return <Estado tipo="vacio" titulo="No hay frases para completar" texto="Prueba con otros temas." acciones={[{ texto: 'Volver', href: '/juegos/huecos', principal: true }]} />;

  const p = preguntas[i]!;
  const respondida = puesta !== null;
  const ok = respondida && puesta === p.correcta;

  const colocar = (texto: string) => {
    if (respondida) return;
    const bien = texto === p.correcta;
    setPuesta(texto);
    setResultados(r => [...r, bien]);
    void registrar('respuesta', { actividad: p.id, conceptos: [p.concepto], acierto: bien });
  };
  const siguiente = () => { setPuesta(null); if (i + 1 >= preguntas.length) setAcabada(true); else setI(i + 1); };

  // Arrastrar con el dedo o el ratón (si se suelta encima del hueco, se coloca; si no, vuelve)
  const sobreHueco = (x: number, y: number) => { const r = hueco.current?.getBoundingClientRect(); return !!r && x >= r.left - 12 && x <= r.right + 12 && y >= r.top - 16 && y <= r.bottom + 16; };
  const empezar = (texto: string, e: PointerEvent) => { if (respondida) return; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); setArrastre({ texto, x: e.clientX, y: e.clientY }); };
  const mover = (e: PointerEvent) => { if (!arrastre) return; setArrastre({ ...arrastre, x: e.clientX, y: e.clientY }); setEncima(sobreHueco(e.clientX, e.clientY)); };
  const soltar = (e: PointerEvent) => {
    if (!arrastre) return;
    const movido = Math.hypot(e.clientX - arrastre.x, e.clientY - arrastre.y) > 0;
    if (sobreHueco(e.clientX, e.clientY) || !movido) colocar(arrastre.texto);   // soltar en el hueco o un simple toque
    setArrastre(null); setEncima(false);
  };

  if (acabada) {
    const aciertos = resultados.filter(Boolean).length, pct = Math.round(aciertos / resultados.length * 100);
    return (
      <div class="p-juego" style={{ '--c': '#8e3d8a', '--cd': '#e3a6df' }}>
        <section class="screen on"><div class="card res-top">
          <div class="bigring" style={{ '--v': pct }}><b>{pct} %<small>aciertos</small></b></div>
          <h1>{pct >= 80 ? '¡Muy bien!' : pct >= 50 ? 'Vas por buen camino' : 'A repasar un poco'}</h1>
          <p>{aciertos} de {resultados.length} frases completadas bien.</p>
        </div>
        <div class="res-actions">
          <button class="btn primary" onClick={otraVez}>Jugar otra vez</button>
          <a class="btn soft" href="/juegos/huecos" onClick={alPulsarEnlace}>Volver a Completa los huecos</a>
        </div></section>
      </div>
    );
  }

  return (
    <div class="p-juego p-huecos" style={{ '--c': '#8e3d8a', '--cd': '#e3a6df' }} onPointerMove={mover} onPointerUp={soltar}>
      <div class="ghead">
        <Cerrar onClick={() => navegar('/juegos/huecos')} />
        <div class="segs" aria-hidden="true">{preguntas.map((_, k) => <i class={k < resultados.length ? (resultados[k] ? 'ok' : 'bad') : k === i ? 'cur' : ''} />)}</div>
        <span class="count">{i + 1}/{preguntas.length}</span>
      </div>
      <section class="screen on">
        <div class="card qcard">
          <div class="qmeta"><span>Completa la frase</span><span>Arrastra o toca la palabra</span></div>
          <p class="hc-frase">
            {p.antes}
            <span ref={hueco} class={`hc-hueco${encima ? ' encima' : ''}${respondida ? (ok ? ' bien' : ' mal') : ''}`} role="img" aria-label={respondida ? puesta! : 'hueco'}>{puesta ?? ' '}</span>
            {p.despues}
          </p>
          <div class="hc-chips" role="group" aria-label="Palabras">
            {p.chips.map(c => (
              <button class={`hc-chip${puesta === c ? ' usada' : ''}${respondida && c === p.correcta ? ' correcta' : ''}`} disabled={respondida}
                onPointerDown={e => empezar(c, e)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); colocar(c); } }}>{c}</button>
            ))}
          </div>
        </div>
      </section>
      {arrastre && <span class="hc-fantasma" style={{ left: `${arrastre.x}px`, top: `${arrastre.y}px` }} aria-hidden="true">{arrastre.texto}</span>}
      <div class="hoja" aria-live="polite">
        {respondida && (
          <div class={`corr ${ok ? 'ok' : 'bad'}`} role="region" aria-label="Corrección">
            <h2>{ok ? '¡Correcto!' : 'No es esta'}</h2>
            <p>{p.antes}<b>{p.correcta}</b>{p.despues}</p>
            <span class="fb-links"><a class="linkish" href={destinoPorQue({ id: p.id, apartado: p.apartado, conceptos: [p.concepto] }, datos.paquetes.flatMap(k => k.conceptos))} onClick={alPulsarEnlace}><Icono id="i-study" /><span>Ver la teoría</span></a></span>
          </div>
        )}
        <nav class="gnav" aria-label="Preguntas">
          <button class="btn primary" disabled={!respondida} onClick={siguiente}>{i + 1 >= preguntas.length ? 'Ver resultados' : 'Siguiente →'}</button>
        </nav>
      </div>
    </div>
  );
}
