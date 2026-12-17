// Pantalla de teoría de un apartado (diseño aprobado: prototipos/fase1/teoria.html).
import './teoria.css';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Actividad, Apartado, Bloque, Concepto, Paquete } from '../contenido/esquema.ts';
import { trocear } from '../contenido/markdown.ts';
import type { Datos } from '../datos/useDatos.ts';
import { registrar } from '../datos/db.ts';
import { BarraSeleccion, TusNotas, useMarcas } from './TeoriaMarcas.tsx';
import { copiar, preguntaApartado } from '../estudio/claude.ts';
import { apartadosLeidos } from '../datos/eventos.ts';
import { alPulsarEnlace } from '../router.ts';
import { pasajePlano } from '../estudio/porque.ts';
import { avisar } from '../ui/Toast.tsx';
import { Icono } from '../ui/Iconos.tsx';
import { NavContexto } from '../ui/NavContexto.tsx';
import { Diagrama } from '../ui/Diagrama.tsx';
import { Tarjetas } from '../ui/Tarjetas.tsx';
import { Estado } from '../ui/Estado.tsx';
import { Md as MdPlano } from '../ui/Md.tsx';
import type { Diagrama as DatosDiagrama } from '../contenido/esquema.ts';
import { Idea } from '../ui/TablaMd.tsx';

type Abrir = (id: string, el: HTMLElement) => void;
const TAMANOS = ['17px', '21px'];
const NOMBRES_TAMANO = ['normal', 'grande'];

/** Estado del modo concentración: vive fuera del componente porque cada cambio de tema vuelve a montar la página. */
const sesion = { conc: false, foco: false, seg: 25 * 60, pausado: false, fase: 'estudio' as 'estudio' | 'descanso' };

function Md({ md, glosario }: { md: string; glosario: Abrir }) {
  return <>{trocear(md).map(t => {
    let el: preact.ComponentChild = t.texto;
    if (t.concepto) { const id = t.concepto; el = <span class="term" role="button" tabIndex={0} data-concepto={id} onClick={e => glosario(id, e.currentTarget)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); glosario(id, e.currentTarget); } }}>{t.texto}</span>; }
    if (t.url) el = <a href={t.url} target="_blank" rel="noopener noreferrer">{t.texto}</a>;
    if (t.cursiva) el = <em>{el}</em>;
    if (t.negrita) el = <strong>{el}</strong>;
    return el;
  })}</>;
}

const Bombilla = () => <svg viewBox="0 0 24 24"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.4 1 1.1 1 1.8V16h5v-.3c0-.7.4-1.4 1-1.8A6 6 0 0 0 12 3z" /></svg>;
const Aviso = () => <svg viewBox="0 0 24 24"><path d="M12 3 2.5 20h19zM12 9.5v5M12 17.5v.5" /></svg>;
const Aula = () => <svg viewBox="0 0 24 24"><path d="M4 19V8l8-4 8 4v11M9 19v-6h6v6" /></svg>;

function Tabla({ b, g }: { b: Extract<Bloque, { tipo: 'tabla' }>; g: Abrir }) {
  const [ocultas, setOcultas] = useState(false);
  const [vistas, setVistas] = useState<Set<string>>(new Set());
  const ver = (k: string) => setVistas(v => new Set(v).add(k));
  return (
    <div class={`cmp-wrap${b.plano ? ' plano' : ''}${ocultas ? ' hide-answers' : ''}`}>
      {!b.plano && (<div class="cmp-head"><h3>{b.titulo}</h3>
        <button class="small-btn" aria-pressed={ocultas} onClick={() => { setOcultas(!ocultas); setVistas(new Set()); }}>{ocultas ? 'Mostrar respuestas' : 'Ocultar respuestas'}</button></div>)}
      <div style={{ overflowX: 'auto' }}>
        <table class={`compare${b.columnas.length >= 2 ? ' fichas' : ''}`}>
          <thead><tr><th scope="col">{b.esquina ?? ''}</th>{b.columnas.map(c => <th scope="col"><Md md={c} glosario={g} /></th>)}</tr></thead>
          <tbody>{b.filas.map((f, i) => <tr><th scope="row"><Md md={f.cabecera} glosario={g} /></th>
            {f.celdas.map((c, j) => { const k = `${i}-${j}`; return <td class={vistas.has(k) ? 'shown' : ''} onClick={() => ocultas && ver(k)}>{b.columnas.length >= 2 ? <span class="et" aria-hidden="true"><Md md={b.columnas[j]!} glosario={g} /></span> : null}<Md md={c} glosario={g} /></td>; })}</tr>)}</tbody>
        </table>
      </div>
    </div>
  );
}

