// Partida de un juego de preguntas (test, verdadero o falso, contrarreloj). Estilos: juego.css (prototipo aprobado).
import './juego.css';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Actividad } from '../contenido/esquema.ts';
import { conceptosDe } from '../estudio/conceptosDe.ts';
import { borrarPartida, clavePartida, guardarPartida, leerPartida, marcarReanudable, quiereReanudar, urlDeVuelta } from '../estudio/reanudar.ts';
import { destinoPorQue } from '../estudio/porque.ts';
import { Md } from '../ui/Md.tsx';
import type { Datos } from '../datos/useDatos.ts';
import { registrar } from '../datos/db.ts';
import { actividades, azarDe, corregir, enunciado, historial, opcionesTest, partida, sesionFallos, type Pregunta } from '../estudio/juego.ts';
import { sesionRepaso } from '../estudio/repaso.ts';
import { copiar, preguntaActividad } from '../estudio/claude.ts';
import { localizar } from '../contenido/util.ts';
import { erroresPendientes } from '../estudio/resumen.ts';
import { dudosas, malas } from '../datos/eventos.ts';
import { PreguntaMala } from '../ui/PreguntaMala.tsx';

import { alPulsarEnlace, navegar, otraVez } from '../router.ts';
import { avisar } from '../ui/Toast.tsx';
import { Icono } from '../ui/Iconos.tsx';
import { Cerrar } from '../ui/Cerrar.tsx';
import { Estado } from '../ui/Estado.tsx';
import { teclaAjena } from '../ui/teclado.ts';

const SEGUNDOS = 60;
const COLOR: Record<string, [string, string]> = { repaso: ['#6d5dd3', '#c4bbff'], test: ['#5b63c7', '#a9b3ff'], vf: ['#c2571b', '#ffb48f'], contrarreloj: ['#8e3d8a', '#e3a6df'] };

/** Texto con el Markdown permitido, sin enlaces de glosario (en juego no se abre la definición). */
const explicacion = (a: Actividad) => a.tipo === 'vf' || a.tipo === 'test' ? a.explicacion : '';

type Guardada = { preguntas: Pregunta[]; i: number; elegidas?: unknown[]; elegida?: unknown; resultados: boolean[]; quedan: number };

