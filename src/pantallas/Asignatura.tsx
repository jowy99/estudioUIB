// Pantalla de una asignatura (diseño aprobado: prototipos/fase1/asignatura.html).
import './asignatura.css';
import { useState } from 'preact/hooks';
import type { Paquete, Subtema } from '../contenido/esquema.ts';
import { PLAN_3 } from '../contenido/plan.ts';
import type { Datos } from '../datos/useDatos.ts';
import { apartadosLeidos, dominio, marcadorPorConcepto } from '../datos/eventos.ts';
import { ultimoApartado } from '../estudio/resumen.ts';
import { alPulsarEnlace } from '../router.ts';
import { Icono } from '../ui/Iconos.tsx';

const pct = (n: number) => Math.round(n);
const conceptosDe = (p: Paquete, apartados: Set<string>) =>
  [...new Set(p.actividades.filter(a => apartados.has(a.apartado) && a.estado === 'aprobado').flatMap(a => a.conceptos))];

function Anillo({ valor, nombre, detalle }: { valor: number; nombre: string; detalle: string }) {
  return (
    <div class="stat"><span class="ring" style={{ '--v': valor }} role="img" aria-label={`${nombre} ${valor} %`}><b>{valor}</b></span>
      <span><strong>{nombre}</strong>{detalle}</span></div>
  );
}

