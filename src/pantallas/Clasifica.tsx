// Juego «Clasifica» (propuesta 19): cada elemento sale en una tarjeta y se arrastra (o se toca) hasta su grupo.
// Cada grupo tiene su color; al acertar, la tarjeta toma el color del grupo. Estilos: juego.css + clasifica.css.
import './juego.css';
import './clasifica.css';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Actividad } from '../contenido/esquema.ts';
import { trocear } from '../contenido/markdown.ts';
import type { Datos } from '../datos/useDatos.ts';
import { recargarDatos } from '../datos/useDatos.ts';
import { registrar } from '../datos/db.ts';
import { actividades, barajar } from '../estudio/juego.ts';
import { navegar } from '../router.ts';
import { Estado } from '../ui/Estado.tsx';
import { Resultado } from '../ui/Resultado.tsx';

type Clasificar = Extract<Actividad, { tipo: 'clasificar' }>;
export const COLORES_GRUPO = ['#5b63c7', '#c2571b', '#2e7d32', '#8e3d8a', '#a87a00', '#0b7a75', '#b03a48', '#3d6fb0'];

function Md({ md }: { md: string }) {
  return <>{trocear(md).map(t => { let el: preact.ComponentChild = t.texto; if (t.cursiva) el = <em>{el}</em>; if (t.negrita) el = <strong>{el}</strong>; return el; })}</>;
}

export function Clasifica({ datos }: { datos: Datos }): preact.JSX.Element {
  const q = new URLSearchParams(location.search);
  const temas = q.get('temas')?.split(',').filter(Boolean);
  const [act] = useState<Clasificar | undefined>(() => barajar(actividades(datos.paquetes, temas ? { temas } : {}).filter((a): a is Clasificar => a.tipo === 'clasificar'))[0]);
  const [orden] = useState(() => act ? barajar(act.elementos.map((_, k) => k)) : []);
  const [i, setI] = useState(0);
  const [elegida, setElegida] = useState<string | null>(null);
  const [aciertos, setAciertos] = useState<boolean[]>([]);
  const [arrastre, setArrastre] = useState<{ dx: number; dy: number; sobre: string | null } | null>(null);
  const inicio = useRef<{ x: number; y: number } | null>(null);
  const volver = '/juegos/clasificar';

  const acabado = act ? aciertos.length === orden.length && elegida === null : false;
  useEffect(() => {
    if (!act || !acabado) return;
    const n = aciertos.filter(Boolean).length;
    void registrar('respuesta', { actividad: act.id, conceptos: act.conceptos, acierto: n === aciertos.length });
    void registrar('sesion', { juego: 'clasificar', aciertos: n, total: aciertos.length }).then(recargarDatos);
  }, [acabado]);

  if (!act) return <Estado tipo="vacio" titulo="No hay nada que clasificar aquí" texto="Prueba con otros temas o con todo el contenido." acciones={[{ texto: 'Volver', href: volver, principal: true }]} />;
  const estilo = { '--c': '#0b7a75', '--cd': '#7fd3cc' } as Record<string, string>;
  if (acabado) return <div class="p-juego" style={estilo}><Resultado aciertos={aciertos.filter(Boolean).length} total={aciertos.length} volver={volver} nombre="Clasifica" /></div>;

  const el = act.elementos[orden[i]!]!;
  const color = (id: string) => COLORES_GRUPO[act.categorias.findIndex(c => c.id === id) % COLORES_GRUPO.length]!;
  const ok = elegida === null ? null : elegida === el.categoria;

  function elegir(id: string) {
    if (elegida !== null) return;
    setElegida(id); setArrastre(null);
    setAciertos(a => [...a, id === el.categoria]);
  }
  function siguiente() { setElegida(null); setI(n => Math.min(n + 1, orden.length - 1)); }

  // Arrastrar la tarjeta: se sigue al dedo y se suelta sobre un grupo
  const grupoBajo = (x: number, y: number) => (document.elementsFromPoint(x, y).find(e => (e as HTMLElement).dataset?.grupo) as HTMLElement | undefined)?.dataset.grupo ?? null;
  const abajo = (e: PointerEvent) => { if (elegida !== null) return; inicio.current = { x: e.clientX, y: e.clientY }; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); };
  const mover = (e: PointerEvent) => { if (!inicio.current) return; setArrastre({ dx: e.clientX - inicio.current.x, dy: e.clientY - inicio.current.y, sobre: grupoBajo(e.clientX, e.clientY) }); };
  const arriba = (e: PointerEvent) => { if (!inicio.current) return; inicio.current = null; const g = grupoBajo(e.clientX, e.clientY); if (g) elegir(g); else setArrastre(null); };

  const salir = () => navegar(volver);
  return (
    <div class="p-juego p-clasifica" style={estilo}>
      <div class="ghead">
        <button class="iconbtn" aria-label="Salir del juego" onClick={salir}>✕</button>
        <div class="segs" aria-hidden="true">{orden.map((_, k) => <i class={k < aciertos.length ? (aciertos[k] ? 'ok' : 'bad') : k === i ? 'cur' : ''} />)}</div>
        <span class="count" aria-live="polite">{i + 1}/{orden.length}</span>
      </div>
      <p class="cl-enunciado"><Md md={act.enunciado} /></p>
      <div class="cl-zona">
        <div class={`card cl-tarjeta${arrastre ? ' moviendo' : ''}${ok === true ? ' bien' : ok === false ? ' mal' : ''}`}
          style={{ ...(arrastre ? { transform: `translate(${arrastre.dx}px, ${arrastre.dy}px) rotate(${arrastre.dx / 30}deg)` } : {}), ...(ok === true ? { '--g': color(el.categoria) } : {}) }}
          onPointerDown={abajo} onPointerMove={mover} onPointerUp={arriba} onPointerCancel={() => { inicio.current = null; setArrastre(null); }}>
          <Md md={el.texto} />
        </div>
        {elegida === null && <p class="cl-ayuda">Arrastra la tarjeta a su grupo o toca el grupo.</p>}
      </div>
      <div class="cl-grupos" role="group" aria-label="Grupos">
        {act.categorias.map(c => (
          <button data-grupo={c.id} style={{ '--g': color(c.id) }}
            class={`cl-grupo${arrastre?.sobre === c.id ? ' sobre' : ''}${elegida !== null && c.id === el.categoria ? ' correcto' : ''}${elegida === c.id && !ok ? ' fallo' : ''}`}
            disabled={elegida !== null} onClick={() => elegir(c.id)}>{c.nombre}</button>
        ))}
      </div>
      <div class={`fb${elegida !== null ? ' show' : ''}${ok === true ? ' ok' : ok === false ? ' bad' : ''}`} role="region" aria-label="Corrección">
        <div class="fb-in">
          <h2>{ok ? '¡Correcto!' : `Es de «${act.categorias.find(c => c.id === el.categoria)?.nombre ?? ''}»`}</h2>
          {el.explicacion && <p><Md md={el.explicacion} /></p>}
          <div class="fb-actions"><span /><button class="btn primary" onClick={siguiente}>{i + 1 >= orden.length ? 'Ver resultados' : 'Siguiente'}</button></div>
        </div>
      </div>
    </div>
  );
}
