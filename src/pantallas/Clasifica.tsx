// Juego «Clasifica» (propuesta 19): cada elemento sale en una tarjeta y se arrastra (o se toca) hasta su grupo.
// Cada grupo tiene su color; al acertar, la tarjeta toma el color del grupo. Estilos: juego.css + clasifica.css.
import './juego.css';
import './clasifica.css';
import { useEffect, useState } from 'preact/hooks';
import type { Actividad } from '../contenido/esquema.ts';
import { conceptosDe } from '../estudio/conceptosDe.ts';
import { Md } from '../ui/Md.tsx';
import type { Datos } from '../datos/useDatos.ts';
import { registrar } from '../datos/db.ts';
import { actividades, azarDe, barajar } from '../estudio/juego.ts';
import { navegar, alPulsarEnlace } from '../router.ts';
import { Estado } from '../ui/Estado.tsx';
import { Cerrar } from '../ui/Cerrar.tsx';
import { Resultado } from '../ui/Resultado.tsx';
import { Icono } from '../ui/Iconos.tsx';
import { destinoPorQue } from '../estudio/porque.ts';
import { definicionDe, leerRegistro } from '../estudio/registro.ts';

type Clasificar = Extract<Actividad, { tipo: 'clasificar' }>;
export const COLORES_GRUPO = ['#5b63c7', '#c2571b', '#2e7d32', '#8e3d8a', '#a87a00', '#0b7a75', '#b03a48', '#3d6fb0'];


export function Clasifica({ datos }: { datos: Datos }): preact.JSX.Element {
  const q = new URLSearchParams(location.search);
  const temas = q.get('temas')?.split(',').filter(Boolean);
  const azar = useState(() => azarDe(new URLSearchParams(location.search)))[0];
  const [act] = useState<Clasificar | undefined>(() => barajar(actividades(datos.paquetes, temas ? { temas } : {}).filter((a): a is Clasificar => a.tipo === 'clasificar'), azar)[0]);
  const [orden] = useState(() => act ? barajar(act.elementos.map((_, k) => k), azar) : []);
  const [i, setI] = useState(0);
  const [elegida, setElegida] = useState<string | null>(null);
  const [aciertos, setAciertos] = useState<boolean[]>([]);
  const volver = '/juegos/clasificar';
  const [defs, setDefs] = useState(false);
  const toggleDefs = () => setDefs(d => !d);

  const acabado = act ? aciertos.length === orden.length && elegida === null : false;
  useEffect(() => {
    if (!act || !acabado) return;
    const n = aciertos.filter(Boolean).length;
    void registrar('respuesta', { actividad: act.id, conceptos: act.conceptos, acierto: n === aciertos.length });
    void registrar('sesion', { juego: 'clasificar', aciertos: n, total: aciertos.length });
  }, [acabado]);

  if (!act) return <Estado tipo="vacio" titulo="No hay nada que clasificar aquí" texto="Prueba con otros temas o con todo el contenido." acciones={[{ texto: 'Volver', href: volver, principal: true }]} />;
  const estilo = { '--c': '#0b7a75', '--cd': '#7fd3cc' } as Record<string, string>;
  if (acabado) return <div class="p-juego" style={estilo}><Resultado aciertos={aciertos.filter(Boolean).length} total={aciertos.length} volver={volver} nombre="Clasifica" /></div>;

  const el = act.elementos[orden[i]!]!;
  const color = (id: string) => COLORES_GRUPO[act.categorias.findIndex(c => c.id === id) % COLORES_GRUPO.length]!;
  const ok = elegida === null ? null : elegida === el.categoria;

  function elegir(id: string) {
    if (elegida !== null) return;
    setElegida(id);
    setAciertos(a => [...a, id === el.categoria]);
  }
  function siguiente() { setDefs(false); setElegida(null); setI(n => Math.min(n + 1, orden.length - 1)); }

  const salir = () => navegar(volver);
  return (
    <div class="p-juego p-clasifica" style={estilo}>
      <div class="ghead">
        <Cerrar onClick={salir} />
        <label class="g-def"><input type="checkbox" role="switch" checked={defs} onChange={toggleDefs} />Definiciones</label>
        <div class="segs" aria-hidden="true">{orden.map((_, k) => <i class={k < aciertos.length ? (aciertos[k] ? 'ok' : 'bad') : k === i ? 'cur' : ''} />)}</div>
        <span class="count" aria-live="polite">{i + 1}/{orden.length}</span>
      </div>
      <p class="cl-enunciado"><Md md={act.enunciado} /></p>
      <div class="cl-zona">
        <div class={`cl-tarjeta${ok === true ? ' bien' : ok === false ? ' mal' : ''}`}
          style={{ ...(ok === true ? { '--g': color(el.categoria) } : {}) }}>
          <Md md={el.texto} />
        </div>
        {elegida === null && <p class="cl-ayuda">Toca el grupo al que pertenece.</p>}
      </div>
      {defs && (
        <div class="g-defs">{conceptosDe(act, datos.paquetes.flatMap(p => p.conceptos)).map(c => { const def = definicionDe(c, leerRegistro()).replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, id: string, t?: string) => t ?? id).replace(/\*\*/g, ''); return <p key={c.id}><b>{c.termino}</b> {def}</p>; })}</div>
      )}
      <div class="cl-grupos" role="group" aria-label="Grupos">
        {act.categorias.map(c => (
          <button data-grupo={c.id} style={{ '--g': color(c.id) }}
            class={`cl-grupo${elegida !== null && c.id === el.categoria ? ' correcto' : ''}${elegida === c.id && !ok ? ' fallo' : ''}`}
            disabled={elegida !== null} onClick={() => elegir(c.id)}>{c.nombre}</button>
        ))}
      </div>
      <div class="hoja" aria-live="polite">
        {elegida !== null && (
          <div class={`corr ${ok ? 'ok' : 'bad'}`} role="region" aria-label="Corrección">
            <h2>{ok ? '¡Correcto!' : `Es de «${act.categorias.find(c => c.id === el.categoria)?.nombre ?? ''}»`}</h2>
            {el.explicacion && <p><Md md={el.explicacion} /></p>}
            <span class="fb-links"><a class="linkish" href={destinoPorQue(act, datos.paquetes.flatMap(p => p.conceptos))} onClick={alPulsarEnlace}><Icono id="i-study" /><span>¿Por qué? Ver en la teoría</span></a></span>
          </div>
        )}
        <nav class="gnav" aria-label="Preguntas">
          <button class="btn primary" disabled={elegida === null} onClick={siguiente}>{i + 1 >= orden.length ? 'Ver resultados' : 'Siguiente →'}</button>
        </nav>
      </div>
    </div>
  );
}