/** «fuentes/22123/T4_Els_grans_grups_d_organismes_CA.md» → «Tema 4 · Els grans grups d organismes» */
function nombreFuente(f: string) {
  const base = f.replace(/^.*\//, '').replace(/\.(md|pdf)$/i, '').replace(/_(CA|ES|EN)$/, '');
  const m = /^T(\d+)_(.*)$/.exec(base);
  return m ? `Tema ${m[1]} · ${m[2]!.replaceAll('_', ' ').replace(/ d /g, ' d\u2019').replace(/ l /g, ' l\u2019')}` : base.replaceAll('_', ' ');
}

export function Asignatura({ datos, id }: { datos: Datos; id: string }) {
  const { paquetes, eventos } = datos;
  const plan = PLAN_3.find(a => a.id === id);
  const p = paquetes.find(x => x.asignatura.id === id);
  const [temaId, setTemaId] = useState<string | null>(null);
  const [eligiendo, setEligiendo] = useState(false);
  const [elegidos, setElegidos] = useState<Set<string>>(new Set());

  if (!plan && !p) return <><h1 style={{ font: '700 32px var(--display)' }}>Asignatura no encontrada</h1>
    <a class="btn" href="/" onClick={alPulsarEnlace}>Volver al inicio</a></>;

  const color = p?.asignatura.color ?? plan!.color;
  const nombre = p?.asignatura.nombre ?? plan!.nombre;
  const icono = plan?.icono ?? 's-ce';
  const estilo = { '--c': color.claro, '--cd': color.oscuro } as Record<string, string>;
  const meta = p ? `${p.asignatura.curso}.º · ${p.asignatura.semestre === 1 ? '1.er' : '2.º'} semestre · ${p.asignatura.creditos} ECTS` : `3.º · ${plan!.semestre === 1 ? '1.er' : '2.º'} semestre`;

  if (!p) return (
    <div class="p-asignatura" style={estilo}>
      <a class="back" href="/" onClick={alPulsarEnlace}><Icono id="i-arrow" />Inicio</a>
      <section class="card hero" aria-labelledby="s-title">
        <div class="hero-top">
          <span class="mono" aria-hidden="true"><Icono id={icono} /></span>
          <div style={{ minWidth: 0 }}><h1 id="s-title">{nombre}</h1><p class="meta">{meta}</p></div>
        </div>
        <p class="meta" style={{ marginTop: 16 }}>Todavía no hay apuntes de esta asignatura. Cuando se añadan, aparecerán aquí sus temas, juegos y exámenes.</p>
      </section>
    </div>
  );

  const leidos = apartadosLeidos(eventos);
  const todos = p.temas.flatMap(t => t.subtemas.flatMap(s => s.apartados));
  const idsTodos = new Set(todos.map(a => a.id));
  const progreso = todos.length ? pct(todos.filter(a => leidos.has(a.id)).length / todos.length * 100) : 0;
  const dom = dominio(eventos, conceptosDe(p, idsTodos));
  const tema = p.temas.find(t => t.id === temaId) ?? p.temas[0];
  const ultimo = ultimoApartado(eventos);

  // Conceptos con más fallos que aciertos en esta asignatura
  const marcas = marcadorPorConcepto(eventos);
  const debiles = conceptosDe(p, idsTodos)
    .map(c => ({ c, m: marcas.get(c) }))
    .filter(x => x.m && x.m.fallos > x.m.aciertos)
    .sort((a, b) => b.m!.fallos - a.m!.fallos).slice(0, 4)
    .map(x => ({ termino: p.conceptos.find(k => k.id === x.c)?.termino ?? x.c, fallos: x.m!.fallos }));

  const subs = tema?.subtemas ?? [];
  const alternar = (sid: string) => setElegidos(prev => { const n = new Set(prev); if (n.has(sid)) n.delete(sid); else n.add(sid); return n; });
  const nElegidos = subs.filter(s => elegidos.has(s.id)).reduce((n, s) => n + s.apartados.length, 0);

  // ¿Ha respondido alguna pregunta de este subtema?
  const respondidas = new Set(eventos.filter(e => e.tipo === 'respuesta').map(e => String((e.datos as { actividad?: string }).actividad)));
  const practicado = (s: Subtema) => p!.actividades.some(x => respondidas.has(x.id) && s.apartados.some(a => a.id === x.apartado));

  const tesela = (s: Subtema, i: number) => {
    const hechos = s.apartados.filter(a => leidos.has(a.id)).length;
    const leido = hechos === s.apartados.length;
    const ahora = !leido && (s.apartados.some(a => a.id === ultimo) || hechos > 0);
    const siguiente = s.apartados.find(a => !leidos.has(a.id)) ?? s.apartados[0];
    const v = pct(hechos / s.apartados.length * 100);
    return (
      <li key={s.id}>
        <a class={`tile${leido ? ' read' : ahora ? ' now' : ''}`} href={`/teoria/${siguiente?.id ?? ''}`} onClick={e => { if (eligiendo) { e.preventDefault(); alternar(s.id); } else alPulsarEnlace(e); }}>
          <span class="no">{s.numero}</span>
          <svg class="deco" aria-hidden="true"><use href={`#d-${i % 7}`} /></svg>
          <span class="name">{s.titulo}</span>
          {ahora && <span class="bar" role="progressbar" aria-label="Leído" aria-valuenow={v} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${v}%` }} /></span>}
          <span class="foot">
            {leido ? <><span>{practicado(s) ? <>Dominio <b>{dominio(eventos, conceptosDe(p!, new Set(s.apartados.map(a => a.id))))} %</b></> : 'Leído'}</span>
                <span class="check" aria-label="Leído"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></span></>
              : ahora ? <><span><b>{v} %</b> leído</span><span class="seguir">Seguir<Icono id="i-arrow" /></span></>
              : 'Sin empezar'}
          </span>
        </a>
        <label class="pick"><input type="checkbox" class="sel-check-box" checked={elegidos.has(s.id)} onChange={() => alternar(s.id)} aria-label={`${s.numero}. ${s.titulo}`} /></label>
      </li>
    );
  };

  return (
    <div class={`p-asignatura${eligiendo ? ' sel-mode' : ''}`} style={estilo}>
      <a class="back" href="/" onClick={alPulsarEnlace}><Icono id="i-arrow" />Inicio</a>
      <section class="card hero" aria-labelledby="s-title">
        <div class="hero-top">
          <span class="mono" aria-hidden="true"><Icono id={icono} /></span>
          <div style={{ minWidth: 0 }}><h1 id="s-title">{nombre}</h1><p class="meta">{meta}</p></div>
        </div>
        <div class="hero-stats">
          <Anillo valor={progreso} nombre="Progreso" detalle="lo que has recorrido" />
          <Anillo valor={dom} nombre="Dominio" detalle="lo que ya sabes" />
        </div>
        <div class="actions">
          <a class="btn primary" href={`/teoria/${(todos.find(a => !leidos.has(a.id)) ?? todos[0])?.id ?? ''}`} onClick={alPulsarEnlace}>
            {progreso ? 'Seguir con la asignatura' : 'Empezar la asignatura'}<Icono id="i-arrow" /></a>
        </div>
      </section>

      <div class="layout">
        <section aria-labelledby="h-temas">
          <div class="section-h">
            <h2 id="h-temas">Temas</h2>
            <button class="chip sel-toggle" aria-pressed={eligiendo} onClick={() => { setEligiendo(!eligiendo); setElegidos(new Set()); }}>
              <span>{eligiendo ? 'Cancelar' : 'Elegir varios'}</span></button>
          </div>
          {p.temas.length > 1 && (
            <nav class="tema-tabs" aria-label="Temas de la asignatura">
              {p.temas.map(t => <a href="#" aria-current={t.id === tema?.id ? 'true' : undefined}
                onClick={e => { e.preventDefault(); setTemaId(t.id); setElegidos(new Set()); }}><span class="n">{t.numero}</span>{t.titulo}</a>)}
            </nav>
          )}
          {tema && (
            <div class="tema-head">
              <h3>{p.temas.length > 1 ? tema.titulo : `Tema ${tema.numero}. ${tema.titulo}`}</h3>
              <label class="pick-all"><input type="checkbox" class="pick-topic"
                checked={subs.length > 0 && subs.every(s => elegidos.has(s.id))}
                indeterminate={subs.some(s => elegidos.has(s.id)) && !subs.every(s => elegidos.has(s.id))}
                onChange={e => setElegidos(e.currentTarget.checked ? new Set(subs.map(s => s.id)) : new Set())} />Todo el tema</label>
            </div>
          )}
          {subs.length
            ? <ul class="tiles">{subs.map((s, i) => tesela(s, i))}</ul>
            : <p class="card vacio-tema">Este tema todavía no tiene apuntes.</p>}
        </section>

        <aside class="side" aria-label="Resumen de la asignatura">
          <section class="card" aria-labelledby="h-res">
            <h2 id="h-res">Se te resisten</h2>
            {debiles.length
              ? <ul class="weak">{debiles.map(d => <li>{d.termino} <small>×{d.fallos}</small></li>)}</ul>
              : <p class="meta" style={{ marginTop: 8 }}>Aún nada. Los conceptos que falles a menudo aparecerán aquí.</p>}
          </section>
          {p.generado.fuentes.length > 0 && <section class="card" aria-labelledby="h-docs">
            <h2 id="h-docs">Fuentes de los apuntes</h2>
            <ul class="files">{p.generado.fuentes.map(f => <li><span class="ficon" aria-hidden="true">{/\.pdf$/i.test(f) ? 'PDF' : 'MD'}</span><span>{nombreFuente(f)}</span></li>)}</ul>
          </section>}
        </aside>
      </div>

      <div class="card selbar" role="region" aria-label="Selección">
        <output aria-live="polite">{nElegidos} {nElegidos === 1 ? 'apartado' : 'apartados'}</output>
        <button class="btn primary" disabled title="Disponible cuando estén los modos de estudio">Estudiar selección</button>
      </div>
    </div>
  );
}
