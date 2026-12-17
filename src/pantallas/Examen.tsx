// Examen de práctica (por temas) y simulacro con tiempo. Reutiliza los estilos de juego.css; lo propio, en examen.css.
// Se responde sin corrección, se puede ir adelante y atrás, y al entregar se ve la nota y la revisión.
import './juego.css';
import './examen.css';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Actividad } from '../contenido/esquema.ts';
import { Md } from '../ui/Md.tsx';
import type { Datos } from '../datos/useDatos.ts';
import { registrar } from '../datos/db.ts';
import { destinoPorQue } from '../estudio/porque.ts';
import { actividades, azarDe, enunciado, historial } from '../estudio/juego.ts';
import { calificar, duracion, prepararExamen, REGLAS, type PreguntaExamen, type Reglas, type RespuestaExamen } from '../estudio/simulacro.ts';
import { alPulsarEnlace, navegar, otraVez } from '../router.ts';
import { Icono } from '../ui/Iconos.tsx';
import { Estado } from '../ui/Estado.tsx';
import { teclaAjena } from '../ui/teclado.ts';
import { informe } from '../estudio/informe.ts';

const textoRespuesta = (a: Actividad, r: RespuestaExamen) => r === undefined ? 'En blanco' : a.tipo === 'vf' ? (r ? 'Verdadero' : 'Falso') : String(r);
const correcta = (a: Actividad) => a.tipo === 'vf' ? (a.verdadera ? 'Verdadero' : 'Falso') : a.tipo === 'test' ? a.correcta : '';
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export function Examen({ datos }: { datos: Datos }): preact.JSX.Element {
  const q = new URLSearchParams(location.search);
  const simulacro = q.get('modo') === 'simulacro';
  const temas = q.get('temas')?.split(',').filter(Boolean);
  const [preguntas] = useState<PreguntaExamen[]>(() => prepararExamen(actividades(datos.paquetes, temas ? { temas } : {}), Number(q.get('n')) || 20, simulacro, azarDe(q), historial(datos.eventos)));
  // Reglas de la asignatura (si el examen mezcla asignaturas con reglas distintas, se usan las generales)
  const reglas: Reglas = (() => {
    const de = new Set(datos.paquetes.filter(p => preguntas.some(x => p.actividades.includes(x.actividad))).map(p => JSON.stringify({ ...REGLAS, ...p.asignatura.examen })));
    return de.size === 1 ? JSON.parse([...de][0]!) as Reglas : REGLAS;
  })();
  const [i, setI] = useState(0);
  const [rs, setRs] = useState<RespuestaExamen[]>(() => preguntas.map(() => undefined));
  const [confirmar, setConfirmar] = useState(false);
  const [entregado, setEntregado] = useState(false);
  const [quedan, setQuedan] = useState(() => duracion(preguntas) * 60);
  const rsRef = useRef(rs); rsRef.current = rs;

  const total = preguntas.length;
  const blancas = rs.filter((r, k) => r === undefined && (preguntas[k]!.actividad.tipo === 'test' || preguntas[k]!.actividad.tipo === 'vf')).length;

  function entregar() {
    if (entregado) return;
    setConfirmar(false); setEntregado(true); scrollTo(0, 0);
    const c = calificar(preguntas, rsRef.current, reglas);
    // Las cerradas respondidas cuentan para errores y repaso, como en los juegos
    preguntas.forEach((p, k) => { const d = c.detalle[k]; if (d === 'bien' || d === 'mal') void registrar('respuesta', { actividad: p.actividad.id, conceptos: p.actividad.conceptos, acierto: d === 'bien', ...(p.orden ? { orden: p.orden } : {}) }); });
    void registrar('sesion', { juego: simulacro ? 'simulacro' : 'examen', aciertos: c.aciertos, total, nota: c.nota, fallos: preguntas.filter((_, k) => c.detalle[k] === 'mal').map(p => p.actividad.id), ...(temas ? { temas } : {}) });
  }

  const entregarRef = useRef(entregar); entregarRef.current = entregar;
  // Simulacro: cuenta atrás; al llegar a 0 se entrega solo
  useEffect(() => {
    if (!simulacro || entregado) return;
    const fin = Date.now() + quedan * 1000; const t = setInterval(() => { const q = Math.max(0, Math.round((fin - Date.now()) / 1000)); setQuedan(q); if (q === 0) { clearInterval(t); entregarRef.current(); } }, 1000);
    return () => clearInterval(t);
  }, [simulacro, entregado]);

  const responder = (r: RespuestaExamen) => setRs(xs => xs.map((x, k) => k === i ? (x === r ? undefined : r) : x));   // tocar otra vez deja en blanco
  const ir = (k: number) => { setI(Math.max(0, Math.min(total - 1, k))); setConfirmar(false); };

  // Teclado: 1-4 (o V/F) para responder, ← → para moverse
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && confirmar) { setConfirmar(false); return; }
      if (entregado || confirmar || teclaAjena(e)) return;
      const p = preguntas[i]; if (!p) return;
      if (e.key === 'ArrowLeft') { ir(i - 1); return; }
      if (e.key === 'ArrowRight') { ir(i + 1); return; }
      if (p.actividad.tipo === 'vf') { if (/^[v1]$/i.test(e.key)) responder(true); if (/^[f2]$/i.test(e.key)) responder(false); return; }
      const n = Number(e.key); if (p.opciones && n >= 1 && n <= p.opciones.length) responder(p.opciones[n - 1]!);
    };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  });

  const volver = '/examenes';
  const termino = (id: string) => datos.paquetes.flatMap(p => p.conceptos).find(c => c.id === id)?.termino ?? id;
  if (!total) return <Estado tipo="vacio" titulo="No hay preguntas para este examen" texto="Prueba con otros temas o con todo el contenido." acciones={[{ texto: 'Volver', href: volver, principal: true }]} />;

  if (entregado) {
    const c = calificar(preguntas, rs, reglas);
    const inf = informe(preguntas, c.detalle.map(x => x === 'bien'), datos.paquetes);
    const revisar = preguntas.map((p, k) => ({ p, k })).filter(({ k }) => c.detalle[k] === 'mal' || c.detalle[k] === 'blanca');
    const abiertas = preguntas.map((p, k) => ({ p, k })).filter(({ k }) => c.detalle[k] === 'abierta');
    const marcar = (k: number, j: number) => setRs(xs => xs.map((x, n) => { if (n !== k) return x; const s = new Set(Array.isArray(x) ? x : []); if (s.has(j)) s.delete(j); else s.add(j); return [...s]; }));
    return (
      <div class="p-juego p-examen" style={{ '--c': 'light-dark(#6352c9, #6d5dd3)', '--cd': '#c4bbff' }}>
        <section class="screen on" aria-labelledby="r-h">
          <div class="card res-top">
            <div class="bigring" style={{ '--v': Math.round(c.nota * 10) }}><b>{c.nota.toLocaleString('es-ES', { maximumFractionDigits: 2 })}<small>sobre 10</small></b></div>
            <h1 id="r-h">{c.aprobado ? 'Aprobado' : `Aún no llega al ${reglas.aprobado.toLocaleString('es-ES')}`}</h1>
            <p>{c.aprobado ? 'Repasa las que fallaste para afianzarlo.' : 'Mira las que fallaste: ahí está lo que más te conviene repasar.'}</p>
            <div class="stats"><div><b>{c.aciertos}</b><span>Bien</span></div><div><b>{c.fallos}</b><span>Mal</span></div><div><b>{c.blancas}</b><span>En blanco</span></div></div>
            <p class="ex-regla">{reglas.penaliza ? 'Cada fallo resta 1/(opciones − 1): un tercio en test de 4 opciones y uno entero en verdadero o falso. En blanco no resta.' : 'En esta asignatura los fallos no restan.'} Se aprueba con {reglas.aprobado.toLocaleString('es-ES')}.</p>
          </div>
          {abiertas.length > 0 && <div class="res-sec"><h2>Autoevalúa las preguntas abiertas</h2><p class="ex-ayuda">Compara con la respuesta modelo y marca lo que incluiste. La nota se actualiza al marcar.</p>
            {abiertas.map(({ p, k }) => { const a = p.actividad; if (a.tipo !== 'abierta' && a.tipo !== 'caso') return null; const r = rs[k]; return (
              <div class="card ex-abierta"><b><Md md={enunciado(a)} /></b><p class="ex-modelo"><Md md={a.respuestaModelo} /></p>
                <ul class="ex-rub">{a.rubrica.map((item, j) => <li><label><input type="checkbox" checked={Array.isArray(r) && r.includes(j)} onChange={() => marcar(k, j)} />{item}</label></li>)}</ul></div>); })}
          </div>}
          {revisar.length > 0 && <div class="res-sec"><h2>Para revisar</h2><div class="missed">
            {revisar.map(({ p, k }) => <details class="card"><summary><Md md={enunciado(p.actividad)} /></summary><div class="body">
              <p class="yours">Tu respuesta: <Md md={textoRespuesta(p.actividad, rs[k])} /></p>
              <p class="good">Correcta: <Md md={correcta(p.actividad)} /></p>
              {(p.actividad.tipo === 'test' || p.actividad.tipo === 'vf') && <p><Md md={p.actividad.explicacion} /></p>}
              <a class="linkish" href={destinoPorQue(p.actividad, datos.paquetes.flatMap(k => k.conceptos))} onClick={alPulsarEnlace}><Icono id="i-study" />Ver la teoría</a></div></details>)}
          </div></div>}
          <section class="inf" aria-labelledby="inf-t"><h2 id="inf-t">Por temas</h2>
            {inf.temas.map(t => { const pct = Math.round(t.aciertos / t.total * 100); return (
              <div class="inf-tema"><span>{t.titulo}</span><b>{t.aciertos}/{t.total}</b><div class="inf-bar"><i style={{ width: `${pct}%`, background: pct >= 60 ? 'var(--ok)' : 'var(--aviso)' }} /></div></div>); })}
            {inf.flojos.length > 0 && <><h3>Conceptos a reforzar</h3><div class="inf-chips">{inf.flojos.map(id => <span class="inf-chip">{termino(id)}</span>)}</div></>}
          </section>
          <div class="res-actions">
            {inf.falladas.length > 0 && <a class="btn primary" href={`/jugar?tipo=test&ids=${inf.falladas.join(',')}`} onClick={alPulsarEnlace}>Plan de refuerzo: repasar {inf.falladas.length} fallos</a>}
            <button class="btn soft" onClick={otraVez}>Otro examen con preguntas nuevas</button>
            <a class="btn soft" href={volver} onClick={alPulsarEnlace}>Volver a Exámenes</a>
          </div>
        </section>
      </div>
    );
  }

  const p = preguntas[i]!, a = p.actividad, r = rs[i];
  const respondida = (k: number) => rs[k] !== undefined && !(Array.isArray(rs[k]) && !(rs[k] as number[]).length);
  return (
    <div class="p-juego p-examen" style={{ '--c': 'light-dark(#6352c9, #6d5dd3)', '--cd': '#c4bbff' }}>
      <div class="ghead">
        <button class="iconbtn" aria-label="Salir del examen" onClick={() => navegar(volver)}>✕</button>
        <div class="segs" aria-hidden="true">{preguntas.map((_, k) => <i class={k === i ? 'cur' : respondida(k) ? 'resp' : ''} />)}</div>
        <span class="count" aria-live="polite">{simulacro ? <b>{mmss(quedan)}</b> : `${i + 1}/${total}`}</span>
        <button class="btn soft ex-entregar" onClick={() => blancas ? setConfirmar(true) : entregar()}>Entregar</button>
      </div>
      <section class="screen on" key={i}>
        <div class="card qcard">
          <div class="qmeta"><span>Pregunta {i + 1} de {total}</span><span>{simulacro ? 'Simulacro con tiempo' : 'Examen por temas'}</span></div>
          <h1 class="qtext"><Md md={enunciado(a)} /></h1>
          {a.tipo === 'abierta' || a.tipo === 'caso'
            ? <textarea class="ex-texto" rows={6} placeholder="Escribe tu respuesta. Al entregar la compararás con la respuesta modelo." aria-label="Tu respuesta" />
            : <div class="opts">
                {a.tipo === 'vf'
                  ? [true, false].map((v, k) => <button class={r === v ? 'opt sel' : 'opt'} aria-pressed={r === v} onClick={() => responder(v)}><span class="k">{k ? 'F' : 'V'}</span>{v ? 'Verdadero' : 'Falso'}</button>)
                  : p.opciones!.map((o, k) => <button class={r === o ? 'opt sel' : 'opt'} aria-pressed={r === o} onClick={() => responder(o)}><span class="k">{k + 1}</span><Md md={o} /></button>)}
              </div>}
          <p class="kbd">Toca otra vez para dejarla en blanco · <kbd>←</kbd> <kbd>→</kbd> moverse</p>
        </div>
      </section>
      <nav class="ex-nav" aria-label="Preguntas">
        <button class="btn soft" disabled={i === 0} onClick={() => ir(i - 1)}><Icono id="i-arrow" clase="ex-izq" />Anterior</button>
        {i + 1 < total
          ? <button class="btn primary" onClick={() => ir(i + 1)}>Siguiente<Icono id="i-arrow" /></button>
          : <button class="btn primary" onClick={() => blancas ? setConfirmar(true) : entregar()}>Entregar</button>}
      </nav>
      <div class={`fb${confirmar ? ' show' : ''}`} role="dialog" aria-label="Entregar el examen" aria-hidden={!confirmar} onClick={e => { if (e.target === e.currentTarget) setConfirmar(false); }}>
        <div class="fb-in">
          <h2>Te {blancas === 1 ? 'queda 1 pregunta' : `quedan ${blancas} preguntas`} sin responder</h2>
          <p>Las que dejes en blanco no restan.</p>
          <div class="fb-actions">
            <button class="btn soft" onClick={() => { setConfirmar(false); ir(rs.findIndex((x, k) => x === undefined && preguntas[k]!.actividad.tipo !== 'abierta' && preguntas[k]!.actividad.tipo !== 'caso')); }}>Ir a la primera sin responder</button>
            <button class="btn primary" onClick={entregar}>Entregar igualmente</button>
          </div>
        </div>
      </div>
    </div>
  );
}
