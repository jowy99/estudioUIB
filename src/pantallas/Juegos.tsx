// Pantalla de juegos: catálogo y «Elige cómo jugar».
import './juegos.css';
import { useState, useRef, useEffect } from 'preact/hooks';
import type { Datos } from '../datos/useDatos.ts';
import type { Paquete, Diagrama } from '../contenido/esquema.ts';
import { disponibles } from '../estudio/juego.ts';
import { erroresPendientes, ultimoApartado } from '../estudio/resumen.ts';
import { paraRepasar, partidas, progresoJuego, record, semana } from '../estudio/actividad.ts';
import type { Registro } from '../estudio/registro.ts';
import { guardarRegistro, leerRegistro } from '../estudio/registro.ts';
import { alPulsarEnlace, navegar } from '../router.ts';
import { Icono } from '../ui/Iconos.tsx';
import { Estado } from '../ui/Estado.tsx';
import { NavContexto } from '../ui/NavContexto.tsx';
import { ultimaJugada } from '../estudio/asignatura.ts';
import { PLAN_3 } from '../contenido/plan.ts';

/* ── Catálogo de juegos ───────────────────────────────────── */

const JUEGOS = [
  { id: 'test',        nombre: 'Test',                     frase: 'Elige la respuesta correcta',        icono: 'g-test',  c: '#5b63c7', cd: '#a9b3ff', t: '#e8e9fb', usa: 'test' },
  { id: 'vf',          nombre: 'Verdadero o falso',        frase: '¿Es cierto o no?',                   icono: 'g-vf',    c: 'light-dark(#b04e19, #c2571b)', cd: '#ffb48f', t: '#fbe9df', usa: 'vf' },
  { id: 'contrarreloj',nombre: 'Contrarreloj',             frase: 'Verdadero o falso en 60 segundos',   icono: 'g-crono', c: '#8e3d8a', cd: '#e3a6df', t: '#f5e6f4', usa: 'vf' },
  { id: 'huecos',      nombre: 'Completa los huecos',      frase: 'Arrastra la palabra que falta',      icono: 'g-huecos', c: 'light-dark(#8c6600, #a87a00)', cd: '#f0c75e', t: '#fdf3d7', usa: 'huecos' },
  { id: 'relaciona',   nombre: 'Relaciona',                frase: 'Une cada término con su definición', icono: 'g-rel',   c: 'light-dark(#29742e, #2e7d32)', cd: '#86cc90', t: '#e6f2e6', usa: 'relaciona' },
  { id: 'clasificar',  nombre: 'Clasifica',                frase: 'Lleva cada tarjeta a su grupo',      icono: 'g-clas',  c: '#0b7a75', cd: '#7fd3cc', t: '#e3f0ef', usa: 'clasificar' },
  { id: 'ordenar',     nombre: 'Ordena',                   frase: 'Pon los pasos en orden',             icono: 'g-orden', c: '#3d6fb0', cd: '#9cc0f0', t: '#e4edf8', usa: 'ordenar' },
  { id: 'explica',     nombre: 'Explícalo a un niño',      frase: 'Cuéntalo con tus palabras',          icono: 'g-explica', c: '#b03a48', cd: '#f0a3ad', t: '#f8e5e8', usa: 'relaciona' },
] as const;

/* ── Helpers ──────────────────────────────────────────────── */

const unidad = (id: string, n = 2) => { const u = id === 'relaciona' ? 'término' : id === 'explica' ? 'concepto' : id === 'huecos' ? 'frase' : id === 'clasificar' || id === 'ordenar' ? 'actividad' : 'pregunta'; return n === 1 ? u : u === 'actividad' ? 'actividades' : u + 's'; };

// Errores pendientes que son actividades de los paquetes a la vista
function erroresDe(paquetes: Paquete[], eventos: Datos['eventos']): number {
  const propias = new Set(paquetes.flatMap(p => p.actividades.map(a => a.id)));
  return erroresPendientes(eventos).filter(id => propias.has(id)).length;
}