function Bloques({ bloques, g, ds }: { bloques: Bloque[]; g: Abrir; ds: DatosDiagrama[] }) {
  return <>{bloques.map(b => {
    switch (b.tipo) {
      case 'texto': return b.sencillo
        ? <><p class="full"><Md md={b.md} glosario={g} /></p><p class="simple"><Md md={b.sencillo} glosario={g} /></p></>
        : <p><Md md={b.md} glosario={g} /></p>;
      case 'idea': return <div class="callout idea"><h3><Bombilla />Idea clave</h3><p><Md md={b.md} glosario={g} /></p></div>;
      case 'error': return <div class="callout warn"><h3><Aviso />Error frecuente</h3><p><Md md={b.md} glosario={g} /></p></div>;
      case 'aula': return <div class="callout class"><h3><Aula />En el aula {b.origen !== 'original' && <span class="src amp">Ampliación</span>}</h3><p><Md md={b.md} glosario={g} /></p></div>;
      case 'tabla': return <Tabla b={b} g={g} />;
      case 'desplegable': return <details class="more"><summary>{b.titulo} <svg class="i chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg></summary><div class="body"><p><Md md={b.md} glosario={g} /></p></div></details>;
      case 'contraste': return <details class="more" open><summary>{b.titulo} <svg class="i chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg></summary>
        <div class="body"><div class="vs"><div><b>{b.a.titulo}</b><Md md={b.a.md} glosario={g} /></div><div><b>{b.b.titulo}</b><Md md={b.b.md} glosario={g} /></div></div></div></details>;
      case 'lista': { const items = b.items.map(i => <li><Md md={i} glosario={g} /></li>); return b.ordenada ? <ol>{items}</ol> : <ul>{items}</ul>; }
      case 'diagrama': { const d = ds.find(x => x.id === b.diagrama); return d ? <Diagrama key={d.id} d={d} md={t => <Md md={t} glosario={g} />} /> : null; }
      case 'esquema': return <pre class="esquema">{b.texto}</pre>;
      case 'imagen': return <figure><img src={b.src} alt={b.alt} loading="lazy" />{b.pie && <figcaption><Md md={b.pie} glosario={g} /></figcaption>}</figure>;
    }
  })}</>;
}

/** Orden estable de opciones (que la correcta no salga siempre la primera). */
function barajar<T>(xs: T[], semilla: string): T[] {
  let h = 0; for (const c of semilla) h = (h * 31 + c.charCodeAt(0)) | 0;
  return xs.map((x, i) => ({ x, k: Math.sin(h + i) })).sort((a, b) => a.k - b.k).map(o => o.x);
}

function Comprobar({ a, g }: { a: Extract<Actividad, { tipo: 'test' }>; g: Abrir }) {
  const [elegida, setElegida] = useState<string | null>(null);
  const opciones = barajar([a.correcta, ...a.distractores], a.id);
  const responder = (o: string) => {
    if (elegida) return;
    setElegida(o);
    void registrar('respuesta', { actividad: a.id, conceptos: a.conceptos, acierto: o === a.correcta });
  };
  return (
    <section class="card check-q" aria-labelledby={`q-${a.id}`}>
      <p class="eyebrow">Comprueba el apartado · 1 pregunta</p>
      <h2 id={`q-${a.id}`}><Md md={a.pregunta} glosario={g} /></h2>
      <div class="opts">{opciones.map((o, i) => (
        <button class={`opt${elegida && o === a.correcta ? ' right' : elegida === o ? ' wrong' : ''}`} disabled={!!elegida && o !== elegida && o !== a.correcta} onClick={() => responder(o)}>
          <span class="k">{'ABCDEF'[i]}</span><Md md={o} glosario={g} /></button>))}</div>
      <div class={`feedback${elegida ? ' show' : ''}`} role="status">
        {elegida && <><b>{elegida === a.correcta ? '¡Correcto! ' : 'No es esta. '}</b><Md md={a.explicacion} glosario={g} /></>}
      </div>
    </section>
  );
}

