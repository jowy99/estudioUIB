// Juego «Relaciona»: unir cada término con su definición. Cada opción tiene su color; las parejas acertadas, en verde.
import './juego.css';
import './relaciona.css';
import { useEffect, useState } from 'preact/hooks';
import type { Datos } from '../datos/useDatos.ts';
import { recargarDatos } from '../datos/useDatos.ts';
import { registrar } from '../datos/db.ts';
import { barajar, conceptos } from '../estudio/juego.ts';
import { alPulsarEnlace, navegar } from '../router.ts';
import { Estado } from '../ui/Estado.tsx';

const POR_RONDA = 5;
const sinMarcas = (s: string) => s.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, id: string, t?: string) => t ?? id).replace(/\*+/g, '');
const recortar = (s: string, n = 90) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);

interface Par { id: string; termino: string; definicion: string }

export function Relaciona({ datos }: { datos: Datos }): preact.JSX.Element {
  const q = new URLSearchParams(location.search);
  const [rondas] = useState<Par[][]>(() => {
    const temas = q.get('temas')?.split(',').filter(Boolean);
    const n = Number(q.get('n') ?? 10) || 10;
    const elegidos = barajar(conceptos(datos.paquetes, temas ? { temas } : {}).filter(c => c.definicion))
      .slice(0, n).map(c => ({ id: c.id, termino: c.termino, definicion: recortar(sinMarcas(c.definicion)) }));
    const r: Par[][] = [];
    for (let k = 0; k < elegidos.length; k += POR_RONDA) r.push(elegidos.slice(k, k + POR_RONDA));
    return r.filter(x => x.length >= 2);
  });
  const [ronda, setRonda] = useState(0);
  const [orden, setOrden] = useState(() => ({ t: barajar(rondas[0] ?? []), d: barajar(rondas[0] ?? []) }));
  const [sel, setSel] = useState<{ lado: 't' | 'd'; id: string } | null>(null);
  const [hechos, setHechos] = useState<Set<string>>(new Set());
  const [mal, setMal] = useState<string[]>([]);              // «t:id» / «d:id» de las dos opciones tocadas que parpadean en rojo
  const [fallados, setFallados] = useState<Set<string>>(new Set());
  const [aciertos, setAciertos] = useState(0);
  const [acabada, setAcabada] = useState(false);
  const total = rondas.reduce((s, r) => s + r.length, 0);

  useEffect(() => {
    if (!acabada) return;
    void registrar('sesion', { juego: 'relaciona', aciertos, total }).then(recargarDatos);
  }, [acabada]);

  if (!rondas.length) return <Estado tipo="vacio" titulo="No hay términos para relacionar" texto="Prueba con otros temas." acciones={[{ texto: 'Volver', href: '/juegos/relaciona', principal: true }]} />;

  const pares = rondas[ronda]!;
  const tocar = (lado: 't' | 'd', id: string) => {
    if (hechos.has(id) || mal.length) return;
    if (!sel || sel.lado === lado) { setSel({ lado, id }); return; }
    const termino = lado === 't' ? id : sel.id, definicion = lado === 'd' ? id : sel.id;
    const ok = termino === definicion;
    void registrar('respuesta', { actividad: `relaciona:${termino}`, conceptos: [termino], acierto: ok });
    setSel(null);
    if (!ok) {
      setFallados(f => new Set(f).add(termino));
      setMal([`t:${termino}`, `d:${definicion}`]); setTimeout(() => setMal([]), 650);
      return;
    }
    if (!fallados.has(termino)) setAciertos(a => a + 1);
    const nuevos = new Set(hechos).add(termino);
    setHechos(nuevos);
    if (nuevos.size === pares.length) setTimeout(() => {
      if (ronda + 1 >= rondas.length) { setAcabada(true); return; }
      setRonda(ronda + 1); setHechos(new Set()); setOrden({ t: barajar(rondas[ronda + 1]!), d: barajar(rondas[ronda + 1]!) });
    }, 700);
  };

  if (acabada) {
    const pct = Math.round(aciertos / total * 100);
    return (
      <div class="p-juego" style={{ '--c': '#2e7d32', '--cd': '#86cc90' }}>
        <section class="screen on"><div class="card res-top">
          <div class="bigring" style={{ '--v': pct }}><b>{pct} %<small>a la primera</small></b></div>
          <h1>{pct >= 80 ? '¡Muy bien!' : pct >= 50 ? 'Vas por buen camino' : 'A repasar un poco'}</h1>
          <p>{aciertos} de {total} parejas a la primera.</p>
        </div>
        <div class="res-actions">
          <button class="btn primary" onClick={() => location.reload()}>Jugar otra vez</button>
          <a class="btn soft" href="/juegos/relaciona" onClick={alPulsarEnlace}>Volver a Relaciona</a>
        </div></section>
      </div>
    );
  }

  const clase = (lado: 't' | 'd', id: string, k: number) =>
    `rl-op ${lado === 't' ? `op${(k % 6) + 1}` : 'neutro'}${hechos.has(id) ? ' hecho' : ''}${sel?.lado === lado && sel.id === id ? ' sel' : ''}${mal.includes(`${lado}:${id}`) ? ' mal' : ''}`;
  return (
    <div class="p-juego p-relaciona" style={{ '--c': '#2e7d32', '--cd': '#86cc90' }}>
      <div class="ghead">
        <button class="iconbtn" aria-label="Salir del juego" onClick={() => navegar('/juegos/relaciona')}>✕</button>
        <div class="segs" aria-hidden="true">{rondas.map((_, k) => <i class={k < ronda ? 'ok' : k === ronda ? 'cur' : ''} />)}</div>
        <span class="count">Ronda {ronda + 1}/{rondas.length}</span>
      </div>
      <p class="rl-ayuda">Toca un término y después su definición.</p>
      <div class="rl-cols">
        <div class="rl-col" role="group" aria-label="Términos">
          {orden.t.map((p, k) => <button class={clase('t', p.id, k)} disabled={hechos.has(p.id)} aria-pressed={sel?.lado === 't' && sel.id === p.id} onClick={() => tocar('t', p.id)}>{p.termino}</button>)}
        </div>
        <div class="rl-col" role="group" aria-label="Definiciones">
          {orden.d.map((p, k) => <button class={clase('d', p.id, k + 3)} disabled={hechos.has(p.id)} aria-pressed={sel?.lado === 'd' && sel.id === p.id} onClick={() => tocar('d', p.id)}>{p.definicion}</button>)}
        </div>
      </div>
      <p class="rl-cuenta" aria-live="polite">{hechos.size} de {pares.length} parejas</p>
    </div>
  );
}
