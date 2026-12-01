// «Tu semana» (propuestas 27, 29 y 40, versión suave): lo hecho en positivo, lo que conviene repasar,
// la racha semanal y el objetivo de días. Sin comparaciones ni cronómetros.
import './semana.css';
import type { Datos } from '../datos/useDatos.ts';
import { recargarDatos } from '../datos/useDatos.ts';
import { guardarAjuste } from '../datos/db.ts';
import { racha, resumenSemana } from '../estudio/semana.ts';
import { minutosSemana } from '../estudio/tiempo.ts';
import { alPulsarEnlace } from '../router.ts';
import { Icono } from '../ui/Iconos.tsx';
import { useEffect, useState } from 'preact/hooks';
import { estadoSync, sincronizar } from '../datos/sincronizar.ts';

/** Estado de la sincronización con el resto de tus dispositivos (propuesta 38). */
function EstadoSincronizacion() {
  const [e, setE] = useState(estadoSync());
  useEffect(() => { const f = () => setE(estadoSync()); addEventListener('brot-sync', f); return () => removeEventListener('brot-sync', f); }, []);
  const hora = e.ultima ? new Date(e.ultima).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }) : null;
  const texto = e.estado === 'sincronizando' ? 'Sincronizando…' : e.estado === 'al-dia' ? `Tus dispositivos están al día${hora ? ` (${hora})` : ''}.`
    : e.estado === 'sin-conexion' ? 'Sin conexión: se guardará todo y se enviará al volver la conexión.' : e.estado === 'error' ? 'No se ha podido sincronizar. Lo reintentaremos solos.' : 'Aún no se ha sincronizado.';
  return <p class="se-sync" role="status"><span class={`se-punto ${e.estado}`} aria-hidden="true" />{texto}{(e.estado === 'error' || e.estado === 'sin-conexion') && <button class="se-reintentar" onClick={() => void sincronizar(recargarDatos)}>Reintentar</button>}</p>;
}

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
      <a class="volver" href="/" onClick={alPulsarEnlace}><Icono id="i-arrow" />Inicio</a>
      <h1 class="se-h1">Tu semana</h1>
      <p class="se-sub">{nada ? 'Esta semana aún no has estudiado. Cualquier rato cuenta.' : r.dias >= datos.objetivo ? '¡Objetivo de la semana cumplido!' : `Llevas ${r.dias} de ${datos.objetivo} días. Vas bien.`}</p>

      <section class="card se-bloque" aria-labelledby="se-tiempo">
        <h2 id="se-tiempo">Tiempo de estudio</h2>
        <p class="se-tiempo-total">{total >= 60 ? `${Math.floor(total / 60)} h ${total % 60}` : total} min</p>
        {total === 0
          ? <p class="se-vacio">Aún no hay minutos esta semana. Se cuentan solos mientras estudias o juegas.</p>
          : <div class="se-barras" role="img" aria-label={`Minutos por día: lunes ${mins[0]}, martes ${mins[1]}, miércoles ${mins[2]}, jueves ${mins[3]}, viernes ${mins[4]}, sábado ${mins[5]}, domingo ${mins[6]}`}>
              {mins.map((m, i) => (
                <div class={`se-barra${i === hoy ? ' hoy' : ''}`} style={{ '--h': m > 0 ? Math.max(m / max * 100, 4) : 0 }}>
                  {m > 0 && <span class="se-barra-min">{m}</span>}
                  <span class="se-dia-label" style={{ display: 'block', textAlign: 'center', fontSize: '12px', color: 'var(--muted)', marginTop: '4px' }}>{['L', 'M', 'X', 'J', 'V', 'S', 'D'][i]}</span>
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
      <EstadoSincronizacion />
    </div>
  );
}
