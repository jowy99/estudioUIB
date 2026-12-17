// Pantalla de Inicio (diseño aprobado: prototipos/fase1/inicio-v2.html).
import { localizar } from '../contenido/util.ts';
import './inicio.css';
import type { Paquete, Apartado } from '../contenido/esquema.ts';
import { PLAN_3 } from '../contenido/plan.ts';
import type { Datos } from '../datos/useDatos.ts';
import { apartadosLeidos, dominio } from '../datos/eventos.ts';
import { diasEstudiados, erroresPendientes, misiones, ultimoApartado } from '../estudio/resumen.ts';
import { diasHasta, enlacePractica, URGENTE } from '../estudio/examenes.ts';
import { actividades, enlaceFallos } from '../estudio/juego.ts';
import { estadoRepaso } from '../estudio/repaso.ts';
import { racha } from '../estudio/semana.ts';
import { minutosSemana } from '../estudio/tiempo.ts';
import { alPulsarEnlace } from '../router.ts';
import { Icono } from '../ui/Iconos.tsx';
import { TarjetaAvisos } from './TarjetaAvisos.tsx';
import { sugerencias } from '../estudio/simulacros.ts';
import { temasLectura, nombreApartado } from './Examenes.tsx';
import { plan } from '../estudio/plan.ts';

const DIAS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const DIAS_LARGOS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

const fmt = (m: number) => m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`;

function saludo(h: number) { return h < 6 ? 'Buenas noches' : h < 13 ? 'Buenos días' : h < 21 ? 'Buenas tardes' : 'Buenas noches'; }

const apartadosDe = (p: Paquete): Apartado[] => p.temas.flatMap(t => t.subtemas.flatMap(s => s.apartados));
const pct = (n: number) => Math.round(n);
const color = (c: { claro: string; oscuro: string }) => ({ '--c': c.claro, '--cd': c.oscuro }) as Record<string, string>;

function Medidor({ etiqueta, valor }: { etiqueta: string; valor: number }) {
  return (
    <span class="meter"><span>{etiqueta} <b>{valor} %</b></span>
      <span class="bar" role="progressbar" aria-label={etiqueta} aria-valuenow={valor} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${valor}%` }} /></span>
    </span>
  );
}