/* ── Elegir asignatura ────────────────────────────────────── */

export interface OpcionesElegir { titulo?: string; sub?: string; accion?: string; seguir?: boolean; tiene?: (p: Paquete) => boolean; meta?: (p: Paquete) => string; vacio?: string }

export interface OpcionAsig { id: string; nombreCorto: string; meta: string; tiene: boolean }
export interface SelectorAsig { actual: string; elegir: (id: string) => void; opciones: OpcionAsig[] }

export function ElegirAsignatura({ datos, elegir, titulo = 'Juegos', sub = '¿De qué asignatura quieres jugar?', accion = 'Jugar', seguir = true, tiene: hay, meta, vacio = 'Sin preguntas todavía' }: { datos: Datos; elegir: (id: string) => void } & OpcionesElegir): preact.JSX.Element {
  const id = seguir ? ultimaJugada(datos.paquetes, datos.eventos) : null;
  const asig = id ? PLAN_3.find(p => p.id === id) : null;
  const pkgMap = new Map(datos.paquetes.map(p => [p.asignatura.id, p]));

  return (
    <div class="p-juegos">
      <header class="jg-top">
        {titulo && <h1 class="jg-h1">{titulo}</h1>}
        <p class="jg-sub">{sub}</p>
      </header>
      {asig && (
        <button type="button" class="jg-sel-seguir" style={{ '--c': asig.color.claro, '--cd': asig.color.oscuro }} onClick={() => elegir(asig.id)}>
          <Icono id={asig.icono} clase="i" />
          <span class="jg-sel-t">
            <span class="jg-sel-e">SEGUIR CON</span>
            <b>{asig.nombreCorto}</b>
            <small>Tu última partida</small>
          </span>
          <span class="jg-sel-ir"><Icono id="i-arrow" /></span>
        </button>
      )}
      <h2 class="jg-sel-h">Todas las asignaturas</h2>
      <div class="jg-sel-rej">
        {PLAN_3.map(p => {
          const pkg = pkgMap.get(p.id);
          const tiene = pkg != null && (hay ? hay(pkg) : pkg.temas.length > 0 && pkg.actividades.length > 0);
          return (
            <button type="button" class={`jg-sel-card${tiene ? '' : ' off'}`} style={{ '--c': p.color.claro, '--cd': p.color.oscuro }} disabled={!tiene} onClick={() => tiene && elegir(p.id)}>
              <span class="jg-sel-ic"><Icono id={p.icono} /></span>
              <b>{p.nombreCorto}</b>
              <small>{p.nombre}</small>
              <span class="jg-sel-pie">
                {pkg && tiene ? (
                  <>
                    <span class="jg-sel-m">{meta ? meta(pkg) : `${pkg.temas.length === 1 ? '1 tema' : `${pkg.temas.length} temas`} · ${pkg.actividades.length} preguntas`}</span>
                    <span class="jg-sel-pill">{accion} <Icono id="i-arrow" /></span>
                  </>
                ) : (
                  <span class="jg-sel-m">{vacio}</span>
                )}
              </span>
              <Icono id={p.icono} clase="jg-sel-fondo" />
            </button>
          );
        })}
      </div>
    </div>
  );
}

function primerApartadoConDiagrama(paquetes: Paquete[], d: Diagrama): string | null {
  for (const p of paquetes) {
    for (const t of p.temas) for (const s of t.subtemas) {
      for (const a of s.apartados) {
        if (a.bloques.some(b => b.tipo === 'diagrama' && b.diagrama === d.id)) return a.id;
      }
    }
  }
  return null;
}

/* ── Catálogo de juegos ───────────────────────────────────── */