/** `minutos`: repaso espaciado (mezcla test y V/F: primero lo que toca hoy y luego preguntas nuevas). */
export function Partida({ datos, minutos }: { datos: Datos; minutos?: number }): preact.JSX.Element {
  /** «¿Por qué?»: al apartado donde se explica el concepto, con su término resaltado. */
  const porQue = (a: { id: string; apartado: string; conceptos: string[] }) => destinoPorQue(a, datos.paquetes.flatMap(p => p.conceptos), urlDeVuelta());
  const q = new URLSearchParams(location.search);
  const tipo = minutos ? 'repaso' : q.get('tipo') ?? 'test';
  const reloj = tipo === 'contrarreloj';
  const [c, cd] = COLOR[tipo] ?? COLOR.test!;

  const clave = clavePartida();
  const guardada = quiereReanudar() ? leerPartida<Guardada>(clave) : null;

  // La partida se prepara una sola vez (aunque los datos se recarguen al registrar respuestas)
  const [preguntas] = useState<Pregunta[]>(() => {
    if (guardada) return guardada.preguntas;
    const azar = azarDe(q);
    const h = historial(datos.eventos);
    if (minutos) return sesionRepaso(actividades(datos.paquetes), datos.eventos, minutos, new Date(), azar)
      .map(a => a.tipo === 'test' ? { actividad: a, ...opcionesTest(a, h.get(a.id)?.orden, azar) } : { actividad: a });
    const temas = q.get('temas')?.split(',').filter(Boolean);
    const errores = erroresPendientes(datos.eventos);
    let acts = actividades(datos.paquetes, temas ? { temas } : {});
    if (q.get('solo') === 'errores') return sesionFallos(acts, errores, Number(q.get('n') ?? 10) || 10, azar, h);
    if (q.get('solo') === 'dudosas') return sesionFallos(acts, dudosas(datos.eventos), Number(q.get('n') ?? 10) || 10, azar, h);
    const concepto = q.get('concepto');
    if (concepto) acts = acts.filter(a => a.conceptos.includes(concepto));
    const lista = q.get('conceptos')?.split(',');
    if (lista) acts = acts.filter(a => a.conceptos.some(c => lista.includes(c)));
    const ids = q.get('ids')?.split(',').filter(Boolean);
    if (ids) acts = acts.filter(a => ids.includes(a.id));
    const apartado = q.get('apartado');
    if (apartado) acts = acts.filter(a => a.apartado === apartado);
    const n = reloj ? 200 : Number(q.get('n') ?? 10) || 10;
    return partida(acts, reloj ? 'vf' : tipo === 'vf' ? 'vf' : 'test', n, q.get('errores') ? errores : [], azar, h);
  });

  const [i, setI] = useState(guardada?.i ?? 0);
  // Respuestas dadas, por número de pregunta (para poder volver a verlas)
  const [elegidas, setElegidas] = useState<unknown[]>(() => guardada?.elegidas ?? (guardada && guardada.elegida != null ? Object.assign([] as unknown[], { [guardada.i]: guardada.elegida }) : []));
  const elegida: unknown = elegidas[i] ?? null;                                    // respuesta de la pregunta que se ve
  const [resultados, setResultados] = useState<boolean[]>(guardada?.resultados ?? []);
  const [acabada, setAcabada] = useState(false);
  const [quedan, setQuedan] = useState(guardada?.quedan ?? SEGUNDOS);
  useEffect(() => { marcarReanudable(); }, []);
  useEffect(() => {
    if (acabada) borrarPartida(clave);
    else guardarPartida(clave, { preguntas, i, elegidas, resultados, quedan } satisfies Guardada);
  }, [i, elegidas, resultados, quedan, acabada]);
  const [defs, setDefs] = useState(false);
  const toggleDefs = () => setDefs(d => !d);
  const [marcas, setMarcas] = useState<Record<string, boolean>>({});
  const inicio = useRef(Date.now());
  const actual = preguntas[i];

  // Contrarreloj: cuenta atrás; al llegar a 0 se acaba
  useEffect(() => {
    if (!reloj || acabada) return;
    const fin = Date.now() + quedan * 1000; const t = setInterval(() => { const q = Math.max(0, Math.round((fin - Date.now()) / 1000)); setQuedan(q); if (q === 0) { clearInterval(t); setAcabada(true); } }, 1000);
    return () => clearInterval(t);
  }, [reloj, acabada]);
  // Al acabar, se guarda la partida (para récords y «Últimas partidas») y se recargan los datos
  useEffect(() => {
    if (!acabada) return;
    const temas = q.get('temas')?.split(',').filter(Boolean);
    void registrar('sesion', { juego: tipo, aciertos: resultados.filter(Boolean).length, total: resultados.length, ...(temas ? { temas } : {}) });
  }, [acabada]);

  const saltoRef = useRef<number | undefined>(undefined);
  // El salto automático de contrarreloj se cancela al salir o al acabar la partida
  useEffect(() => {
    if (acabada) window.clearTimeout(saltoRef.current);
  }, [acabada]);
  useEffect(() => () => window.clearTimeout(saltoRef.current), []);
  const responder = (r: unknown) => {
    if (!actual || elegida !== null || acabada) return;
    const ok = corregir(actual.actividad, r);
    setElegidas(es => { const n = [...es]; n[i] = r; return n; });
    setResultados(rs => [...rs, ok]);
    const conf = !ok && actual.actividad.tipo === 'test' ? datos.paquetes.flatMap(p => p.conceptos).find(c => c.termino.toLowerCase() === String(r).toLowerCase())?.id : undefined;
    void registrar('respuesta', { actividad: actual.actividad.id, conceptos: actual.actividad.conceptos, acierto: ok, ...(actual.orden ? { orden: actual.orden } : {}), ...(conf ? { confundido: conf } : {}) });
    if (reloj) saltoRef.current = window.setTimeout(siguiente, ok ? 350 : 700);   // en contrarreloj no hay hoja de corrección
  };
  function siguiente() {
    setDefs(false);
    setI(n => { if (n + 1 >= preguntas.length) { setAcabada(true); return n; } return n + 1; });
  }
  function anterior() {
    setDefs(false);
    setI(n => Math.max(0, n - 1));
  }

  // Teclado: 1-4 (o V/F) para responder, Intro para seguir
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (!actual || acabada || teclaAjena(e)) return;
      if (e.key === 'Enter' && elegida !== null && !reloj) {
        if (e.target instanceof Element && e.target.closest('button, a, input, summary, select')) return;
        e.preventDefault(); siguiente(); return;
      }
      if (actual.actividad.tipo === 'vf') { if (/^[v1]$/i.test(e.key)) responder(true); if (/^[f2]$/i.test(e.key)) responder(false); return; }
      const n = Number(e.key); if (n >= 1 && n <= (actual.opciones?.length ?? 0)) responder(actual.opciones![n - 1]);
    };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  });
  // En pantallas estrechas, bajar para ver la respuesta correcta marcada
  useEffect(() => {
    if (elegida !== null && window.innerWidth < 360) {
      const correcta = document.querySelector('.p-juego button.opt.right');
      const hoja = document.querySelector('.p-juego .hoja');
      if (correcta && hoja) {
        const cimas = [...document.querySelectorAll('.p-juego button.opt.right, .p-juego button.opt.wrong')].map(o => o.getBoundingClientRect().top);
        // La más alta de las dos queda bajo la cabecera; si no caben, manda que la correcta quede sobre la hoja.
        window.scrollBy(0, Math.max(Math.min(...cimas) - 70, correcta.getBoundingClientRect().bottom - hoja.getBoundingClientRect().top + 8));
      }
    }
  }, [elegida]);

  const volver = minutos ? '/' : `/juegos/${tipo}`;
  const nombre = minutos ? 'Inicio' : reloj ? 'Contrarreloj' : tipo === 'vf' ? 'Verdadero o falso' : 'Test';
  const salir = () => navegar(volver);
  const aciertos = resultados.filter(Boolean).length;
  const estilo = { '--c': c, '--cd': cd } as Record<string, string>;

  if (!preguntas.length) return (
    <Estado tipo="vacio" titulo="No hay preguntas para esta partida" texto="Prueba con otros temas o juega con todo el contenido." acciones={[{ texto: 'Volver', href: volver, principal: true }]} />
  );

  if (acabada) {
    const total = resultados.length, pct = total ? Math.round(aciertos / total * 100) : 0;
    const segundos = Math.round((Date.now() - inicio.current) / 1000);
    const fuera = malas(datos.eventos);
    const falladas = preguntas.slice(0, total).filter((p, k) => !resultados[k] && !fuera.has(p.actividad.id));
    return (
      <div class="p-juego" style={estilo}>
        <section class="screen on" aria-labelledby="r-h">
          <div class="card res-top">
            <div class="bigring" style={{ '--v': pct }}><b>{pct} %<small>aciertos</small></b></div>
            <h1 id="r-h">{pct >= 80 ? '¡Muy bien!' : pct >= 50 ? 'Vas por buen camino' : 'A repasar un poco'}</h1>
            <p>{reloj ? `${aciertos} aciertos en ${SEGUNDOS} segundos.` : `${aciertos} de ${total} correctas.`}</p>
            <div class="stats"><div><b>{aciertos}</b><span>Aciertos</span></div><div><b>{total - aciertos}</b><span>Falladas</span></div><div><b>{Math.floor(segundos / 60)}:{String(segundos % 60).padStart(2, '0')}</b><span>Tiempo</span></div></div>
          </div>
          {falladas.length > 0 && <div class="res-sec"><h2>Preguntas falladas</h2><div class="missed">
            {falladas.map(f => <details class="card"><summary><Md md={enunciado(f.actividad)} /></summary><p><Md md={explicacion(f.actividad)} /></p>
              <a class="linkish" href={porQue(f.actividad)} onClick={alPulsarEnlace}><Icono id="i-study" />¿Por qué? Ver en la teoría</a></details>)}
          </div></div>}
          <div class="res-actions">
            {falladas.length > 0 && <a class="btn primary" href={`/jugar?tipo=${reloj || tipo === 'vf' ? 'vf' : 'test'}&ids=${falladas.map(f => f.actividad.id).join(',')}`} onClick={alPulsarEnlace}>Repasar {falladas.length === 1 ? 'el fallo' : `los ${falladas.length} fallos`}</a>}
            <button class={falladas.length ? 'btn soft' : 'btn primary'} onClick={otraVez}>Jugar otra vez</button>
            <a class="btn soft" href={volver} onClick={alPulsarEnlace}>Volver a {nombre}</a>
          </div>
        </section>
      </div>
    );
  }

  const a = actual!.actividad;
  const ok = elegida !== null ? corregir(a, elegida) : null;
  const claseOpcion = (valor: unknown) => elegida === null ? 'opt' : corregir(a, valor) ? 'opt right' : valor === elegida ? 'opt wrong' : 'opt dim';
  const marcada = marcas[a.id] ?? dudosas(datos.eventos).includes(a.id);
  const ultima = i + 1 >= preguntas.length;
  return (
    <div class="p-juego" style={estilo}>
      <div class="ghead">
        <Cerrar onClick={salir} />
        <label class="g-def"><input type="checkbox" role="switch" checked={defs} onChange={toggleDefs} />Definiciones</label>
        {reloj ? <span class="count" aria-live="polite"><b>{quedan}s</b> · {aciertos} aciertos</span>
          : <div class="segs" aria-hidden="true">{preguntas.map((_, k) => <i class={k < resultados.length ? (resultados[k] ? 'ok' : 'bad') : k === i ? 'cur' : ''} />)}</div>}
        {!reloj && <span class="count" aria-live="polite">{i + 1}/{preguntas.length}</span>}
      </div>
      <section class="screen on" aria-live="polite">
        <div class="card qcard">
          <div class="qmeta"><span>{a.tipo === 'vf' ? '¿Verdadero o falso?' : 'Elige la respuesta correcta'}</span><span>{reloj ? 'Contrarreloj' : minutos ? `Repaso de ${minutos} min` : 'Sin límite de tiempo'}</span><button type="button" class={`btn ${marcada ? 'primary' : 'soft'} qdudosa`} aria-pressed={marcada} onClick={() => { setMarcas(m => ({ ...m, [a.id]: !marcada })); void registrar('marca', { actividad: a.id, dudosa: !marcada }); }}><Icono id="i-flag" />Dudosa</button></div>
          <h1 class="qtext"><Md md={enunciado(a)} /></h1>
          <div class="opts">
            {a.tipo === 'vf'
              ? [true, false].map((v, k) => <button class={claseOpcion(v)} disabled={elegida !== null} onClick={() => responder(v)}><span class="k">{k ? 'F' : 'V'}</span>{v ? 'Verdadero' : 'Falso'}</button>)
              : actual!.opciones!.map((o, k) => <button class={claseOpcion(o)} disabled={elegida !== null} onClick={() => responder(o)}><span class="k">{k + 1}</span><Md md={o} /></button>)}
          </div>
          {!reloj && <p class="kbd">Atajos: <kbd>1</kbd>–<kbd>{a.tipo === 'vf' ? 2 : actual!.opciones!.length}</kbd> responder · <kbd>Intro</kbd> siguiente</p>}
        </div>
        {defs && (
          <div class="g-defs">{conceptosDe(a, datos.paquetes.flatMap(p => p.conceptos)).map(c => { const def = c.definicion.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, id: string, t?: string) => t ?? id).replace(/\*\*/g, ''); return <p key={c.id}><b>{c.termino}</b> {def}</p>; })}</div>
        )}
      </section>
      <div class="hoja" aria-live="polite">
        {!reloj && elegida !== null && (
          <div class={`corr ${ok ? 'ok' : 'bad'}`} role="region" aria-label="Corrección">
            <h2>{ok ? '¡Correcto!' : 'No es esta'}</h2>
            <p><Md md={explicacion(a)} /></p>
            <span class="fb-links">
              <a class="linkish" href={porQue(a)} onClick={alPulsarEnlace}><Icono id="i-study" /><span>¿Por qué? Ver en la teoría</span></a>
              <button class="linkish" onClick={() => {
                const l = localizar(datos.paquetes, a.apartado);
                void copiar(preguntaActividad(a, l?.p.asignatura.nombre ?? '', l ? `${l.a.numero} ${l.a.titulo}` : '', l?.p.asignatura.idioma ?? 'es', elegida === null ? undefined : typeof elegida === 'boolean' ? (elegida ? 'Verdadero' : 'Falso') : String(elegida))).then(ok => avisar(ok ? 'Pregunta copiada: pégala en claude.ai' : 'No se pudo copiar', ok ? 'ok' : 'error'));
              }}><Icono id="i-notes" /><span>Copiar pregunta para Claude</span></button>
              <PreguntaMala key={a.id} id={a.id} alQuitar={siguiente} />
            </span>
          </div>
        )}
        {!reloj && (
          <nav class="gnav" aria-label="Preguntas">
            <button class="btn soft" disabled={i === 0} onClick={anterior}>← Anterior</button>
            <button class="btn primary" disabled={elegida === null} onClick={siguiente}>{ultima ? 'Ver resultados' : 'Siguiente →'}</button>
          </nav>
        )}
      </div>
    </div>
  );
}
