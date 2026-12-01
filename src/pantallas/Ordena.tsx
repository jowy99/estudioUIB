// Juego «Ordena»: toca los pasos en el orden correcto; al comprobar, cada paso se marca y se ve el orden bueno.
import './juego.css';
import './clasifica.css';
import { useEffect, useState } from 'preact/hooks';
import type { Actividad } from '../contenido/esquema.ts';
import { trocear } from '../contenido/markdown.ts';
import type { Datos } from '../datos/useDatos.ts';
import { recargarDatos } from '../datos/useDatos.ts';
import { registrar } from '../datos/db.ts';
import { actividades, barajar, corregir } from '../estudio/juego.ts';
import { navegar } from '../router.ts';
import { Estado } from '../ui/Estado.tsx';
import { Resultado } from '../ui/Resultado.tsx';

type Ordenar = Extract<Actividad, { tipo: 'ordenar' }>;
function Md({ md }: { md: string }) {
  return <>{trocear(md).map(t => { let el: preact.ComponentChild = t.texto; if (t.cursiva) el = <em>{el}</em>; if (t.negrita) el = <strong>{el}</strong>; return el; })}</>;
}

export function Ordena({ datos }: { datos: Datos }): preact.JSX.Element {
  const q = new URLSearchParams(location.search);
  const temas = q.get('temas')?.split(',').filter(Boolean);
  const [lista] = useState<Ordenar[]>(() => barajar(actividades(datos.paquetes, temas ? { temas } : {}).filter((a): a is Ordenar => a.tipo === 'ordenar')).slice(0, Number(q.get('n')) || 5));
  const [i, setI] = useState(0);
  const [mezcla, setMezcla] = useState<string[]>(() => lista[0] ? barajar(lista[0].pasos) : []);
  const [puestos, setPuestos] = useState<string[]>([]);
  const [comprobado, setComprobado] = useState(false);
  const [resultados, setResultados] = useState<boolean[]>([]);
  const volver = '/juegos/ordenar';
  const acabado = lista.length > 0 && resultados.length === lista.length && !comprobado;

  useEffect(() => {
    if (acabado) void registrar('sesion', { juego: 'ordenar', aciertos: resultados.filter(Boolean).length, total: resultados.length }).then(recargarDatos);
  }, [acabado]);

  if (!lista.length) return <Estado tipo="vacio" titulo="No hay procesos que ordenar aquí" texto="Este juego aparece en los temas con procesos o secuencias." acciones={[{ texto: 'Volver', href: volver, principal: true }]} />;
  const estilo = { '--c': '#3d6fb0', '--cd': '#9cc0f0' } as Record<string, string>;
  if (acabado) return <div class="p-juego" style={estilo}><Resultado aciertos={resultados.filter(Boolean).length} total={resultados.length} volver={volver} nombre="Ordena" /></div>;

  const a = lista[i]!;
  const ok = comprobado ? corregir(a, puestos) : null;
  const poner = (p: string) => { if (!comprobado) setPuestos(xs => xs.includes(p) ? xs : [...xs, p]); };
  const quitar = (p: string) => { if (!comprobado) setPuestos(xs => xs.filter(x => x !== p)); };
  function comprobar() {
    const bien = corregir(a, puestos);
    setComprobado(true); setResultados(r => [...r, bien]);
    void registrar('respuesta', { actividad: a.id, conceptos: a.conceptos, acierto: bien });
  }
  function siguiente() {
    setComprobado(false); setPuestos([]);
    const s = lista[i + 1];
    if (s) { setI(i + 1); setMezcla(barajar(s.pasos)); }
  }

  return (
    <div class="p-juego p-clasifica" style={estilo}>
      <div class="ghead">
        <button class="iconbtn" aria-label="Salir del juego" onClick={() => navegar(volver)}>✕</button>
        <div class="segs" aria-hidden="true">{lista.map((_, k) => <i class={k < resultados.length ? (resultados[k] ? 'ok' : 'bad') : k === i ? 'cur' : ''} />)}</div>
        <span class="count" aria-live="polite">{i + 1}/{lista.length}</span>
      </div>
      <div class="card qcard">
        <div class="qmeta"><span>Ordena los pasos</span><span>Toca en orden</span></div>
        <h1 class="qtext"><Md md={a.enunciado} /></h1>
        <ol class="or-puestos" aria-label="Tu orden">
          {a.pasos.map((correcto, k) => {
            const p = puestos[k];
            const clase = !comprobado || p === undefined ? '' : p === correcto ? ' bien' : ' mal';
            return <li class={`or-hueco${p ? ' lleno' : ''}${clase}`}>
              <span class="or-n">{k + 1}</span>
              {p ? <button class="or-paso" disabled={comprobado} aria-label={`Quitar: ${p}`} onClick={() => quitar(p)}><Md md={p} /></button> : <span class="or-vacio">Toca un paso</span>}
            </li>;
          })}
        </ol>
        {!comprobado && <div class="or-mezcla" role="group" aria-label="Pasos sin colocar">
          {mezcla.filter(p => !puestos.includes(p)).map(p => <button class="or-paso" onClick={() => poner(p)}><Md md={p} /></button>)}
        </div>}
        {!comprobado && <button class="btn primary or-comprobar" disabled={puestos.length < a.pasos.length} onClick={comprobar}>Comprobar</button>}
      </div>
      <div class={`fb${comprobado ? ' show' : ''}${ok === true ? ' ok' : ok === false ? ' bad' : ''}`} role="region" aria-label="Corrección">
        <div class="fb-in">
          <h2>{ok ? '¡Orden correcto!' : 'El orden bueno es este'}</h2>
          {!ok && <ol class="or-bueno">{a.pasos.map(p => <li><Md md={p} /></li>)}</ol>}
          <p><Md md={a.explicacion} /></p>
          <div class="fb-actions"><span /><button class="btn primary" onClick={siguiente}>{i + 1 >= lista.length ? 'Ver resultados' : 'Siguiente'}</button></div>
        </div>
      </div>
    </div>
  );
}
