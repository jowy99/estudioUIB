// Pantallas de secciones: Estudiar, Errores, Juegos y Próximamente.
import { localizar, textoPlano as limpio } from '../contenido/util.ts';
import { alPulsarEnlace } from '../router.ts';
import './secciones.css';
import type { Paquete, Actividad } from '../contenido/esquema.ts';
import { PLAN_3 } from '../contenido/plan.ts';
import type { Datos } from '../datos/useDatos.ts';
import { erroresPendientes } from '../estudio/resumen.ts';
import { confusiones } from '../estudio/confusiones.ts';
import { dudosas } from '../datos/eventos.ts';
import { Icono } from '../ui/Iconos.tsx';
import { Estado } from '../ui/Estado.tsx';
import { Marcadas } from '../ui/Marcadas.tsx';

const color = (c: { claro: string; oscuro: string }) => ({ '--c': c.claro, '--cd': c.oscuro }) as Record<string, string>;

/** Busca una actividad por id dentro de los paquetes. Devuelve [actividad, paquete] o null. */
function localizarActividad(paquetes: Paquete[], id: string): [Actividad, Paquete] | null {
  for (const p of paquetes) {
    const a = p.actividades.find(x => x.id === id);
    if (a) return [a, p];
  }
  return null;
}

/* ── Estudiar ─────────────────────────────────────────────── */

export function Estudiar({ datos }: { datos: Datos }): preact.JSX.Element {
  const { paquetes } = datos;

  return (
    <div class="p-secciones">
      <h1 class="sec-h1">Estudiar</h1>
      <p class="sec-sub">Elige una asignatura</p>
      <div class="sec-lista">
        {PLAN_3.filter(a => a.semestre === 1).map(a => {
          const p = paquetes.find(x => x.asignatura.id === a.id);
          const total = p ? p.temas.reduce((sum, t) => sum + t.subtemas.reduce((s, st) => s + st.apartados.length, 0), 0) : 0;
          const texto = total > 0 ? `${total} ${total === 1 ? 'apartado' : 'apartados'}` : 'Sin apuntes todavía';
          return (
            <a class="card sec-item" href={`/asignatura/${a.id}`} style={color(a.color)} onClick={alPulsarEnlace}>
              <span class="mono"><Icono id={a.icono} /></span>
              <span class="sec-t"><b>{a.nombre}</b><small>{texto}</small></span>
              <Icono id="i-arrow" />
            </a>
          );
        })}
      </div>
    </div>
  );
}

/* ── Errores ──────────────────────────────────────────────── */

export function Errores({ datos }: { datos: Datos }): preact.JSX.Element {
  const ids = erroresPendientes(datos.eventos);
  const jugables = ids.filter(id => { const t = localizarActividad(datos.paquetes, id)?.[0].tipo; return t === 'test' || t === 'vf'; }).length;
  const marcadas = dudosas(datos.eventos).filter(id => { const t = localizarActividad(datos.paquetes, id)?.[0].tipo; return t === 'test' || t === 'vf'; }).length;
  const items = ids.map(id => {
    const encontrado = localizarActividad(datos.paquetes, id);
    if (!encontrado) return null;
    const [actividad, paquete] = encontrado;
    const loc = localizar(datos.paquetes, actividad.apartado);
    const asignatura = paquete.asignatura;
    const texto = limpio(actividad.tipo === 'vf' ? actividad.afirmacion : actividad.tipo === 'clasificar' || actividad.tipo === 'ordenar' ? actividad.enunciado : actividad.pregunta);
    return loc ? { texto, asignatura, apartado: loc.a } : null;
  }).filter((x): x is NonNullable<typeof x> => x !== null);

  return (
    <div class="p-secciones">
      <h1 class="sec-h1">Para reforzar</h1>
      <p class="sec-sub">Preguntas que fallaste y aún no has acertado. Al acertarlas, salen de aquí</p>
      {jugables > 0 && <a class="btn primary sec-repasar" href={`/jugar?tipo=test&solo=errores&n=${jugables}`} onClick={alPulsarEnlace}>Repasar solo estas ({jugables})</a>}
      {marcadas > 0 && <div class="card sec-dudosas"><b>{marcadas} {marcadas === 1 ? 'pregunta dudosa' : 'preguntas dudosas'}</b><a class="btn soft" href={`/jugar?tipo=test&solo=dudosas&n=${marcadas}`} onClick={alPulsarEnlace}>Repasarlas</a></div>}
      <Marcadas paquetes={datos.paquetes} eventos={datos.eventos} />
      {confusiones(datos.eventos).length ? <section class="card cf" aria-labelledby="cf-t"><h2 id="cf-t">Sueles confundir</h2>
        {confusiones(datos.eventos).slice(0, 3).map(({ a, b, veces }) => { const concepto = (id: string) => datos.paquetes.flatMap(p => p.conceptos).find(c => c.id === id); const A = concepto(a), B = concepto(b); return A && B && (
          <div class="cf-par"><div class="cf-col"><b>{A.termino}</b><p>{A.definicion.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, id: string, t?: string) => t ?? id).replace(/\*\*/g, '')}</p></div><span class="cf-vs" aria-hidden="true">≠</span><div class="cf-col"><b>{B.termino}</b><p>{B.definicion.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, id: string, t?: string) => t ?? id).replace(/\*\*/g, '')}</p></div>
            <a class="btn soft cf-btn" href={`/jugar?tipo=test&conceptos=${a},${b}`} onClick={alPulsarEnlace}>Practicar este par · {veces} veces</a></div>); })}
      </section> : null}
      {items.length === 0
        ? <div class="card sec-vacio"><b>Nada para reforzar</b><p>Cuando falles una pregunta aparecerá aquí para reforzarla.</p><a class="btn soft" href="/jugar?tipo=test" onClick={alPulsarEnlace}>Hacer un test</a></div>
        : <div class="sec-lista">
            {items.map((item, i) => (
              <article class="card sec-item" key={i}>
                <span class="sec-t"><b>{item.texto}</b><small>{item.asignatura.nombreCorto} · {item.apartado.numero}. {item.apartado.titulo}</small></span>
                <a class="chip" href={`/teoria/${item.apartado.id}`} onClick={alPulsarEnlace}>Ver teoría</a>
              </article>
            ))}
          </div>
      }
    </div>
  );
}

/* ── Proximamente ─────────────────────────────────────────── */

export function Proximamente({ titulo, texto }: { titulo: string; texto: string }): preact.JSX.Element {
  return (
    <Estado tipo="pronto" titulo={titulo} texto={texto} acciones={[{ texto: 'Ir al inicio', href: '/', principal: true }]} />
  );
}
