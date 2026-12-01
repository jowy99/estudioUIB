// Esquema (propuesta 33) y mapa conceptual (propuesta 31) de un tema.
// Esquema: subtemas → apartados → conceptos, plegables. Mapa: un nodo en el centro y sus hijos alrededor;
// tocar un hijo lo pone en el centro (tema → subtema → apartado → conceptos) y tocar un concepto muestra su definición.
import './esquema.css';
import { useState } from 'preact/hooks';
import type { Concepto } from '../contenido/esquema.ts';
import { trocear } from '../contenido/markdown.ts';
import type { Datos } from '../datos/useDatos.ts';
import { arbol, circulo, type NodoApartado, type NodoSubtema } from '../estudio/estructura.ts';
import { alPulsarEnlace } from '../router.ts';
import { Estado } from '../ui/Estado.tsx';
import { Icono } from '../ui/Iconos.tsx';

function Md({ md }: { md: string }) {
  return <>{trocear(md).map(t => { let el: preact.ComponentChild = t.texto; if (t.cursiva) el = <em>{el}</em>; if (t.negrita) el = <strong>{el}</strong>; return el; })}</>;
}

type Foco = { nivel: 'tema' } | { nivel: 'subtema'; s: NodoSubtema } | { nivel: 'apartado'; s: NodoSubtema; a: NodoApartado };