export function Juegos({ datos, selector }: { datos: Datos; selector?: SelectorAsig }): preact.JSX.Element {
  const { paquetes } = datos;
  const disp = disponibles(paquetes);

  const ultimo = ultimoApartado(datos.eventos);
  const primerTema = paquetes[0]?.temas[0] ?? null;
  let temaActual = ultimo
    ? paquetes.flatMap(p => p.temas).find(t =>
        t.subtemas.some(s => s.apartados.some(a => a.id === ultimo)))
    : null;
  if (!temaActual && primerTema) temaActual = primerTema;

  const errores = erroresDe(paquetes, datos.eventos);
  const s = semana(datos.eventos, new Date());
  const rep = paraRepasar(paquetes, datos.eventos);
  const ult = partidas(datos.eventos).slice(0, 4);
  const NOMBRE: Record<string, string> = { clasificar: 'Clasifica', ordenar: 'Ordena', explica: 'Explícalo a un niño', mudo: 'Dibujo mudo', examen: 'Examen', simulacro: 'Simulacro', repaso: 'Repaso', test: 'Test', vf: 'Verdadero o falso', contrarreloj: 'Contrarreloj', relaciona: 'Relaciona', huecos: 'Completa los huecos' };
  const { frase: fraseCrono, ...resto } = JUEGOS.find(j => j.id === 'contrarreloj') ?? {};
  const rec = resto ? record(datos.eventos, 'contrarreloj') : null;

  const [registro, setRegistro] = useState<Registro>(() => leerRegistro());
  const cambiar = (r: Registro) => { setRegistro(r); guardarRegistro(r); };

  return (
    <div class="p-juegos">
      <header class="jg-top">
        <h1 class="jg-h1">Juegos</h1>
        <p class="jg-sub">Aprende jugando con lo que estudias</p>
        {selector && (() => {
          const INI: Record<string, string> = { ef: 'EF', ce1: 'CE', od: 'OB', ap: 'AP', mu: 'MU', ti: 'RT' };
          const opcionActual: OpcionAsig | undefined = selector.opciones.find(o => o.id === selector.actual);
          const a = PLAN_3.find(p => p.id === selector.actual)!;
          const [abierto, setAbierto] = useState(false);
          const raiz = useRef<HTMLDivElement>(null);
          useEffect(() => {
            if (!abierto) return;
            const cerrar = (e: PointerEvent) => { if (raiz.current && !raiz.current.contains(e.target as Node)) setAbierto(false); };
            const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') { setAbierto(false); raiz.current?.querySelector<HTMLButtonElement>('.asb')?.focus(); } };
            document.addEventListener('pointerdown', cerrar);
            document.addEventListener('keydown', tecla);
            return () => { document.removeEventListener('pointerdown', cerrar); document.removeEventListener('keydown', tecla); };
          }, [abierto]);
          return (
            <div class="asb-w" ref={raiz}>
              <button type="button" class="asb" style={{ '--c': a.color.claro, '--cd': a.color.oscuro }} aria-expanded={abierto} aria-controls="asb-menu" onClick={() => setAbierto(!abierto)}>
                <span class="asb-t"><small>ASIGNATURA</small><b>{a.nombreCorto}</b><em>{opcionActual?.meta ?? ''}</em></span>
                <span class="asb-c"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg></span>
              </button>
              {abierto && (
                <div class="asb-m" id="asb-menu">
                  {selector.opciones.map(o => { const p = PLAN_3.find(x => x.id === o.id)!; const on = o.id === selector.actual;
                    return (
                      <button type="button" class={`opc${on ? ' on' : ''}`} style={{ '--c': p.color.claro, '--cd': p.color.oscuro }} disabled={!o.tiene} aria-current={on ? 'true' : undefined} onClick={() => { setAbierto(false); if (!on) selector.elegir(o.id); }}>
                        <span class="ini" aria-hidden="true">{INI[o.id] ?? o.nombreCorto.slice(0, 2).toUpperCase()}</span>
                        <span class="nm"><b>{o.nombreCorto}</b><small>{o.meta}</small></span>
                        <em class="ck" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg></em>
                      </button>
                    ); })}
                </div>
              )}
            </div>
          );
        })()}
        <div class="jg-reg" role="group" aria-label="Estilo de las definiciones">
          <button type="button" aria-pressed={registro === 'coloquial'} onClick={() => cambiar('coloquial')}><Icono id="i-coloquial" />Coloquial</button>
          <button type="button" aria-pressed={registro === 'tecnico'} onClick={() => cambiar('tecnico')}><Icono id="i-tecnico" />Técnico</button>
        </div>
      </header>

      <div class="jg-dos">
        <div class="jg-izq">
          <button class="jg-banner" onClick={() => navegar(`/jugar?tipo=test&temas=${temaActual?.id ?? primerTema?.id}&n=10&errores=1`)}>
            <span class="jg-banner-t">
              <span class="jg-eb">PARTIDA RÁPIDA</span>
              <b>10 preguntas de lo que estás estudiando</b>
              <small>{errores ? (errores === 1 ? "Con tu pregunta a reforzar primero" : `Con tus ${errores} preguntas a reforzar primero`) : 'Test mezclado del tema actual'}</small>
            </span>
            <span class="jg-banner-ir"><Icono id="i-arrow" /></span>
          </button>

          {(() => {
            // Una tarjeta por juego, agrupadas por lo que se practica (los grupos vacíos no salen)
            const tarjeta = ({ id, nombre, frase, icono, c, cd, t, usa }: typeof JUEGOS[number]) => {
              const n = disp[usa];
              if (n === 0) return null;
              const prog = progresoJuego(datos.eventos, id);
              const texto = id === 'contrarreloj' && rec !== null
                ? `Récord: ${rec} aciertos en 60 s`
                : frase;
              return (
                <a class="jg-tarjeta" href={`/juegos/${id}`} onClick={alPulsarEnlace} style={{ '--c': c, '--cd': cd, '--t': t }}>
                  <svg class="jg-fondo" aria-hidden="true"><use href={`#${icono}`} /></svg>
                  <span class="jg-mono"><Icono id={icono} /></span>
                  <span class="jg-tt">
                    <b>{nombre}</b>
                    <small>{texto}</small>
                  </span>
                  <span class="jg-barra" aria-hidden="true"><i style={{ width: `${prog ?? 0}%` }} /></span>
                  <span class="jg-pie">
                    <span class="jg-n">{n} {unidad(id, n)}</span>
                    <span class="jg-jugar">Jugar <Icono id="i-arrow" /></span>
                  </span>
                </a>
              );
            };
            const grupo = (titulo: string, ids: string[], extra?: preact.ComponentChildren) => {
              const hay = JUEGOS.filter(j => ids.includes(j.id)).map(tarjeta).filter(Boolean);
              if (!hay.length && !extra) return null;
              return <section class="jg-grupo" aria-label={titulo}><h2 class="jg-grupo-t">{titulo}</h2><div class="jg-rejilla">{hay}{extra}</div></section>;
            };
            return <>
              {grupo('Preguntas', ['test', 'vf', 'contrarreloj'], <>
            {errores > 0 && (
              <a class="jg-tarjeta jg-err" href={`/jugar?tipo=test&solo=errores&n=${errores}`} onClick={alPulsarEnlace} style={{ '--c': 'light-dark(#b04e19, #c2571b)', '--cd': '#ffb48f', '--t': '#fbe9df' }}>
                <svg class="jg-fondo" aria-hidden="true"><use href="#i-errors" /></svg>
                <span class="jg-mono"><Icono id="i-errors" /></span>
                <span class="jg-tt">
                  <b>Refuerza lo que fallaste</b>
                  <small>Las preguntas que fallaste</small>
                </span>
                <span class="jg-pie">
                  <span class="jg-n">{errores} {errores === 1 ? "pendiente" : "pendientes"}</span>
                  <span class="jg-jugar">Jugar <Icono id="i-arrow" /></span>
                </span>
              </a>
            )}
              </>)}
              {grupo('Palabras y conceptos', ['huecos', 'relaciona', 'explica'])}
              {grupo('Organizar', ['clasificar', 'ordenar'])}
              {paquetes.some(p => p.diagramas.length > 0) && grupo('Dibujos', [], <>
            {/* Encuentra la parte */}
            {(() => {
              const numDiagramas = paquetes.reduce((sum, p) => sum + p.diagramas.length, 0);
              if (numDiagramas === 0) return null;
              return (<>
                <a class="jg-tarjeta" href="/juegos/parte" onClick={alPulsarEnlace} style={{ '--c': '#0b7a75', '--cd': '#7fd3cc', '--t': '#e3f0ef' }}>
                  <svg class="jg-fondo" aria-hidden="true"><use href="#g-parte" /></svg>
                  <span class="jg-mono"><Icono id="g-parte" /></span>
                  <span class="jg-tt">
                    <b>Encuentra la parte</b>
                    <small>Toca la parte del dibujo</small>
                  </span>
                  <span class="jg-pie">
                    <span class="jg-n">{numDiagramas} {numDiagramas === 1 ? 'dibujo' : 'dibujos'}</span>
                    <span class="jg-jugar">Jugar <Icono id="i-arrow" /></span>
                  </span>
                </a>
                <a class="jg-tarjeta" href="/juegos/mudo" onClick={alPulsarEnlace} style={{ '--c': '#7a5c12', '--cd': '#e0c07a', '--t': '#f6efdc' }}>
                  <svg class="jg-fondo" aria-hidden="true"><use href="#g-mudo" /></svg>
                  <span class="jg-mono"><Icono id="g-mudo" /></span>
                  <span class="jg-tt">
                    <b>Dibujo mudo</b>
                    <small>Pon nombre a cada número</small>
                  </span>
                  <span class="jg-pie">
                    <span class="jg-n">{numDiagramas} {numDiagramas === 1 ? 'dibujo' : 'dibujos'}</span>
                    <span class="jg-jugar">Jugar <Icono id="i-arrow" /></span>
                  </span>
                </a></>
              );
            })()}
              </>)}
            </>;
          })()}
        </div>

        <aside class="jg-der" aria-label="Tu actividad">
          <section class="card jg-bloque"><h2 class="jg-eb">ESTA SEMANA</h2>
            {s.preguntas > 0 ? <div class="jg-cifras"><div><b>{s.preguntas}</b><small>preguntas</small></div><div><b>{s.aciertos} %</b><small>aciertos</small></div><div><b>{rec ?? '—'}</b><small>récord crono</small></div></div> : <p class="jg-vacio">Juega una partida y verás aquí tu semana.</p>}
          </section>
          <section class="card jg-bloque"><h2 class="jg-eb">PARA REPASAR</h2>
            {rep.length > 0 ? <>
              <div class="jg-chips">{rep.map(c => <a class="jg-chip" href={`/jugar?tipo=test&concepto=${c.id}&n=10`} onClick={alPulsarEnlace}>{c.termino}</a>)}</div>
              <p class="jg-vacio">Toca uno para jugar solo con él.</p>
            </> : <p class="jg-vacio">Aquí saldrán los conceptos que más fallas.</p>}
          </section>
          <section class="card jg-bloque"><h2 class="jg-eb">ÚLTIMAS PARTIDAS</h2>
            {ult.length > 0 ? <ul class="jg-ult">{ult.map(p => <li><span>{NOMBRE[p.juego] ?? p.juego}</span><b>{p.juego === 'contrarreloj' ? p.aciertos : `${p.aciertos}/${p.total}`}</b></li>)}</ul> : <p class="jg-vacio">Tus partidas aparecerán aquí.</p>}
          </section>
        </aside>
      </div>
    </div>
  );
}