function localizar(paquetes: Paquete[], id: string) {
  for (const p of paquetes) for (const t of p.temas) {
    const lista = t.subtemas.flatMap(s => s.apartados.map(a => ({ s, a })));
    const i = lista.findIndex(x => x.a.id === id);
    if (i >= 0) return { p, t, ...lista[i]!, antes: lista[i - 1]?.a, despues: lista[i + 1]?.a };
  }
  return null;
}

const palabras = (bs: Bloque[]) => JSON.stringify(bs).split(/\s+/).length;
const ORIGEN = { original: 'De tus apuntes', ampliacion: 'Ampliación', editado: 'Editado' } as const;

export function Teoria({ datos, apartado }: { datos: Datos; apartado: string }) {
  const q = new URLSearchParams(location.search);
  const resaltar = q.get('resaltar') ?? '';
  const volver = q.get('volver');
  const urlVolver = volver && volver.startsWith('/') && !volver.startsWith('//') ? volver : null;
  const sitio = localizar(datos.paquetes, apartado);
  const [registro, setRegistro] = useState<'coloquial' | 'tecnico'>(() => {
    try { return localStorage.getItem('brot-registro') === 'tecnico' ? 'tecnico' : 'coloquial'; } catch { return 'coloquial'; }
  });
  const tieneSencillo = !!sitio?.a.bloques.some(b => b.tipo === 'texto' && b.sencillo);
  const sencillo = registro === 'coloquial' && tieneSencillo;
  const [sinFragmento, setSinFragmento] = useState(false);
  const [foco, setFoco] = useState(sesion.foco);
  const [tam, setTam] = useState(() => {
    try { return Number(localStorage.getItem('tam-letra') ?? 0) >= 1 ? 1 : 0; } catch { return 0; }
  });
  const [avance, setAvance] = useState(0);
  const [retomar, setRetomar] = useState<number | null>(null);
  const [mostrarArriba, setMostrarArriba] = useState(false);
  const artRef = useRef<HTMLElement>(null);
  const reducedMotion = typeof window !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [glosa, setGlosa] = useState<{ c: Concepto; x: number; y: number } | null>(null);
  const fin = useRef<HTMLElement>(null);
  const indice = useRef<HTMLDialogElement>(null);
  const [indiceAbierto, setIndiceAbierto] = useState(false);
  const prosa = useRef<HTMLDivElement>(null);
  const [conc, setConc] = useState(sesion.conc);
  const [seg, setSeg] = useState(sesion.seg);
  const [pausado, setPausado] = useState(sesion.pausado);
  const [fase, setFase] = useState<'estudio' | 'descanso'>(sesion.fase);
  const [pistaSubrayar, setPistaSubrayar] = useState(() => {
    try { return !localStorage.getItem('brot-pista-subrayar'); } catch { return false; }
  });
  const cerrarPista = () => { setPistaSubrayar(false); try { localStorage.setItem('brot-pista-subrayar', '1'); } catch { /* noop */ } };
  const marcas = useMarcas(prosa, apartado, datos.eventos, `${sencillo}${tam}`);
  const leidos = apartadosLeidos(datos.eventos);

  // Marca el apartado como leído al llegar al final
  useEffect(() => {
    if (!sitio || leidos.has(apartado) || !fin.current) return;
    const io = new IntersectionObserver(es => {
      if (es.some(e => e.isIntersecting)) { io.disconnect(); void registrar('apartado-leido', { apartado }); }
    });
    io.observe(fin.current);
    return () => io.disconnect();
  }, [apartado, !!sitio]);

  // Scroll: progreso, posición y volver arriba
  useEffect(() => {
    const r = artRef.current;
    if (!r) return;
    const handler = () => {
      const rect = r.getBoundingClientRect();
      const total = rect.height - innerHeight;
      const av = total <= 0 ? 100 : Math.round(Math.min(Math.max(-rect.top / total * 100, 0), 100));
      setAvance(p => p === av ? p : av);

      const ahora = performance.now();
      if (ahora - (handler._ultimo ?? 0) >= 500) {
        handler._ultimo = ahora;
        try { localStorage.setItem('pos-' + apartado, String(Math.round(scrollY))); } catch { /* noop */ }
      }

      if (retomar != null && Math.abs(scrollY - retomar) > 200) {
        setRetomar(null);
      }
      setMostrarArriba(scrollY > 1200);
    };
    handler._ultimo = 0;
    addEventListener('scroll', handler, { passive: true });
    return () => removeEventListener('scroll', handler);
  }, [apartado, retomar]);

  // «¿Por qué?» desde un juego: salta al fragmento donde se explica el concepto y lo resalta unos segundos
  const conceptoUrl = q.get('c') ?? '';
  const actividadUrl = q.get('a') ?? '';
  const conceptoPanel = datos.paquetes.flatMap(p => p.conceptos).find(k => k.id === conceptoUrl);
  const actividadPanel = datos.paquetes.flatMap(p => p.actividades).find(x => x.id === actividadUrl);
  const explPanel = actividadPanel && 'explicacion' in actividadPanel && typeof actividadPanel.explicacion === 'string' ? actividadPanel.explicacion : '';
  const defPanel = (conceptoPanel?.definicion ?? '').replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, id: string, t?: string) => t ?? id).replace(/\*\*/g, '');
  const pasajeUrl = actividadPanel && 'pasaje' in actividadPanel && typeof actividadPanel.pasaje === 'string' ? actividadPanel.pasaje : '';
  useEffect(() => {
    setSinFragmento(false);
    if (!resaltar && !conceptoUrl && !pasajeUrl && !actividadUrl) return;
    let frag: Element | null = null;
    let fin = 0;
    const t = setTimeout(() => {
      const raiz = prosa.current;
      if (!raiz) return;
      const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
      const colapsar = (s: string) => s.replace(/\s+/g, ' ').trim();
      const BLOQUE = 'p, li, td';
      const oculto = (e: Element) => !!e.closest(sencillo ? 'p.full' : 'p.simple');
      const candidatos = (sel: string) => Array.from(raiz.querySelectorAll(sel)).filter(e => !oculto(e));
      const bloqueDe = (e: Element): Element => e.closest(BLOQUE) ?? e;
      if (!frag && pasajeUrl) {
        frag = candidatos(BLOQUE).find(e => !e.querySelector(BLOQUE) && colapsar(norm(e.textContent ?? '')).includes(colapsar(norm(pasajePlano(pasajeUrl))))) ?? null;
      }
      if (!frag && conceptoUrl) {
        const m = candidatos('.term').find(e => e.getAttribute('data-concepto') === conceptoUrl);
        if (m) frag = bloqueDe(m);
      }
      if (!frag && resaltar) {
        const n = norm(resaltar);
        frag = candidatos(BLOQUE).find(e => !e.querySelector(BLOQUE) && norm(e.textContent ?? '').includes(n)) ?? null;
      }
      if (!frag) { if (conceptoUrl || pasajeUrl || actividadUrl) setSinFragmento(true); else avisar('No he encontrado el fragmento exacto en este apartado.'); return; }
      const caja = frag.closest('details.more');
      if (caja instanceof HTMLDetailsElement) caja.open = true;
      frag.classList.add('frag-resaltado');
      frag.scrollIntoView({ block: 'center', behavior: reducedMotion ? 'auto' : 'smooth' });
      const puesto = frag;
      fin = window.setTimeout(() => puesto.classList.remove('frag-resaltado'), 6000);
    }, 120);
    return () => { clearTimeout(t); clearTimeout(fin); frag?.classList.remove('frag-resaltado'); };
  }, [apartado, resaltar, conceptoUrl, pasajeUrl, actividadUrl, sencillo, reducedMotion]);

  useEffect(() => {
    scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
    setGlosa(null); indice.current?.close();
    try {
      const pos = Number(localStorage.getItem('pos-' + apartado));
      setRetomar(pos > 400 ? pos : null);
    } catch { setRetomar(null); }
  }, [apartado, reducedMotion]);
  useEffect(() => { document.documentElement.style.setProperty('--read', TAMANOS[tam]!); }, [tam]);
  useEffect(() => () => document.documentElement.style.removeProperty('--read'), []);
  useEffect(() => {
    if (!glosa && !foco) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { setGlosa(null); if (!glosa) { setFoco(false); setConc(false); } } };
    const c = (e: MouseEvent) => { const t = e.target as HTMLElement; if (!t.closest('.gloss,.term')) setGlosa(null); };
    addEventListener('keydown', k); addEventListener('click', c);
    return () => { removeEventListener('keydown', k); removeEventListener('click', c); };
  }, [glosa, foco]);

  // Modo concentración: clase global (el scroll de la página sigue libre)
  useEffect(() => { document.body.classList.toggle('concentrado', conc); }, [conc]);
  useEffect(() => () => {
    if (!location.pathname.startsWith('/teoria/')) document.body.classList.remove('concentrado');
  }, []);

  // Copia el estado del modo concentración al módulo; al salir de Teoría por completo, se borra
  useEffect(() => { sesion.conc = conc; sesion.foco = foco; sesion.seg = seg; sesion.pausado = pausado; sesion.fase = fase; }, [conc, foco, seg, pausado, fase]);
  useEffect(() => () => {
    if (!location.pathname.startsWith('/teoria/')) Object.assign(sesion, { conc: false, foco: false, seg: 25 * 60, pausado: false, fase: 'estudio' });
  }, []);

  // Cuenta atrás: se detiene en pausa y, al llegar a 0, cambia de fase
  useEffect(() => {
    if (!conc || pausado) return;
    const id = setInterval(() => setSeg(s => s - 1), 1000);
    return () => clearInterval(id);
  }, [conc, pausado]);
  useEffect(() => {
    if (!conc || seg > 0) return;
    if (fase === 'estudio') { setFase('descanso'); setSeg(5 * 60); }
    else { setFase('estudio'); setSeg(25 * 60); }
  }, [conc, seg, fase]);

  const pausar = () => setPausado(p => !p);
  const salir = () => { setConc(false); setFoco(false); setPausado(false); setSeg(25 * 60); setFase('estudio'); };

  if (!sitio) return <Estado tipo="404" titulo="Este apartado no existe" texto="Puede que haya cambiado de sitio al actualizar los apuntes." acciones={[{ texto: 'Ver asignaturas', href: '/estudiar', principal: true }, { texto: 'Buscar', href: '/buscar' }]} />;
  const { p, t, s, a, antes, despues } = sitio;

  const glosario: Abrir = (id, el) => {
    const c = p.conceptos.find(x => x.id === id);
    if (!c) return;
    const r = el.getBoundingClientRect();
    setGlosa({ c, x: Math.max(16, Math.min(r.left + scrollX, scrollX + innerWidth - 336)), y: r.bottom + 230 > innerHeight ? r.top + scrollY - 208 : r.bottom + scrollY + 8 });   // si no cabe debajo (barra de lectura), arriba
  };
  const preguntas = p.actividades.filter((x): x is Extract<Actividad, { tipo: 'test' }> => x.tipo === 'test' && x.apartado === a.id && x.estado === 'aprobado');
  const pregunta = preguntas[0];
  const nPractica = p.actividades.filter(x => x.apartado === a.id && x.estado !== 'borrador' && x.tipo === 'test').length;
  // Lo esencial: los términos del vocabulario que aparecen enlazados en el apartado
  const ids = [...new Set([...JSON.stringify(a.bloques).matchAll(/\[\[([a-z0-9-]+)/g)].map(m => m[1]!))];
  const tarjetas = ids.map(id => p.conceptos.find(c => c.id === id)).filter(c => c !== undefined)
    .slice(0, 6).map(c => ({ id: c.id, frente: c.termino, dorso: `**${c.termino}:** ${c.definicion}` }));
  const n = s.apartados.findIndex(x => x.id === a.id) + 1;
  const estilo = { '--c': p.asignatura.color.claro, '--cd': p.asignatura.color.oscuro } as Record<string, string>;
  const cambiarTam = () => { const n2 = (tam + 1) % TAMANOS.length; setTam(n2); try { localStorage.setItem('tam-letra', String(n2)); } catch { /* noop */ } avisar(`Letra: ${NOMBRES_TAMANO[n2]}`); };
  const cambiarRegistro = (r: 'coloquial' | 'tecnico') => { setRegistro(r); try { localStorage.setItem('brot-registro', r); } catch { /* noop */ } };
  const etiqueta = (x: Apartado) => `${x.numero}. ${x.titulo}`;

  const lista = (ap: typeof s.apartados) => (
    <ol>{ap.map(x => (
      <li><a href={`/teoria/${x.id}`} onClick={alPulsarEnlace} aria-current={x.id === a.id ? 'true' : undefined}>
        <span class={`st${leidos.has(x.id) ? ' ok' : x.id === a.id ? ' now' : ''}`}>{leidos.has(x.id) && <svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>}</span>{etiqueta(x)}</a></li>))}</ol>
  );
  // Educació Física: un tema con varios bloques (T6) se pliega y solo se abre el que se está leyendo.
  const porBloques = p.asignatura.id === 'ef' && t.subtemas.length > 1;
  const toc = (
    <nav class="toc" aria-label={porBloques ? `Apartados de ${t.titulo}` : `Apartados de ${s.numero}. ${s.titulo}`}>
      {porBloques ? (<>
        <h2>{t.titulo}</h2>
        {t.subtemas.map(b => (
          <details key={`${b.id}-${s.id}`} class="toc-bloque" open={b.id === s.id}>
            <summary><span>{b.numero}. {b.titulo}</span><small>{b.apartados.filter(x => leidos.has(x.id)).length}/{b.apartados.length}</small></summary>
            {lista(b.apartados)}
          </details>))}
      </>) : (<>
        <h2>{s.numero}. {s.titulo}</h2>
        {lista(s.apartados)}
      </>)}
      <p class="toc-vistas"><a class="vista-btn" href={`/esquema/${t.id}?desde=${a.id}`} onClick={alPulsarEnlace}><Icono id="i-esquema" />Esquema del tema</a><a class="vista-btn" href={`/esquema/${t.id}?vista=mapa&desde=${a.id}`} onClick={alPulsarEnlace}><Icono id="i-mapa" />Mapa conceptual</a></p>
    </nav>
  );

  return (
    <div class={`p-teoria${foco ? ' focus' : ''}`} style={estilo}>
      <div class="lectura" aria-hidden="true"><i style={{ width: `${avance}%` }} /></div>
      <div class="reader">
        {toc}
        <article ref={artRef} class={sencillo ? 'is-simple' : ''}>
          <NavContexto href={`/asignatura/${p.asignatura.id}`} texto={t.titulo} />
          <h1>{etiqueta(a)}</h1>
          <div class="meta-row"><span>Apartado {n} de {s.apartados.length} · {Math.max(1, Math.round(palabras(a.bloques) / 200))} min</span><span class="src">{ORIGEN[a.origen]}</span></div>
          <div class="seg" role="group" aria-label="Registro del texto">
            <button aria-pressed={registro === 'coloquial'} onClick={() => cambiarRegistro('coloquial')}><Icono id="i-coloquial" />Coloquial</button>
            <button aria-pressed={registro === 'tecnico'} onClick={() => cambiarRegistro('tecnico')}><Icono id="i-tecnico" />Técnico</button>
          </div>
          {registro === 'coloquial' && !tieneSencillo && <p class="reg-aviso" role="note">Todavía sin versión coloquial: se muestra la técnica.</p>}
          <div class="herr">
            <p class="vistas-movil"><a class="vista-btn" href={`/esquema/${t.id}?desde=${a.id}`} onClick={alPulsarEnlace}><Icono id="i-esquema" />Esquema<span class="largo"> del tema</span></a><a class="vista-btn" href={`/esquema/${t.id}?vista=mapa&desde=${a.id}`} onClick={alPulsarEnlace}><Icono id="i-mapa" />Mapa<span class="largo"> conceptual</span></a></p>
            <div class="tools">
              <button class="tool tool-tam" aria-label="Tamaño de letra" onClick={cambiarTam}><svg class="i" viewBox="0 0 24 24"><path d="M4 19 9 5l5 14M5.8 14h6.4M15 19l3-8 3 8M15.9 16.6h4.2" /></svg>Aa</button>
              <button class="tool" onClick={() => { void copiar(preguntaApartado(p.asignatura.nombre, etiqueta(a), a.bloques, p.asignatura.idioma)).then(ok => avisar(ok ? 'Pregunta copiada: pégala en claude.ai' : 'No se pudo copiar', ok ? 'ok' : 'error')); }}><Icono id="i-notes" />Preguntar a Claude</button>
              <button class="tool" onClick={() => { setFoco(true); setConc(true); }}><Icono id="i-sun" />Concentración</button>
            </div>
          </div>
          {retomar != null && <button class="retomar" onClick={() => { scrollTo({ top: retomar, behavior: reducedMotion ? 'auto' : 'smooth' }); setRetomar(null); }}>Seguir donde lo dejaste ↓</button>}
          {sinFragmento && (conceptoPanel || actividadPanel) && (
            <aside class="porque-panel" aria-label={conceptoPanel ? `Sobre ${conceptoPanel.termino}` : 'Sobre esta pregunta'}>
              {conceptoPanel ? (
                <>
                  <p class="porque-t">Sobre «{conceptoPanel.termino}»</p>
                  <p><b>Definición.</b> {defPanel}</p>
                </>
              ) : (
                <p class="porque-t">Sobre esta pregunta</p>
              )}
              {explPanel && <p><b>Explicación de la pregunta.</b> <MdPlano md={explPanel} /></p>}
              {conceptoPanel
                ? sencillo
                  ? <><p>En la versión coloquial no aparece esta palabra.</p><button class="tool" onClick={() => cambiarRegistro('tecnico')}><Icono id="i-tecnico" />Verlo en técnico</button></>
                  : <p>Este apartado no nombra el término con estas palabras: léelo entero aquí debajo.</p>
                : <p>Este apartado no señala un punto concreto para esta pregunta: léelo entero aquí debajo.</p>}
            </aside>
          )}
          <div class="prose" ref={prosa}>
            {pistaSubrayar && <p class="pista" role="note">Selecciona cualquier frase para subrayarla. <button onClick={cerrarPista}>Entendido</button></p>}
            {s.ideas.length > 0 && n === 1 && s.ideas.map(i => <Idea md={i} texto={x => <Md md={x} glosario={glosario} />} />)}
            <Bloques bloques={a.bloques} g={glosario} ds={p.diagramas} />
          </div>
          <Tarjetas key={a.id} tarjetas={tarjetas} md={t => <Md md={t} glosario={glosario} />} />
          {pregunta && <Comprobar key={pregunta.id} a={pregunta} g={glosario} />}
          <TusNotas m={marcas} />
          {nPractica > 0 && <a class="practica-ap" href={`/jugar?tipo=test&apartado=${a.id}`} onClick={alPulsarEnlace}>
            <span><b>Practica este apartado</b><small>{nPractica} {nPractica === 1 ? 'pregunta' : 'preguntas'}</small></span><Icono id="i-arrow" /></a>}
          <nav class="next-prev" aria-label="Apartados" ref={fin}>
            {antes ? <a class="np" href={`/teoria/${antes.id}`} onClick={alPulsarEnlace}><small>← Anterior</small><span>{etiqueta(antes)}</span></a> : <span />}
            {despues ? <a class="np next" href={`/teoria/${despues.id}`} onClick={alPulsarEnlace}><small>Siguiente →</small><span>{etiqueta(despues)}</span></a>
              : <a class="np next" href={`/asignatura/${p.asignatura.id}`} onClick={alPulsarEnlace}><small>Fin del tema →</small><span>Volver a la asignatura</span></a>}
          </nav>
        </article>
      </div>

      {glosa && (
        <div class="gloss show" role="dialog" aria-modal="false" aria-labelledby="g-t" style={{ left: `${glosa.x}px`, top: `${glosa.y}px` }}>
          <b id="g-t">{glosa.c.termino}</b><p><Md md={glosa.c.definicion} glosario={glosario} /></p>
          <div class="row"><button class="small-btn" onClick={() => setGlosa(null)}>Cerrar</button></div>
        </div>
      )}
      <BarraSeleccion m={marcas} />
      {conc && <div class="conc" role="timer" aria-live="off"><b>{String(Math.floor(seg / 60)).padStart(2, '0')}:{String(seg % 60).padStart(2, '0')}</b><span>{fase === 'estudio' ? 'Estudio' : 'Descanso'}</span><button onClick={pausar}>{pausado ? 'Seguir' : 'Pausa'}</button><button onClick={salir} aria-label="Salir del modo concentración">✕</button></div>}
      {urlVolver && <a class="volver-juego" href={urlVolver} onClick={alPulsarEnlace}><Icono id="i-arrow" />Volver a tu partida</a>}
      {mostrarArriba && <button class="arriba" aria-label="Volver arriba" onClick={() => scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' })}>↑</button>}

      <nav class="readbar" aria-label="Lectura">
        {antes ? <a class="prev" href={`/teoria/${antes.id}`} aria-label={`Apartado anterior ${antes.numero}`} onClick={alPulsarEnlace}><Icono id="i-arrow" /><span class="tx">{antes.numero}</span></a> : <span />}
        <button class="mid" aria-label="Índice" aria-haspopup="dialog" aria-expanded={indiceAbierto} onClick={() => { indice.current?.showModal(); setIndiceAbierto(true); }}><svg class="i" viewBox="0 0 24 24"><path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" /></svg><span class="tx">Índice</span></button>
        <button class="mid ciclo" aria-label={registro === 'coloquial' ? 'Cambiar a texto técnico' : 'Cambiar a texto coloquial'} onClick={() => cambiarRegistro(registro === 'coloquial' ? 'tecnico' : 'coloquial')}><Icono id={registro === 'coloquial' ? 'i-coloquial' : 'i-tecnico'} /></button>
        <button class="mid" aria-label="Tamaño de letra" aria-pressed={tam === 1} onClick={cambiarTam}>Aa</button>
        {despues ? <a class="nextb" href={`/teoria/${despues.id}`} aria-label={`Apartado siguiente ${despues.numero}`} onClick={alPulsarEnlace}><span class="tx">{despues.numero}</span><Icono id="i-arrow" /></a> : <span />}
      </nav>
      <dialog class="sheet" ref={indice} aria-label="Índice" onClose={() => setIndiceAbierto(false)} onClick={e => { if (e.target === e.currentTarget) indice.current?.close(); }}>
        <div class="sheet-h"><strong>Índice</strong><button class="iconbtn" aria-label="Cerrar índice" onClick={() => indice.current?.close()}>✕</button></div>
        {toc}
      </dialog>
    </div>
  );
}