export function Esquema({ datos, tema }: { datos: Datos; tema: string }): preact.JSX.Element {
  const p = datos.paquetes.find(x => x.temas.some(t => t.id === tema));
  const ar = p ? arbol(p, tema) : null;
  const [vista, setVista] = useState<'esquema' | 'mapa'>(() => new URLSearchParams(location.search).get('vista') === 'mapa' ? 'mapa' : 'esquema');
  const [foco, setFoco] = useState<Foco>({ nivel: 'tema' });
  const [def, setDef] = useState<Concepto | null>(null);
  if (!p || !ar) return <Estado tipo="404" titulo="Este tema no existe" texto="Puede que haya cambiado al actualizar los apuntes." acciones={[{ texto: 'Ver asignaturas', href: '/estudiar', principal: true }]} />;

  const estilo = { '--c': p.asignatura.color.claro, '--cd': p.asignatura.color.oscuro } as Record<string, string>;
  const cambiar = (v: 'esquema' | 'mapa') => { setVista(v); history.replaceState(null, '', `${location.pathname}${v === 'mapa' ? '?vista=mapa' : ''}`); };

  // ── Mapa: centro e hijos según el foco ──
  const centro = foco.nivel === 'tema' ? `${ar.tema.numero}. ${ar.tema.titulo}` : foco.nivel === 'subtema' ? `${foco.s.numero}. ${foco.s.titulo}` : `${foco.a.numero} ${foco.a.titulo}`;
  const hijos: { clave: string; texto: string; sub?: string; ir: () => void; concepto?: boolean }[] =
    foco.nivel === 'tema' ? ar.subtemas.map(s => ({ clave: s.id, texto: `${s.numero}. ${s.titulo}`, sub: `${s.conceptos.length} conceptos`, ir: () => { setFoco({ nivel: 'subtema', s }); setDef(null); } }))
    : foco.nivel === 'subtema' ? foco.s.apartados.map(a => ({ clave: a.id, texto: `${a.numero} ${a.titulo}`, sub: `${a.conceptos.length} conceptos`, ir: () => { setFoco({ nivel: 'apartado', s: foco.s, a }); setDef(null); } }))
    : foco.a.conceptos.map(c => ({ clave: c.id, texto: c.termino, ir: () => { setDef(c); requestAnimationFrame(() => document.querySelector('.es-def')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })); }, concepto: true }));
  // Hasta 10 en un anillo; si hay más, dos anillos alternos
  const interior = circulo(hijos.length, 50, 50, 26), exterior = circulo(hijos.length, 50, 50, 41);
  const pos = hijos.length <= 8 ? circulo(hijos.length, 50, 50, 37) : exterior.map((q, k) => k % 2 ? interior[k]! : q);   // más de 8: dos anillos alternos
  const subir = () => { setDef(null); setFoco(f => f.nivel === 'apartado' ? { nivel: 'subtema', s: f.s } : { nivel: 'tema' }); };

  return (
    <div class="p-esquema" style={estilo}>
      <a class="es-volver" href={`/asignatura/${p.asignatura.id}`} onClick={alPulsarEnlace}><Icono id="i-arrow" clase="es-izq" />{p.asignatura.nombreCorto}</a>
      <h1 class="es-h1">{ar.tema.numero}. {ar.tema.titulo}</h1>
      <div class="es-pestanas" role="tablist" aria-label="Vista">
        <button role="tab" aria-selected={vista === 'esquema'} onClick={() => cambiar('esquema')}>Esquema</button>
        <button role="tab" aria-selected={vista === 'mapa'} onClick={() => cambiar('mapa')}>Mapa conceptual</button>
      </div>

      {vista === 'esquema' ? (
        <ol class="es-arbol">
          {ar.subtemas.map((s, k) => (
            <li><details class="card es-sub" open={k === 0}>
              <summary><span class="es-n">{s.numero}</span><b>{s.titulo}</b><small>{s.apartados.length} apartados</small></summary>
              {s.ideas.map(i => <p class="es-idea"><Md md={i} /></p>)}
              <ol class="es-aps">
                {s.apartados.map(a => (
                  <li><details class="es-ap">
                    <summary><span>{a.numero}</span> {a.titulo}</summary>
                    {a.conceptos.length > 0 && <ul class="es-conceptos">{a.conceptos.map(c => <li><b>{c.termino}</b>: <Md md={c.definicion} /></li>)}</ul>}
                    <a class="es-leer" href={`/teoria/${a.id}`} onClick={alPulsarEnlace}>Leer el apartado<Icono id="i-arrow" /></a>
                  </details></li>
                ))}
              </ol>
            </details></li>
          ))}
        </ol>
      ) : (
        <section class="es-mapa-caja" aria-label="Mapa conceptual">
          <nav class="es-migas" aria-label="Dónde estás">
            {foco.nivel !== 'tema' && <button class="es-subir" onClick={subir}><Icono id="i-arrow" clase="es-izq" />{foco.nivel === 'apartado' ? foco.s.titulo : ar.tema.titulo}</button>}
            <span class="es-pista">{foco.nivel === 'apartado' ? 'Toca un concepto para ver su definición' : 'Toca un nodo para abrirlo'}</span>
          </nav>
          {hijos.length > (innerWidth < 600 ? 8 : 14) ? <div class="es-nube">
            <div class={`es-nodo es-centro es-${foco.nivel}`}>{centro}</div>
            <div class="es-nube-hijos">{hijos.map(h => <button class={`es-nodo${h.concepto ? ' es-concepto' : ''}${def?.id === h.clave ? ' on' : ''}`} onClick={h.ir}><span>{h.texto}</span>{h.sub && <small>{h.sub}</small>}</button>)}</div>
          </div> : <div class="es-mapa">
            <svg class="es-lineas" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              {pos.map(q => <line x1="50" y1="50" x2={q.x} y2={q.y} />)}
            </svg>
            <div class={`es-nodo es-centro es-${foco.nivel}`} style={{ left: '50%', top: '50%' }}>{centro}</div>
            {hijos.map((h, k) => (
              <button class={`es-nodo${h.concepto ? ' es-concepto' : ''}${def?.id === h.clave ? ' on' : ''}`} style={{ left: `${pos[k]!.x}%`, top: `${pos[k]!.y}%` }} onClick={h.ir}>
                <span>{h.texto}</span>{h.sub && <small>{h.sub}</small>}
              </button>
            ))}
            {!hijos.length && <p class="es-vacio">Aquí todavía no hay conceptos enlazados.</p>}
          </div>}
          {def && <div class="card es-def" role="status"><b>{def.termino}</b><p><Md md={def.definicion} /></p>
            {foco.nivel === 'apartado' && <a class="es-leer" href={`/teoria/${foco.a.id}`} onClick={alPulsarEnlace}>Leer el apartado<Icono id="i-arrow" /></a>}</div>}
        </section>
      )}
    </div>
  );
}
