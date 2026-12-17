// «Tu semana» (propuestas 27, 29 y 40, versión suave): lo hecho en positivo, lo que conviene repasar,
// la racha semanal y el objetivo de días. Sin comparaciones ni cronómetros.
import './semana.css';
import type { Datos } from '../datos/useDatos.ts';
import { recargarDatos } from '../datos/useDatos.ts';
import { guardarAjuste } from '../datos/db.ts';
import { racha, resumenSemana } from '../estudio/semana.ts';
import { minutosSemana } from '../estudio/tiempo.ts';
import { alPulsarEnlace } from '../router.ts';
import { NavContexto } from '../ui/NavContexto.tsx';
import { Simulacros } from './Simulacros.tsx';
import { Enlazar } from './Enlazar.tsx';

export function Semana({ datos }: { datos: Datos }): preact.JSX.Element {
  const ahora = new Date();
  const hoy = (ahora.getDay() + 6) % 7;
  const r = resumenSemana(datos.paquetes, datos.eventos, ahora);
  const ra = racha(datos.eventos, ahora, datos.objetivo);
  const mins = minutosSemana(datos.eventos, ahora);
  const total = mins.reduce((a, b) => a + b, 0);
  const max = Math.max(...mins, 1);
  const pct = r.preguntas ? Math.round(r.aciertos / r.preguntas * 100) : null;
  const cambiar = (n: number) => { void guardarAjuste('objetivo-dias', n).then(recargarDatos); };
  const nada = r.dias === 0 && r.preguntas === 0;

  return (
    <div class="p-semana">
      <NavContexto href="/" texto="Inicio" />
      <h1 class="se-h1">Tu semana</h1>
      <p class="se-sub">{nada ? 'Esta semana aún no has estudiado. Cualquier rato cuenta.' : r.dias >= datos.objetivo ? '¡Objetivo de la semana cumplido!' : `Llevas ${r.dias} de ${datos.objetivo} días. Vas bien.`}</p>

      <section class="card se-bloque" aria-labelledby="se-tiempo">
        <h2 id="se-tiempo">Tiempo de estudio</h2>
        <p class="se-tiempo-total">{total >= 60 ? `${Math.floor(total / 60)} h ${total % 60}` : total} min</p>
        {total === 0
          ? <><p class="se-vacio">Aún no hay minutos esta semana. Se cuentan solos mientras estudias o juegas.</p><a class="btn soft" href="/estudiar" onClick={alPulsarEnlace}>Empezar a estudiar</a></>
          : <div class="se-barras" role="img" aria-label={`Minutos por día: lunes ${mins[0]}, martes ${mins[1]}, miércoles ${mins[2]}, jueves ${mins[3]}, viernes ${mins[4]}, sábado ${mins[5]}, domingo ${mins[6]}`}>
              {mins.map((m, i) => (
                <div class={`se-col${i === hoy ? ' hoy' : ''}`}>
                  <span class="se-barra-min">{m > 0 ? m : ''}</span>
                  <div class="se-pista"><div class={`se-barra${m > 0 ? '' : ' vacia'}`} style={{ '--h': m > 0 ? Math.max(m / max * 100, 4) : 0 }} /></div>
                  <span class="se-dia-label">{['L', 'M', 'X', 'J', 'V', 'S', 'D'][i]}</span>
                </div>
              ))}
            </div>
        }
      </section>

      <div class="se-cifras">
        <div class="card"><b>{r.dias}</b><small>{r.dias === 1 ? 'día' : 'días'} estudiando</small></div>
        <div class="card"><b>{r.apartados}</b><small>{r.apartados === 1 ? 'apartado leído' : 'apartados leídos'}</small></div>
        <div class="card"><b>{r.preguntas}</b><small>{r.preguntas === 1 ? 'pregunta' : 'preguntas'}</small></div>
        <div class="card"><b>{pct === null ? '—' : `${pct} %`}</b><small>aciertos</small></div>
      </div>

      <section class="card se-bloque" aria-labelledby="se-dom">
        <h2 id="se-dom">Lo que ya dominas</h2>
        {r.dominados.length
          ? <ul class="se-chips">{r.dominados.map(c => <li>{c.termino}</li>)}</ul>
          : <p class="se-nota">Cuando aciertes varias veces un concepto, aparecerá aquí.</p>}
      </section>

      <section class="card se-bloque" aria-labelledby="se-rep">
        <h2 id="se-rep">Conviene repasar</h2>
        {r.repasar.length
          ? <ul class="se-chips">{r.repasar.map(c => <li><a href={`/jugar?tipo=test&concepto=${c.id}&n=10`} onClick={alPulsarEnlace}>{c.termino}</a></li>)}</ul>
          : <p class="se-nota">Nada pendiente. Si fallas algo, lo verás aquí para practicarlo.</p>}
        <a class="btn primary se-btn" href="/repaso/10" onClick={alPulsarEnlace}>Repaso de 10 min</a>
      </section>

      <section class="card se-bloque" aria-labelledby="se-racha">
        <h2 id="se-racha">Racha</h2>
        {ra.semanas === 0 ? <p class="se-racha">Tu racha empieza la primera semana que estudies {datos.objetivo} días.</p> : <p class="se-racha"><b>{ra.semanas}</b> {ra.semanas === 1 ? 'semana' : 'semanas'} seguidas estudiando {datos.objetivo} días o más{ra.protegidas ? ` (${ra.protegidas} ${ra.protegidas === 1 ? 'semana perdonada' : 'semanas perdonadas'})` : ''}.</p>}
        <p class="se-nota">Si una semana no llegas, cada mes se perdona una sin romper la racha.</p>
        <div class="se-objetivo">
          <span id="se-obj">Días por semana</span>
          <div class="segmentos" role="group" aria-labelledby="se-obj">
            {[2, 3, 4, 5, 6].map(n => <button aria-pressed={datos.objetivo === n} onClick={() => cambiar(n)}>{n}</button>)}
          </div>
        </div>
        <div class="se-objetivo">
          <span id="se-desc">Días de descanso</span>
          <div class="se-dias" role="group" aria-labelledby="se-desc">
            {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d, i) => <button aria-pressed={datos.descanso.includes(i)} aria-label={['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'][i]}
              onClick={() => { void guardarAjuste('descanso-dias', datos.descanso.includes(i) ? datos.descanso.filter(x => x !== i) : [...datos.descanso, i].sort()).then(recargarDatos); }}>{d}</button>)}
          </div>
        </div>
      </section>
      <Simulacros datos={datos} />
      <Enlazar />
    </div>
  );
}
