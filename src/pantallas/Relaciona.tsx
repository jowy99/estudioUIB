// Juego «Relaciona»: unir cada término con su definición. Cada opción tiene su color; las parejas acertadas, en verde.
import './juego.css';
import './relaciona.css';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Datos } from '../datos/useDatos.ts';
import { registrar } from '../datos/db.ts';
import { azarDe, barajar, conceptos, historial, porHistorial } from '../estudio/juego.ts';
import { definicionDe, leerRegistro } from '../estudio/registro.ts';
import { alPulsarEnlace, navegar, otraVez } from '../router.ts';
import { Estado } from '../ui/Estado.tsx';
import { Cerrar } from '../ui/Cerrar.tsx';

const POR_RONDA = 5;
const sinMarcas = (s: string) => s.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, id: string, t?: string) => t ?? id).replace(/\*+/g, '');

interface Par { id: string; termino: string; definicion: string }

export function Relaciona({ datos }: { datos: Datos }): preact.JSX.Element {
  const q = new URLSearchParams(location.search);
  const [azar] = useState(() => azarDe(q));
  const [rondas] = useState<Par[][]>(() => {
    const temas = q.get('temas')?.split(',').filter(Boolean);
    const n = Number(q.get('n') ?? 10) || 10;
    const elegidos = porHistorial(conceptos(datos.paquetes, temas ? { temas } : {}).filter(c => c.definicion), c => `relaciona:${c.id}`, historial(datos.eventos), azar)
      .slice(0, n).map(c => ({ id: c.id, termino: c.termino, definicion: sinMarcas(definicionDe(c, leerRegistro())) }));
    const r: Par[][] = [];
    for (let k = 0; k < elegidos.length; k += POR_RONDA) r.push(elegidos.slice(k, k + POR_RONDA));
    return r.filter(x => x.length >= 2);
  });
  const [ronda, setRonda] = useState(0);
  const [ordenes, setOrdenes] = useState(() => [{ t: barajar(rondas[0] ?? [], azar), d: barajar(rondas[0] ?? [], azar) }]);
  const [vista, setVista] = useState(0);
  const [sel, setSel] = useState<{ lado: 't' | 'd'; id: string } | null>(null);
  const [hechos, setHechos] = useState<Set<string>>(new Set());
  const [mal, setMal] = useState<string[]>([]);              // «t:id» / «d:id» de las dos opciones tocadas que parpadean en rojo
  const [fallados, setFallados] = useState<Set<string>>(new Set());
  const [aciertos, setAciertos] = useState(0);
  const [acabada, setAcabada] = useState(false);
  const total = rondas.reduce((s, r) => s + r.length, 0);

  useEffect(() => {
    if (!acabada) return;
    void registrar('sesion', { juego: 'relaciona', aciertos, total });
  }, [acabada]);

  if (!rondas.length) return <Estado tipo="vacio" titulo="No hay términos para relacionar" texto="Prueba con otros temas." acciones={[{ texto: 'Volver', href: '/juegos/relaciona', principal: true }]} />;

  const repaso = vista < ronda;
  const pares = rondas[ronda]!;
  const completa = hechos.size === pares.length;
  const verPares = rondas[vista]!;
  const verOrden = ordenes[vista]!;
  const hechosVista = repaso ? new Set(verPares.map(p => p.id)) : hechos;

  const refSig = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (completa && !repaso) refSig.current?.focus();
  }, [completa, repaso]);
  const tocar = (lado: 't' | 'd', id: string) => {
    if (repaso || hechos.has(id) || mal.length) return;
    if (!sel || sel.lado === lado) { setSel({ lado, id }); return; }
    const termino = lado === 't' ? id : sel.id, definicion = lado === 'd' ? id : sel.id;
    const ok = termino === definicion;
    void registrar('respuesta', { actividad: `relaciona:${termino}`, conceptos: [termino], acierto: ok, ...(ok ? {} : { confundido: definicion }) });
    setSel(null);
    if (!ok) {
      setFallados(f => new Set(f).add(termino));
      setMal([`t:${termino}`, `d:${definicion}`]); setTimeout(() => setMal([]), 650);
      return;
    }
    if (!fallados.has(termino)) setAciertos(a => a + 1);
    const nuevos = new Set(hechos).add(termino);
    setHechos(nuevos);
    if (nuevos.size === pares.length) {
      setHechos(nuevos);
    }
  };

  const anterior = () => setVista(v => Math.max(0, v - 1));
  const siguiente = () => {
    if (repaso) { setVista(vista + 1); return; }
    if (!completa) return;
    if (ronda + 1 >= rondas.length) { setAcabada(true); return; }
    const sig = rondas[ronda + 1]!;
    setOrdenes(o => [...o, { t: barajar(sig, azar), d: barajar(sig, azar) }]);
    setRonda(ronda + 1);
    setVista(ronda + 1);
    setHechos(new Set());
  };

  if (acabada) {
    const pct = Math.round(aciertos / total * 100);
    return (
      <div class="p-juego" style={{ '--c': 'light-dark(#29742e, #2e7d32)', '--cd': '#86cc90' }}>
        <section class="screen on"><div class="card res-top">
          <div class="bigring" style={{ '--v': pct }}><b>{pct} %<small>a la primera</small></b></div>
          <h1>{pct >= 80 ? '¡Muy bien!' : pct >= 50 ? 'Vas por buen camino' : 'A repasar un poco'}</h1>
          <p>{aciertos} de {total} parejas a la primera.</p>
        </div>
        <div class="res-actions">
          <button class="btn primary" onClick={otraVez}>Jugar otra vez</button>
          <a class="btn soft" href="/juegos/relaciona" onClick={alPulsarEnlace}>Volver a Relaciona</a>
        </div></section>
      </div>
    );
  }

  const colorDe = (id: string) => `op${(verOrden.t.findIndex(p => p.id === id) % 6) + 1}`;
  const clase = (lado: 't' | 'd', id: string) =>
    `rl-op ${lado === 't' || hechosVista.has(id) ? colorDe(id) : 'neutro'}${hechosVista.has(id) ? ' hecho' : ''}${sel?.lado === lado && sel.id === id ? ' sel' : ''}${mal.includes(`${lado}:${id}`) ? ' mal' : ''}`;
  return (
    <div class="p-juego p-relaciona" style={{ '--c': 'light-dark(#29742e, #2e7d32)', '--cd': '#86cc90' }}>
      <div class="ghead">
        <Cerrar onClick={() => navegar('/juegos/relaciona')} />
        <div class="segs" aria-hidden="true">{rondas.map((_, k) => <i class={k < vista ? 'ok' : k === vista ? 'cur' : ''} />)}</div>
        <span class="count">Ronda {vista + 1}/{rondas.length}</span>
      </div>
      <p class="rl-ayuda">{repaso ? 'Así quedaron las parejas de esta ronda.' : completa ? 'Ronda completa. Lee las definiciones y pulsa «Siguiente» cuando quieras.' : 'Toca un término y después su definición.'}</p>
      <div class="rl-cols">
        <div class="rl-col" role="group" aria-label="Términos">
          {verOrden.t.map((p, k) => <button key={`${vista}-${p.id}`} class={clase('t', p.id)} style={{ '--i': k }} disabled={repaso || hechosVista.has(p.id)} aria-pressed={sel?.lado === 't' && sel.id === p.id} onClick={() => tocar('t', p.id)}>{p.termino}</button>)}
        </div>
        <div class="rl-col" role="group" aria-label="Definiciones">
          {verOrden.d.map((p, k) => <button key={`${vista}-${p.id}`} class={clase('d', p.id)} style={{ '--i': k }} disabled={repaso || hechosVista.has(p.id)} aria-pressed={sel?.lado === 'd' && sel.id === p.id} onClick={() => tocar('d', p.id)}>{p.definicion}</button>)}
        </div>
      </div>
      <p class="rl-cuenta" aria-live="polite">{hechosVista.size} de {verPares.length} parejas</p>
      <div class="rl-nav">
        {vista > 0 && <button class="btn soft" onClick={anterior}>← Anterior</button>}
        <button class="btn primary" ref={refSig} disabled={!repaso && !completa} onClick={siguiente}>{!repaso && ronda + 1 >= rondas.length ? 'Terminar' : 'Siguiente →'}</button>
      </div>
    </div>
  );
}
