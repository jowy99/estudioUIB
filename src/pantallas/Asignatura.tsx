// Pantalla de una asignatura (diseño aprobado: prototipos/fase1/asignatura.html).
import { alPulsarEnlace } from '../router.ts';
import './asignatura.css';
import { useState } from 'preact/hooks';
import type { Paquete, Subtema } from '../contenido/esquema.ts';
import { PLAN_3 } from '../contenido/plan.ts';
import type { Datos } from '../datos/useDatos.ts';
import { apartadosLeidos, dominio, marcadorPorConcepto } from '../datos/eventos.ts';
import { ultimoApartado } from '../estudio/resumen.ts';
import { dominioConceptos, dominioDe } from '../estudio/dominio.ts';
import { Icono } from '../ui/Iconos.tsx';
import { Estado } from '../ui/Estado.tsx';
import { NavContexto } from '../ui/NavContexto.tsx';
import { ArteSinApuntes } from '../ui/ArteSinApuntes.tsx';
import { dibujoDe } from './dibujos.ts';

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
  if (base === 'Apunts_Biologia_Brot') return 'Apunts de biologia';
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

  if (!plan && !p) return <Estado tipo="404" titulo="Esta asignatura no existe" texto="Puede que el enlace sea antiguo. Tus asignaturas están en Estudiar." acciones={[{ texto: 'Ver asignaturas', href: '/estudiar', principal: true }]} />;

  const color = p?.asignatura.color ?? plan!.color;
  const nombre = p?.asignatura.nombre ?? plan!.nombre;
  const icono = plan?.icono ?? 's-ce';
  const estilo = { '--c': color.claro, '--cd': color.oscuro } as Record<string, string>;
  const meta = p ? `${p.asignatura.curso}.º · ${p.asignatura.semestre === 1 ? '1.er' : '2.º'} semestre · ${p.asignatura.creditos} ECTS` : `3.º · ${plan!.semestre === 1 ? '1.er' : '2.º'} semestre`;

  if (!p) return (
    <div class="p-asignatura" style={estilo}>
      <NavContexto href="/" texto="Inicio" />
      <section class="card hero" aria-labelledby="s-title">
        <div class="hero-top">
          <span class="mono" aria-hidden="true"><Icono id={icono} /></span>
          <div style={{ minWidth: 0 }}><h1 id="s-title">{nombre}</h1><p class="meta">{meta}</p></div>
        </div>
        <ArteSinApuntes id={id} />
        <p class="meta" style={{ marginTop: 16 }}>Todavía no hay apuntes de esta asignatura. Cuando se añadan, aparecerán aquí sus temas, juegos y exámenes.</p>
        <a class="btn soft" style={{ marginTop: 16 }} href="/estudiar" onClick={alPulsarEnlace}>Ver otras asignaturas</a>
      </section>
    </div>
  );

  const leidos = apartadosLeidos(eventos);
  const todos = p.temas.flatMap(t => t.subtemas.flatMap(s => s.apartados));
  const idsTodos = new Set(todos.map(a => a.id));
  const progreso = todos.length ? pct(todos.filter(a => leidos.has(a.id)).length / todos.length * 100) : 0;
  const dom = dominio(eventos, conceptosDe(p, idsTodos));
  const ultimo = ultimoApartado(eventos);
  // Abierto: el que elija la persona; si no, el del último apartado leído; si no, el primero con apuntes
  const temaDeUltimo = p.temas.find(t => t.subtemas.some(s => s.apartados.some(a => a.id === ultimo)));
  const abierto = temaId === '' ? null : p.temas.find(t => t.id === temaId) ?? temaDeUltimo ?? p.temas.find(t => t.subtemas.length > 0) ?? null;
  const tema = abierto ?? undefined;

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
  const conTest = new Set(p!.actividades.filter(a => a.tipo === 'test' && a.estado !== 'borrador').flatMap(a => a.conceptos ?? []));

  const tesela = (s: Subtema, i: number) => {
    const hechos = s.apartados.filter(a => leidos.has(a.id)).length;
    const leido = hechos === s.apartados.length;
    const ahora = !leido && (s.apartados.some(a => a.id === ultimo) || hechos > 0);
    const siguiente = s.apartados.find(a => !leidos.has(a.id)) ?? s.apartados[0];
    const v = pct(hechos / s.apartados.length * 100);
    const dibujo = dibujoDe(p!.asignatura.id, s.id, i);
    return (
      <li key={s.id}>
        <a class={`tile${leido ? ' read' : ahora ? ' now' : ''}`} href={`/teoria/${siguiente?.id ?? ''}`} onClick={e => { if (eligiendo) { e.preventDefault(); alternar(s.id); } else alPulsarEnlace(e); }}>
          <span class="no">{s.numero}</span>
          {dibujo && <svg class="deco" aria-hidden="true"><use href={`#${dibujo}`} /></svg>}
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
      <NavContexto href="/" texto="Inicio" />
      <section class="card hero" aria-labelledby="s-title">
        <div class="hero-top">
          <span class="mono" aria-hidden="true"><Icono id={icono} /></span>
          <div style={{ minWidth: 0 }}><h1 id="s-title">{nombre}</h1><p class="meta">{meta}</p></div>
        </div>
        {p.asignatura.id === 'ef' && (
          <svg class="art" viewBox="0 0 258 212" preserveAspectRatio="xMaxYMid meet" aria-hidden="true">
            <g fill="none" stroke="var(--cx)" stroke-linecap="round" stroke-linejoin="round">
              <path stroke-width="30" d="M150 70l-24 48" />
              <path stroke-width="21" d="M126 118l48 16-12 46M126 118l-34 26-46-4M147 74l34 28 36-18M147 74l-40 4-20 32" />
              <path stroke-width="7" d="M8 196h224M20 62h54M4 94h58M24 164h30" />
            </g>
            <circle cx="176" cy="30" r="23" fill="var(--cx)" />
          </svg>
        )}
        {p.asignatura.id === 'ce1' && (
          <svg class="art" viewBox="0 0 258 212" preserveAspectRatio="xMaxYMid meet" aria-hidden="true">
            <g fill="none" stroke="var(--cx)" stroke-linecap="round" stroke-linejoin="round">
              <path stroke-width="30" d="M110 34l46 62" />
              <path stroke-width="12" d="M92 16l26 0" />
              <path stroke-width="21" d="M174 70c42 30 40 96-14 120M84 192h140" />
              <path stroke-width="12" d="M84 138h90" />
              <circle cx="128" cy="116" r="6" stroke-width="7" />
            </g>
          </svg>
        )}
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
          <ul class="temas">
            {p.temas.map(t => {
              const aps = t.subtemas.flatMap(s => s.apartados);
              const v = aps.length ? pct(aps.filter(a => leidos.has(a.id)).length / aps.length * 100) : 0;
              const esAbierto = t.id === tema?.id;
              return (
                <li class={`tema${esAbierto ? ' abierto' : ''}`} key={t.id}>
                  <button type="button" class="tema-fila" aria-expanded={esAbierto} aria-controls={`tc-${t.id}`}
                    onClick={() => { setTemaId(esAbierto ? '' : t.id); setElegidos(new Set()); }}>
                    <span class="n">{t.numero}</span>
                    <span class="tema-t"><b>{t.titulo}</b>
                      {aps.length
                        ? <span class="tema-prog"><span class="bar" aria-hidden="true"><i style={{ width: `${v}%` }} /></span>{v} %</span>
                        : <small>Sin apuntes todavía</small>}
                    </span>
                    <svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
                  </button>
                  {esAbierto && (
                    <div class="tema-cuerpo" id={`tc-${t.id}`}>
                      {subs.length > 0 && <label class="pick-all"><input type="checkbox" class="pick-topic"
                        checked={subs.every(s => elegidos.has(s.id))}
                        indeterminate={subs.some(s => elegidos.has(s.id)) && !subs.every(s => elegidos.has(s.id))}
                        onChange={e => setElegidos(e.currentTarget.checked ? new Set(subs.map(s => s.id)) : new Set())} />Todo el tema</label>}
                      {subs.length > 0 && <div class="tema-vistas">
                        <a href={`/esquema/${t.id}?desde=asignatura`} onClick={alPulsarEnlace}>Esquema</a>
                        <a href={`/esquema/${t.id}?vista=mapa&desde=asignatura`} onClick={alPulsarEnlace}>Mapa conceptual</a>
                      </div>}
                      {subs.length
                        ? <ul class="tiles">{subs.map((s, i) => tesela(s, i))}</ul>
                        : <p class="vacio-tema">Este tema todavía no tiene apuntes.</p>}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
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

      <section class="card dm" aria-labelledby="h-dm">
        <h2 id="h-dm">Lo que dominas</h2>
        <div class="dm-leyenda">
          <span><i style={{ background: 'var(--ok)' }} aria-hidden="true"></i>Dominas</span>
          <span><i style={{ background: '#e0a100' }} aria-hidden="true"></i>A medias</span>
          <span><i style={{ background: 'var(--aviso)' }} aria-hidden="true"></i>Flojo</span>
          <span><i style={{ border: '1.5px solid var(--line)', background: 'transparent' }} aria-hidden="true"></i>Sin practicar</span>
        </div>
        {p.temas.map(t => {
          const map = dominioConceptos(eventos);
          const porSubtema = new Map<string, (typeof t.subtemas)[number]>();
          const fichas: { id: string; termino: string; d: ReturnType<typeof dominioDe> }[] = [];
          for (const s of t.subtemas) for (const a of s.apartados) for (const c of conceptosDe(p, new Set([a.id]))) {
            const info = p.conceptos.find(k => k.id === c);
            if (info && !porSubtema.has(c)) {
              const d = dominioDe(map, c);
              fichas.push({ id: c, termino: info.termino, d });
              porSubtema.set(c, s);
            }
          }
          const agrupadas = new Map<string, typeof fichas>();
          for (const f of fichas) {
            const s = porSubtema.get(f.id);
            const key = s?.id ?? 'sin-subtema';
            if (!agrupadas.has(key)) agrupadas.set(key, []);
            agrupadas.get(key)!.push(f);
          }
          const flojos = fichas.filter(f => f.d.estado === 'flojo');
          return (
            <div class="dm-tema" key={t.id}>
              <strong>{t.titulo}</strong>
              {[...agrupadas.entries()].sort(([x], [y]) => t.subtemas.findIndex(s => s.id === x) - t.subtemas.findIndex(s => s.id === y)).map(([sid, f], i) => {
                const s = t.subtemas.find(sub => sub.id === sid);
                const nDomina = f.filter(fc => fc.d.estado === 'domina').length;
                return (
                  <details class="dm-sub" open={i === 0}>
                    <summary><b>{s?.numero}. {s?.titulo}</b><small>{nDomina}/{f.length} dominadas</small></summary>
                    <div class="dm-rejilla">
                      {f.map(fc => (
                        conTest.has(fc.id)
                          ? <a class={`dm-ficha ${fc.d.estado}`} href={`/jugar?tipo=test&concepto=${fc.id}`} onClick={alPulsarEnlace} title={`${fc.termino} · ${fc.d.aciertos} de ${fc.d.total} aciertos`} key={fc.id}>{fc.termino}</a>
                          : <span class={`dm-ficha ${fc.d.estado}`} title={`${fc.termino} · sin preguntas de test todavía`} key={fc.id}>{fc.termino}</span>
                      ))}
                    </div>
                  </details>
                );
              })}
              {flojos.length > 0 && (
                <a class="btn primary dm-flojos" href={`/jugar?tipo=relaciona&temas=${t.id}`} onClick={alPulsarEnlace}>Practicar los flojos ({flojos.length})</a>
              )}
            </div>
          );
        })}
      </section>

      <div class="card selbar" role="region" aria-label="Selección">
        <output aria-live="polite">{nElegidos} {nElegidos === 1 ? 'apartado' : 'apartados'}</output>
        <button class="btn primary" disabled title="Disponible cuando estén los modos de estudio">Estudiar selección</button>
      </div>
    </div>
  );
}