export function Inicio({ datos }: { datos: Datos }) {
  const { paquetes, eventos } = datos;
  const ahora = new Date();
  const hoy = (ahora.getDay() + 6) % 7;
  const semana = diasEstudiados(eventos, ahora);
  const hechos = semana.filter(Boolean).length;
  const total = minutosSemana(eventos, ahora).reduce((a, b) => a + b, 0);
  const leidos = apartadosLeidos(eventos);
  const errores = erroresPendientes(eventos);
  const repaso = estadoRepaso(actividades(paquetes), eventos, ahora);
  // Recuento de errores jugables (solo test y vf), mismo cálculo que Secciones.tsx
  const jugablesRepaso = errores.filter(id => {
    for (const p of paquetes) { const a = p.actividades.find(x => x.id === id); if (a && (a.tipo === 'test' || a.tipo === 'vf')) return true; }
    return false;
  }).length;
  const r = racha(eventos, ahora, datos.objetivo);
  const m = misiones(eventos, ahora);
  const sug = sugerencias(datos.eventos, temasLectura(datos), datos.examenes, ahora, datos.simulacros);

  // Continuar: último apartado leído, o el primero del primer paquete
  const ultimo = ultimoApartado(eventos);
  const base = (ultimo && localizar(paquetes, ultimo)) || (paquetes[0] && localizar(paquetes, apartadosDe(paquetes[0])[0]?.id ?? ''));
  let sitio = base;
  let modo: 'continuar' | 'siguiente' | 'empezar' | 'hecho' = ultimo ? 'continuar' : 'empezar';
  if (base && ultimo && base.s.apartados.every(a => leidos.has(a.id))) {
    const lista = apartadosDe(base.p);
    const i = lista.findIndex(a => a.id === base.a.id);
    const sig = lista.slice(i + 1).find(a => !leidos.has(a.id)) ?? lista.find(a => !leidos.has(a.id));
    const otro = sig && localizar(paquetes, sig.id);
    if (otro) { sitio = otro; modo = 'siguiente'; } else modo = 'hecho';
  }
  const progresoSubtema = sitio ? pct(sitio.s.apartados.filter(a => leidos.has(a.id)).length / sitio.s.apartados.length * 100) : 0;

  return (
    <>
      <div class="hello">
        <h1>{saludo(ahora.getHours())}</h1>
        <p>{ahora.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, c => c.toUpperCase())}</p>
      </div>

      <div class="grid">
        <section class="card" id="semana" aria-labelledby="h-semana">
          <h2 class="eyebrow" id="h-semana"><Icono id="i-cal" />Esta semana</h2>
          <p class="big">{hechos} de {datos.objetivo} <small>días</small></p>
          <p class="tiempo">{fmt(total)} esta semana</p>
          <ol class="days" aria-label="Días de la semana">
            {DIAS.map((d, i) => {
              const clase = semana[i] ? 'done' : datos.descanso.includes(i) ? 'rest' : i === hoy ? 'today' : '';
              const estado = semana[i] ? 'estudiado' : datos.descanso.includes(i) ? 'descanso' : i === hoy ? 'hoy, pendiente' : i < hoy ? 'sin estudiar' : 'pendiente';
              return <li class={clase}><span aria-hidden="true">{d}</span><span class="sr">{DIAS_LARGOS[i]}, {estado}</span></li>;
            })}
          </ol>
          <a class="racha" href="/semana" onClick={alPulsarEnlace}>{r.semanas > 1 ? `${r.semanas} semanas seguidas cumpliendo` : hechos >= datos.objetivo ? 'Objetivo de la semana cumplido' : `Te ${datos.objetivo - hechos === 1 ? 'falta 1 día' : `faltan ${datos.objetivo - hechos} días`} para tu objetivo`}<Icono id="i-arrow" /></a>
        </section>

        <section class="card" id="errores" aria-labelledby="h-rep">
          <h2 class="eyebrow" id="h-rep"><Icono id="i-errors" />Repaso de hoy</h2>
          {repaso.pendientes.length
            ? <span class="big" style={{ display: 'block' }}>{repaso.pendientes.length} <small>{repaso.pendientes.length === 1 ? 'pregunta te toca' : 'preguntas te tocan'}</small></span>
            : <span class="note" style={{ display: 'block', marginTop: 8 }}>{repaso.nuevas.length ? 'Hoy no te toca repasar nada.' : 'Aún no hay preguntas para repasar.'}</span>}
          {repaso.pendientes.length > 0
            ? <div class="rep-min" aria-label="Duración del repaso">{[5, 10, 15].map(m => <a class={m === 10 ? 'btn primary' : 'btn soft'} href={`/repaso/${m}`} onClick={alPulsarEnlace}>{m} min</a>)}</div>
            : repaso.nuevas.length > 0 && <a class="btn soft rep-adelantar" href="/repaso/10" onClick={alPulsarEnlace}>Adelantar 10 min</a>}
          {errores.length > 0 && (
            <div class="rep-refuerzo">
              <a class="rep-refuerzo-t" href="/errores" onClick={alPulsarEnlace}><b>{errores.length}</b><span>{errores.length === 1 ? 'pregunta para reforzar' : 'preguntas para reforzar'}</span></a>
              {jugablesRepaso > 0 && <a class="btn primary" href={`/jugar?tipo=test&solo=errores&n=${jugablesRepaso}`} onClick={alPulsarEnlace}>Reforzar ahora</a>}
            </div>
          )}
          {repaso.pendientes.length === 0 && repaso.nuevas.length === 0 && <a class="btn soft rep-adelantar" href="/jugar?tipo=test" onClick={alPulsarEnlace}>Hacer un test</a>}
        </section>

        <section class="card" id="examen" aria-labelledby="h-examen">
          {(() => {
            const proximos = datos.examenes.filter(e => diasHasta(e.fecha, ahora) >= 0).sort((a,b) => a.fecha.localeCompare(b.fecha));
            const hoyPlan = (() => {
              for (const e of proximos) {
                const p = plan(e, temasLectura(datos), apartadosLeidos(eventos), ahora);
                if (p.length > 0 && new Date(p[0]!.fecha + 'T12:00').toDateString() === ahora.toDateString()) return { ...p[0]!, examen: e };
              }
              return null;
            })();
            const fallos = hoyPlan && hoyPlan.repaso && !hoyPlan.apartados.length
              ? enlaceFallos(datos.paquetes, errores, hoyPlan.examen.temas?.length ? hoyPlan.examen.temas : datos.paquetes.find(p => p.asignatura.id === hoyPlan.examen.asignatura)?.temas.map(t => t.id) ?? [])
              : null;
            return (
              <>
                <div class="ex-cab">
                  <h2 class="eyebrow" id="h-examen"><Icono id="i-flag" />{proximos.length > 1 ? 'Próximos simulacros' : 'Próximo simulacro'}</h2>
                  {proximos.length > 0 && <a class="ex-mas" href="/examenes?nuevo=1" onClick={alPulsarEnlace} aria-label="Añadir simulacro">+</a>}
                </div>
                {proximos.length === 0 ? sug.length > 0
                  ? <p class="ex-vacio">Te sugiero: <b>{sug[0]!.motivo}</b> · {sug[0]!.atrasada ? 'ya toca' : new Date(sug[0]!.fecha + 'T12:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}</p>
                  : <p class="ex-vacio">Apunta la fecha y te avisaré de los días que quedan.</p>
                : <>
                  <ul class="ex-prox">
                    {proximos.slice(0, 2).map(e => { const d = diasHasta(e.fecha, ahora); return (
                      <li><span class={`ex-dias${d <= URGENTE ? ' urgente' : ''}`}><b>{d === 0 ? 'Hoy' : d}</b>{d > 0 && <small>{d === 1 ? 'día' : 'días'}</small>}</span>
                        <span class="ex-info"><b>{e.titulo}</b><small>{PLAN_3.find(a => a.id === e.asignatura)?.nombreCorto ?? ''}</small></span></li>); })}
                  </ul>
                  {hoyPlan && (hoyPlan.apartados.length || hoyPlan.repaso) && <a class="ex-hoy" href={hoyPlan.apartados.length ? `/teoria/${hoyPlan.apartados[0]}` : fallos?.href ?? '/repaso/10'} onClick={alPulsarEnlace}><small>Hoy toca</small><b>{fallos ? `Repasar ${fallos.n} ${fallos.n === 1 ? 'fallo' : 'fallos'}` : hoyPlan.repaso ? 'Repaso para el simulacro' : hoyPlan.apartados.map(id => nombreApartado(datos, id).split(' ')[0]).join(', ')}</b></a>}
                  {proximos[0] && diasHasta(proximos[0]!.fecha, ahora) <= URGENTE && <a class="ex-repasa" href={enlacePractica(proximos[0]!, datos.paquetes.find(p => p.asignatura.id === proximos[0]!.asignatura)?.temas.map(t => t.id) ?? [])} onClick={alPulsarEnlace}>Practica hoy lo que entra<Icono id="i-arrow" /></a>}
                  {proximos.length > 2 && <a class="ex-todos" href="/examenes" onClick={alPulsarEnlace}>Ver los {proximos.length} exámenes</a>}
                </>}
                {proximos.length === 0 && <a class="btn primary ex-anadir" href="/examenes" onClick={alPulsarEnlace}>Ver sugerencias</a>}
              </>
            );
          })()}
        </section>

        {sitio && (
          <section class="card" id="continuar" style={color(sitio.p.asignatura.color)} aria-labelledby="h-cont">
            <p class="eyebrow">{modo === 'continuar' ? 'Continuar donde lo dejaste' : modo === 'siguiente' ? 'Siguiente apartado' : modo === 'hecho' ? 'Lo has leído todo' : 'Empieza por aquí'}</p>
            <div class="cont-head">
              <span class="mono" aria-hidden="true"><Icono id={PLAN_3.find(x => x.id === sitio.p.asignatura.id)?.icono ?? 's-ce'} /></span>
              <div>
                <h2 id="h-cont">{sitio.s.numero}. {sitio.s.titulo}</h2>
                <p>{sitio.p.asignatura.nombreCorto} · {sitio.a.numero}. {sitio.a.titulo}</p>
              </div>
            </div>
            {progresoSubtema > 0
              ? <div class="prog">
                  <div class="bar" role="progressbar" aria-label="Progreso del subtema" aria-valuenow={progresoSubtema} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${progresoSubtema}%` }} /></div>
                  <span>{progresoSubtema} %</span>
                </div>
              : <p class="cont-meta">{sitio.s.apartados.length} {sitio.s.apartados.length === 1 ? 'apartado' : 'apartados'} en este subtema</p>}
            <div class="actions">
              {(() => { const textoCont = modo === 'hecho' ? 'Practicar con juegos' : modo === 'continuar' ? 'Continuar el tema' : modo === 'siguiente' ? 'Empezar el apartado' : 'Empezar'; return (
                <a class="btn primary" href={modo === 'hecho' ? '/juegos' : `/teoria/${sitio.a.id}`} onClick={alPulsarEnlace} aria-label={`${textoCont}: ${sitio.a.numero}. ${sitio.a.titulo}`}>{textoCont}<Icono id="i-arrow" /></a>
              ); })()}
            </div>
          </section>
        )}

        <section class="card" id="misiones" aria-labelledby="h-mis">
          <h2 class="eyebrow" id="h-mis"><Icono id="i-sprout" />Misiones</h2>
          <span class="tag">Hoy</span>
          <ul class="missions">
            <li class={m.respondidasHoy >= 20 ? 'done-m' : ''}><span>Responde 20 preguntas</span><span class="count">{m.respondidasHoy >= 20 ? 'Hecha ✓' : `${m.respondidasHoy}/20`}</span>
              {m.respondidasHoy > 0 && m.respondidasHoy < 20 && <div class="bar" role="progressbar" aria-label="Responde 20 preguntas" aria-valuenow={m.respondidasHoy} aria-valuemin={0} aria-valuemax={20}><i style={{ width: `${m.respondidasHoy / 20 * 100}%` }} /></div>}</li>
            <li class={m.leidoHoy ? 'done-m' : ''}><span>Lee un apartado nuevo</span><span class="count">{m.leidoHoy ? 'Hecha ✓' : '0/1'}</span></li>
          </ul>
          {m.respondidasHoy >= 20 && m.leidoHoy && <p class="mis-ok">Misiones de hoy cumplidas</p>}
          <span class="tag">Esta semana</span>
          <ul class="missions">
            <li class={m.asignaturasSemana >= 3 ? 'done-m' : ''}><span>Estudia 3 asignaturas distintas</span><span class="count">{Math.min(m.asignaturasSemana, 3)}/3</span>
              {m.asignaturasSemana > 0 && m.asignaturasSemana < 3 && <div class="bar" role="progressbar" aria-label="Estudia 3 asignaturas distintas" aria-valuenow={m.asignaturasSemana} aria-valuemin={0} aria-valuemax={3}><i style={{ width: `${Math.min(m.asignaturasSemana, 3) / 3 * 100}%` }} /></div>}</li>
          </ul>
        </section>
      </div>

      <TarjetaAvisos />

      <div class="section-h">
        <h2>Mis asignaturas</h2>
        <p>3.º · 1.er semestre</p>
      </div>
      <div class="subjects">
        {PLAN_3.filter(a => a.semestre === 1).map(a => {
          const p = paquetes.find(x => x.asignatura.id === a.id);
          if (!p) return (
            <a class="subject" href={`/asignatura/${a.id}`} onClick={alPulsarEnlace} style={color(a.color)}>
              <span class="top-row"><span class="mono" aria-hidden="true"><Icono id={a.icono} /></span><h3>{a.nombre}</h3></span>
              <span class="empty">Sin apuntes todavía</span>
            </a>
          );
          const aps = apartadosDe(p);
          const prog = pct(aps.filter(x => leidos.has(x.id)).length / aps.length * 100);
          const conceptos = [...new Set(p.actividades.flatMap(x => x.conceptos))];
          return (
            <a class="subject" href={`/asignatura/${a.id}`} onClick={alPulsarEnlace} style={color(a.color)}>
              <span class="top-row"><span class="mono" aria-hidden="true"><Icono id={a.icono} /></span><h3>{a.nombre}</h3></span>
              <span class="meters"><Medidor etiqueta="Progreso" valor={prog} /><Medidor etiqueta="Dominio" valor={dominio(eventos, conceptos)} /></span>
            </a>
          );
        })}
      </div>
    </>
  );
}