/* ── Elige cómo jugar ─────────────────────────────────────── */

export function JuegoInicio({ datos, tipo }: { datos: Datos; tipo: string }): preact.JSX.Element {
  const { paquetes } = datos;

  // «Dibujo mudo»: elegir el dibujo
  if (tipo === 'mudo') {
    const ds = paquetes.flatMap(p => p.diagramas);
    if (!ds.length) return <Estado tipo="vacio" titulo="Aún no hay dibujos" texto="Este juego usa los dibujos de tus apuntes." acciones={[{ texto: 'Ver juegos', href: '/juegos', principal: true }]} />;
    return (
      <div class="p-juegos" style={{ '--c': '#7a5c12', '--cd': '#e0c07a', '--t': '#f6efdc' }}>
        <NavContexto href="/juegos" texto="Juegos" />
        <div class="jg-cab">
          <span class="jg-mono"><Icono id="g-mudo" /></span>
          <span><b>Dibujo mudo</b><small>Pon nombre a cada número del dibujo</small></span>
        </div>
        <div class="jg-rejilla">
          {ds.map(d => (
            <a class="jg-tarjeta" href={`/jugar?tipo=mudo&diagrama=${d.id}`} onClick={alPulsarEnlace} style={{ '--c': '#7a5c12', '--cd': '#e0c07a', '--t': '#f6efdc' }}>
              <span class="jg-mono"><Icono id="g-mudo" /></span>
              <b>{d.titulo}</b>
              <small>{d.partes.length} partes</small>
            </a>
          ))}
        </div>
      </div>
    );
  }

  // Modo «Encuentra la parte»
  if (tipo === 'parte') {
    const juegos = paquetes.flatMap(p =>
      p.diagramas.map(d => {
        const apartado = primerApartadoConDiagrama(paquetes, d);
        return apartado ? { d, apartado } : null;
      }).filter((x): x is NonNullable<typeof x> => x !== null)
    );

    if (juegos.length === 0) {
      return (
        <Estado tipo="vacio" titulo="Aún no hay preguntas" texto="Este juego no tiene preguntas para estos apuntes. Prueba con otro juego." acciones={[{ texto: 'Ver juegos', href: '/juegos', principal: true }]} />
      );
    }

    return (
      <div class="p-juegos" style={{ '--c': '#0b7a75', '--cd': '#7fd3cc', '--t': '#e3f0ef' }}>
        <NavContexto href="/juegos" texto="Juegos" />
        <div class="jg-cab">
          <span class="jg-mono"><Icono id="g-parte" /></span>
          <span><b>Encuentra la parte</b><small>Identifica las partes del diagrama</small></span>
        </div>
        <div class="jg-rejilla">
          {juegos.map(({ d }) => (
            <a class="jg-tarjeta" href={`/jugar?tipo=parte&diagrama=${d.id}`} onClick={alPulsarEnlace} style={{ '--c': '#0b7a75', '--cd': '#7fd3cc', '--t': '#e3f0ef' }}>
              <span class="jg-mono"><Icono id="g-parte" /></span>
              <b>{d.titulo}</b>
              <small>{d.partes.length} {d.partes.length === 1 ? 'parte' : 'partes'}</small>
            </a>
          ))}
        </div>
      </div>
    );
  }

  // Buscar el juego en el catálogo
  const juego = JUEGOS.find(j => j.id === tipo);
  if (!juego) {
    return (
      <Estado tipo="vacio" titulo="Aún no hay preguntas" texto="Este juego no tiene preguntas para estos apuntes. Prueba con otro juego." acciones={[{ texto: 'Ver juegos', href: '/juegos', principal: true }]} />
    );
  }

  // Comprobar si hay contenido disponible
  const n = disponibles(paquetes)[juego.usa];
  if (n === 0) {
    return (
      <Estado tipo="vacio" titulo="Aún no hay preguntas" texto="Este juego no tiene preguntas para estos apuntes. Prueba con otro juego." acciones={[{ texto: 'Ver juegos', href: '/juegos', principal: true }]} />
    );
  }

  // Temas disponibles
  const temas = paquetes.flatMap(p =>
    p.temas.map(t => {
      const c = disponibles([p], { asignatura: p.asignatura.id, temas: [t.id] });
      return { t, n: c[juego.usa] };
    })
  );

  // Tema actual: el que contiene el último apartado leído, o el primero con contenido
  const ultimo = ultimoApartado(datos.eventos);
  let temaActual = temas.find(({ n }) => n > 0)?.t ?? null;
  if (ultimo) {
    const ultimoTema = temas.find(({ t }) => t.subtemas.some(s => s.apartados.some(a => a.id === ultimo)));
    if (ultimoTema) temaActual = ultimoTema.t;
  }
  if (!temaActual) {
    return (
      <Estado tipo="vacio" titulo="Aún no hay preguntas" texto="Este juego no tiene preguntas para estos apuntes. Prueba con otro juego." acciones={[{ texto: 'Ver juegos', href: '/juegos', principal: true }]} />
    );
  }

  const cant = Math.min(10, temas.find(({ t }) => t.id === temaActual!.id)?.n ?? 10);
  const errores = erroresDe(paquetes, datos.eventos);
  const [elegidos, setElegidos] = useState<Set<string>>(new Set());

  function alternar(id: string): void {
    setElegidos(prev => {
      const siguiente = new Set(prev);
      if (siguiente.has(id)) siguiente.delete(id);
      else siguiente.add(id);
      return siguiente;
    });
  }

  function jugar(qs: string): void {
    navegar('/jugar?' + qs);
  }

  return (
    <div class="p-juegos" style={{ '--c': juego.c, '--cd': juego.cd, '--t': juego.t }}>
      <NavContexto href="/juegos" texto="Juegos" />
      <div class="jg-cab">
        <span class="jg-mono"><Icono id={juego.icono} /></span>
        <span><b>{juego.nombre}</b><small>{juego.frase}</small></span>
      </div>
      <button class="jg-rapida" onClick={() => jugar(`tipo=${juego.id}&temas=${temaActual!.id}&n=10&errores=1`)}>
        <span class="jg-eb">PARTIDA RÁPIDA</span>
        <span class="jg-rt">{cant} {unidad(juego.id, cant)} de «{temaActual.titulo}»</span>
        <span class="jg-rp">{errores ? (errores === 1 ? "Lo que estás estudiando, con tu pregunta a reforzar primero." : `Lo que estás estudiando, con tus ${errores} preguntas a reforzar primero.`) : 'Lo que estás estudiando ahora.'}</span>
        <span class="jg-ir">Jugar ya<i><Icono id="i-arrow" /></i></span>
      </button>
      <div class="jg-h">O elige temas <small>Toca para marcar</small></div>
      {(() => {
        const disp = temas.filter(({ n }) => n > 0);
        const todos = elegidos.size === 0 || elegidos.size === disp.length;
        const total = disp.reduce((s, { n }) => s + n, 0);
        return (
          <>
            <div class="cuad">
              <button type="button" class="cx todos-w" aria-pressed={todos} onClick={() => setElegidos(new Set())}>
                <b>Toda la asignatura</b>
                <small>{disp.length} {disp.length === 1 ? 'tema' : 'temas'} · {total} {unidad(juego.id, total)}</small>
              </button>
              {temas.map(({ t, n }) => (
                <button type="button" class="cx" disabled={n === 0} aria-pressed={!todos && elegidos.has(t.id)} onClick={() => alternar(t.id)}>
                  <span class="n">{t.numero}</span>
                  <b>{t.titulo}</b>
                  <small>{n ? `${n} ${unidad(juego.id, n)}` : 'Aún sin preguntas'}</small>
                </button>
              ))}
            </div>
            <div class="barra-j">
              <button type="button" class="jg-empezar" onClick={() => jugar(`tipo=${juego.id}&temas=${(todos ? disp.map(({ t }) => t.id) : [...elegidos]).join(',')}&n=10`)}>
                {todos ? 'Jugar con toda la asignatura →' : `Jugar con ${elegidos.size} ${elegidos.size === 1 ? 'tema' : 'temas'} →`}
              </button>
            </div>
          </>
        );
      })()}
      {errores > 0 && (juego.id === 'test' || juego.id === 'vf' || juego.id === 'contrarreloj') && (
        <button class="jg-errores" onClick={() => jugar(`tipo=${juego.id}&solo=errores&n=${errores}`)}>
          <Icono id="i-errors" />Solo para reforzar<span>{errores}</span>
        </button>
      )}
    </div>
  );
}
