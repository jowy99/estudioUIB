// Pantalla de fechas de examen.
import './examenes.css';
import '../ui/cuadricula.css';
import { useRef, useState, useEffect } from 'preact/hooks';
import type { Datos } from '../datos/useDatos.ts';
import { recargarDatos } from '../datos/useDatos.ts';
import { guardarAjuste } from '../datos/db.ts';
import { diasHasta, type FechaExamen, enlacePractica, URGENTE } from '../estudio/examenes.ts';
import { PLAN_3 } from '../contenido/plan.ts';
import { disponibles, enlaceFallos } from '../estudio/juego.ts';
import { erroresPendientes } from '../estudio/resumen.ts';
import { apartadosLeidos } from '../datos/eventos.ts';
import type { Evento } from '../datos/eventos.ts';
import { RevisionExamen } from '../ui/RevisionExamen.tsx';
import { alPulsarEnlace, navegar } from '../router.ts';
import { ics } from '../estudio/semana.ts';
import { sugerencias, type TemaLectura } from '../estudio/simulacros.ts';
import { plan } from '../estudio/plan.ts';
import { SelectorAsignatura } from '../ui/SelectorAsignatura.tsx';
import type { SelectorAsig } from '../ui/SelectorAsignatura.tsx';

export function temasLectura(datos: Datos): TemaLectura[] {
  return datos.paquetes.flatMap(p => p.temas.map(t => ({ id: t.id, titulo: `${p.asignatura.nombreCorto} · Tema ${t.numero}`, apartados: t.subtemas.flatMap(s => s.apartados.map(a => a.id)), asignatura: p.asignatura.id })));
}
export function nombreApartado(datos: Datos, id: string): string {
  for (const p of datos.paquetes) for (const t of p.temas) for (const s of t.subtemas) for (const a of s.apartados) if (a.id === id) return `${a.numero} ${a.titulo}`;
  return id;
}
export function Examenes({ datos }: { datos: Datos }): preact.JSX.Element {
  const dialogo = useRef<HTMLDialogElement>(null);
  const [asig, setAsig] = useState<string>(PLAN_3[0]!.id);
  const [titulo, setTitulo] = useState<string>('Parcial');
  const [fecha, setFecha] = useState<string>('');
  const [temasEx, setTemasEx] = useState<Set<string>>(new Set());
  const [n, setN] = useState(20);
  const [temasF, setTemasF] = useState<string[]>([]);
  const [revisando, setRevisando] = useState<Evento | null>(null);
  // Asignatura seleccionada para práctica (paso 1 del flujo)
  const [asigPractica, setAsigPractica] = useState<string>(PLAN_3[0]!.id);
  const alternar = (id: string) => setTemasEx(prev => { const s = new Set(prev); if (s.has(id)) s.delete(id); else s.add(id); return s; });
  const empezar = (simulacro: boolean) => {
    // Sin temas marcados = todos los de la asignatura elegida (nunca las demás)
    const ids = temasEx.size ? [...temasEx] : temasConPreguntas.filter(x => x.n > 0).map(x => x.t.id);
    navegar(`/examen?n=${n}&temas=${ids.join(',')}${simulacro ? '&modo=simulacro' : ''}`);
  };
  const temasAsig = datos.paquetes.find(p => p.asignatura.id === asig)?.temas ?? [];
  const paquetePractica = datos.paquetes.find(p => p.asignatura.id === asigPractica);
  const temasConPreguntas = paquetePractica
    ? paquetePractica.temas.map(t => {
        const d = disponibles([paquetePractica], { asignatura: paquetePractica.asignatura.id, temas: [t.id] });
        return { t, n: d.test + d.vf };
      })
    : [];
  const tienePreguntas = temasConPreguntas.some(x => x.n > 0);

  // Opciones para SelectorAsignatura en la sección de práctica
  const opcionesPractica: SelectorAsig['opciones'] = PLAN_3.map(a => {
    const p = datos.paquetes.find(pk => pk.asignatura.id === a.id);
    const disp = p ? disponibles([p], { asignatura: a.id }) : { test: 0, vf: 0 };
    const total = disp.test + disp.vf;
    return { id: a.id, nombreCorto: a.nombreCorto, meta: total === 0 ? 'Sin preguntas todavía' : total === 1 ? '1 pregunta' : `${total} preguntas`, tiene: total > 0 };
  });

  useEffect(() => { if (new URLSearchParams(location.search).get('nuevo')) dialogo.current?.showModal(); }, []);
  useEffect(() => { setTemasF([]); }, [asig]);

  const examenes = [...datos.examenes].sort((a, b) => {
    const da = diasHasta(a.fecha, new Date());
    const db = diasHasta(b.fecha, new Date());
    const aPasado = da < 0;
    const bPasado = db < 0;
    if (aPasado && !bPasado) return 1;
    if (!aPasado && bPasado) return -1;
    return a.fecha.localeCompare(b.fecha);
  });

  /** Descarga un .ics con las fechas: se abre con Google Calendar o Calendario de Apple. */
  function descargarIcs(): void {
    const nombre = (id: string) => PLAN_3.find(a => a.id === id)?.nombreCorto ?? '';
    const url = URL.createObjectURL(new Blob([ics(datos.examenes, nombre)], { type: 'text/calendar' }));
    const a = document.createElement('a'); a.href = url; a.download = 'examenes-brot.ics'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function guardar(e: SubmitEvent): void {
    e.preventDefault();
    if (!fecha) return;
    const nueva: FechaExamen = {
      id: crypto.randomUUID(),
      asignatura: asig,
      titulo: titulo.trim() || 'Simulacro',
      fecha,
      ...(temasF.length ? { temas: temasF } : {}),
    };
    void guardarAjuste('examenes', [...datos.examenes, nueva]);
    recargarDatos();
    dialogo.current?.close();
    setFecha('');
    setTemasF([]);
  }

  async function borrar(id: string) {
    await guardarAjuste('examenes', datos.examenes.filter(x => x.id !== id));
    recargarDatos();
  }

  function nombreCorto(asigId: string): string {
    return PLAN_3.find(a => a.id === asigId)?.nombreCorto ?? asigId;
  }
  const temasDe = (id: string) => datos.paquetes.find(p => p.asignatura.id === id)?.temas.map(t => t.id) ?? [];
  // Resuelve la asignatura a partir de un ID de tema
  const asigDeTema = (temaId: string): { id: string; nombre: string } | null => {
    for (const p of datos.paquetes) for (const t of p.temas) if (t.id === temaId) return { id: p.asignatura.id, nombre: p.asignatura.nombreCorto };
    return null;
  };
  // Obtiene la asignatura de un evento de examen (de los temas almacenados)
  const asigDelEvento = (e: Evento): { id: string; nombre: string } | null => {
    const temas = Array.isArray(e.datos.temas) ? e.datos.temas.map(String) : [];
    if (temas.length === 0) return null;
    return asigDeTema(temas[0]!);
  };

  const sug = sugerencias(datos.eventos, temasLectura(datos), datos.examenes, new Date(), datos.simulacros);

  const examenesCompletados = datos.eventos.filter(e => e.tipo === 'sesion' && (e.datos.juego === 'examen' || e.datos.juego === 'simulacro') && typeof e.datos.nota === 'number').sort((a, b) => b.fecha.localeCompare(a.fecha));

  function anadir(s: { temas: string[]; fecha: string; motivo: string }): void {
    const primeraAsig = datos.paquetes.find(p => p.temas.some(t => s.temas.includes(t.id)))?.asignatura.id ?? datos.paquetes[0]?.asignatura.id ?? '';
    const nuevo: FechaExamen = {
      id: crypto.randomUUID(),
      asignatura: primeraAsig,
      titulo: s.temas.length > 1 ? 'Simulacro general' : 'Simulacro',
      fecha: s.fecha,
      temas: s.temas,
    };
    void guardarAjuste('examenes', [...datos.examenes, nuevo]);
    recargarDatos();
  }

  return (
    <div class="p-examenes">
      <header class="ex-top">
        <div>
          <h1 class="ex-h1">Exámenes</h1>
          <p class="ex-sub">Tus simulacros y exámenes de práctica con nota.</p>
        </div>
        <div class="ex-acciones">
          {examenes.length > 0 && <button class="btn soft ex-ics" onClick={descargarIcs}>Pasar a mi calendario</button>}
          {examenes.length > 0 && <button class="btn primary" onClick={() => dialogo.current?.showModal()}>+ Añadir simulacro</button>}
        </div>
      </header>

      {examenes.length === 0
        ? <div class="card ex-vacio"><b>Aún no tienes simulacros</b><p>Ponte simulacros con fecha: Brot te avisará en Inicio y te sugerirá cuándo repasar.</p><button class="btn primary" onClick={() => dialogo.current?.showModal()}>Añadir el primero</button></div>
        : <ul class="ex-lista">
            {examenes.map(e => {
              const d = diasHasta(e.fecha, new Date());
              const fechaLarga = new Date(e.fecha + 'T12:00').toLocaleDateString('es-ES', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
              });
              const diasPlan = plan(e, temasLectura(datos), apartadosLeidos(datos.eventos), new Date());
              return (
                <li class="card ex-item">
                  <span class={`ex-cuenta${d >= 0 && d <= URGENTE ? ' urgente' : ''}`}>
                    {d === 0 ? <b>Hoy</b> : d < 0 ? <>✓<small>pasado</small></> : <><b>{d}</b><small>{d === 1 ? 'día' : 'días'}</small></>}
                  </span>
                  <span class="ex-t">
                    <b>{e.titulo}</b>
                    <small>{nombreCorto(e.asignatura)} · {fechaLarga}</small>
                    <small>{e.temas?.length ? `${e.temas.length} ${e.temas.length === 1 ? 'tema' : 'temas'}` : 'Toda la asignatura'}</small>
                    {d > 0 && diasPlan.length > 0 && <details class="ex-plan"><summary>Ver plan · {diasPlan.length} días</summary>
                      <ol>{diasPlan.map((di, i) => {
                        const etiqueta = i === 0 ? 'Hoy' : i === 1 ? 'Mañana' : new Date(di.fecha + 'T12:00').toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric' });
                        let texto: preact.ComponentChild;
                        if (di.apartados.length === 0 && !di.repaso) texto = 'Repasa y practica';
                        else if (i === 0 && di.repaso && di.apartados.length === 0) { const f = enlaceFallos(datos.paquetes, erroresPendientes(datos.eventos), e.temas?.length ? e.temas : temasDe(e.asignatura)); texto = f ? <a class="ex-ap ex-fallos" href={f.href} onClick={alPulsarEnlace}>Repasar {f.n} {f.n === 1 ? 'fallo' : 'fallos'}</a> : 'Repasa y practica'; }
                        else if (di.repaso && i > 0 && diasPlan[i - 1]!.repaso) texto = 'Repasa y practica';
                        else if (di.repaso) texto = 'Repaso: refuerzo y simulacro de prueba';
                        else texto = di.apartados.length > 0 ? <span class="ex-aps">{di.apartados.map(id => <a class="ex-ap" href={`/teoria/${id}`} onClick={alPulsarEnlace} title={nombreApartado(datos, id)}>{nombreApartado(datos, id).split(' ')[0]}</a>)}</span> : (() => { const prev = i > 0 ? diasPlan[i - 1] : null; return prev && prev.repaso ? null : 'Repasa y practica'; })();
                        return <li class={i === 0 ? 'hoy' : ''}><b>{etiqueta}</b><span>{texto}</span></li>;
                      })}</ol>
                    </details>}
                  </span>
                  {d >= 0 && <a class="btn soft ex-prac-btn" href={enlacePractica(e, temasDe(e.asignatura))} onClick={alPulsarEnlace}>Practicar</a>}
                  <button class="iconbtn" aria-label={`Borrar ${e.titulo}`} onClick={() => borrar(e.id)}>✕</button>
                </li>
              );
            })}
          </ul>
      }

      {/* Historial de exámenes */}
      {examenesCompletados.length > 0 && (
        <section aria-labelledby="ex-hist">
          <h2 class="ex-h2" id="ex-hist">Últimos exámenes</h2>
          <ul class="ex-lista">
            {examenesCompletados
              .filter(e => {
                // Filtrar por asignatura seleccionada
                const a = asigDelEvento(e);
                return !a || a.id === asigPractica;
              })
              .slice(0, 5)
              .map(e => {
                const nota = Number(e.datos.nota);
                const aciertos = Number(e.datos.aciertos);
                const total = Number(e.datos.total);
                const fecha = new Date(e.fecha).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
                const isSimulacro = e.datos.juego === 'simulacro';
                const temas = Array.isArray(e.datos.temas) ? e.datos.temas.map(String) : [];
                const asig = asigDelEvento(e);
                const temasTexto = temas.length ? `${temas.length} ${temas.length === 1 ? 'tema' : 'temas'}` : 'General';
                return (
                  <li class="card ex-item ex-historial">
                    <button type="button" class="ex-hist-b" onClick={() => setRevisando(e)}>
                      <span class={`ex-cuenta${nota >= 5 ? '' : ' urgente'}`} style={nota >= 7 ? '--c:var(--ok)' : undefined}>
                        <b>{nota.toLocaleString('es-ES', { maximumFractionDigits: 1 })}</b><small>/10</small>
                      </span>
                      <span class="ex-t">
                        <b>{asig ? `${asig.nombre} · ` : ''}{isSimulacro ? 'Simulacro' : 'Examen'} · {temasTexto}</b>
                        <small>{fecha} · {aciertos} de {total} correctas · Revisar</small>
                      </span>
                    </button>
                  </li>
                );
              })}
          </ul>
        </section>
      )}

      <section class="ex-modos" aria-labelledby="ex-prac">
        <h2 class="ex-h2" id="ex-prac">Practicar para el simulacro</h2>
        <div class="card ex-prac">
          {/* Paso 1: Asignatura */}
          <div class="ex-campo">
            <span class="ex-et">1. Asignatura</span>
            <SelectorAsignatura selector={{ actual: asigPractica, elegir: id => { setAsigPractica(id); setTemasEx(new Set()); }, opciones: opcionesPractica }} />
          </div>
          {/* Paso 2 y 3: alcance y ajustes (solo si tiene preguntas) */}
          {tienePreguntas ? (
            <>
              <div class="ex-campo">
                <span class="ex-et">2. Temas <small>{temasEx.size ? `${temasEx.size} marcados` : 'Toda la asignatura'}</small></span>
                <div class="cuad" style={{ '--c': 'var(--brand)' }}>
                  {(() => {
                    const activos = temasConPreguntas.filter(x => x.n > 0);
                    const totalPreguntas = activos.reduce((s, { n }) => s + n, 0);
                    return (
                      <button type="button" class="cx todos-w" aria-pressed={temasEx.size === 0} onClick={() => setTemasEx(new Set())}>
                        <b>Toda la asignatura</b>
                        <small>{activos.length} {activos.length === 1 ? 'tema' : 'temas'} · {totalPreguntas} {totalPreguntas === 1 ? 'pregunta' : 'preguntas'}</small>
                      </button>
                    );
                  })()}
                  {temasConPreguntas.map(({ t, n }) => (
                    <button type="button" class="cx" disabled={n === 0} aria-pressed={temasEx.has(t.id)} onClick={() => alternar(t.id)}>
                      <span class="n">{t.numero}</span>
                      <b>{t.titulo}</b>
                      <small>{n === 1 ? '1 pregunta' : n ? `${n} preguntas` : 'Aún sin preguntas'}</small>
                    </button>
                  ))}
                </div>
              </div>
              <div class="ex-campo">
                <span class="ex-et">3. Preguntas</span>
                <div class="segmentos" role="group" aria-label="Número de preguntas">
                  {[10, 20, 30].map(x => <button aria-pressed={n === x} onClick={() => setN(x)}>{x}</button>)}
                </div>
              </div>
              <div class="ex-botones">
                <button class="btn primary" onClick={() => empezar(false)}>Simulacro por temas</button>
                <button class="btn soft" onClick={() => empezar(true)}>Simulacro de {n} min</button>
              </div>
              <p class="ex-regla">Nota sobre 10. Cada fallo resta un tercio en test y uno en verdadero o falso; en blanco no resta. El simulacro se entrega solo al acabar el tiempo.</p>
            </>
          ) : (
            <div class="ex-sin-preguntas">
              <p><b>Sin preguntas todavía</b></p>
              <p>Esta asignatura aún no tiene contenido de test. Pronto habrá preguntas de práctica.</p>
              {paquetePractica ? <a class="btn soft" href={`/asignatura/${asigPractica}`} onClick={alPulsarEnlace}>Leer la teoría</a> : <a class="btn soft" href="/estudiar" onClick={alPulsarEnlace}>Ver asignaturas</a>}
            </div>
          )}
        </div>
      </section>

      <dialog class="ex-dialogo" ref={dialogo} aria-labelledby="ex-dt" onClick={e => { if (e.target === e.currentTarget) dialogo.current?.close(); }}>
        <form method="dialog" class="ex-form" onSubmit={guardar}>
          <div class="ex-fcab"><h2 id="ex-dt">Nuevo simulacro</h2><button type="button" class="ex-cerrar" aria-label="Cerrar" onClick={() => dialogo.current?.close()}>✕</button></div>
          <label>Asignatura
            <select value={asig} onInput={e => setAsig((e.target as HTMLSelectElement).value)}>
              {PLAN_3.map(a => (
                <option value={a.id}>{a.nombreCorto}</option>
              ))}
            </select>
          </label>
          {temasAsig.length > 0 && <fieldset class="ex-temas"><legend>Qué entra</legend>
            <button type="button" class="ex-chip" aria-pressed={temasF.length === 0} onClick={() => setTemasF([])}>Toda la asignatura</button>
            {temasAsig.map(t => <button type="button" class="ex-chip" aria-pressed={temasF.includes(t.id)}
              onClick={() => setTemasF(temasF.includes(t.id) ? temasF.filter(x => x !== t.id) : [...temasF, t.id])}>{t.numero}. {t.titulo}</button>)}
          </fieldset>}
          <label>Nombre
            <input value={titulo} placeholder="Simulacro tema 2…" onInput={e => setTitulo((e.target as HTMLInputElement).value)} />
          </label>
          <label>Fecha
            <input type="date" required value={fecha} onInput={e => setFecha((e.target as HTMLInputElement).value)} />
          </label>
          <div class="ex-acc">
            <button type="button" class="btn soft" onClick={() => dialogo.current?.close()}>Cancelar</button>
            <button class="btn primary" disabled={!fecha}>Guardar simulacro</button>
          </div>
        </form>
      </dialog>

      {sug.length > 0 && (
        <section class="ex-sug" aria-labelledby="ex-sug-t">
          <h2 class="ex-h2" id="ex-sug-t">Te sugiero</h2>
          <ul>
            {sug.map(s => (
              <li class="card ex-sug-i">
                <span><b>{s.motivo}</b><small>{s.atrasada ? 'Ya toca' : new Date(s.fecha + 'T12:00').toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}</small></span>
                <button class="btn soft" onClick={() => anadir(s)}>Añadir</button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {revisando && <RevisionExamen evento={revisando} datos={datos} alCerrar={() => setRevisando(null)} />}
    </div>
  );
}
