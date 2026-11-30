// Pantallas de secciones: Estudiar, Errores, Juegos y Próximamente.
import './secciones.css';
import type { Paquete, Actividad, Diagrama } from '../contenido/esquema.ts';
import { PLAN_3 } from '../contenido/plan.ts';
import type { Datos } from '../datos/useDatos.ts';
import { erroresPendientes } from '../estudio/resumen.ts';
import { alPulsarEnlace } from '../router.ts';
import { Icono } from '../ui/Iconos.tsx';

const color = (c: { claro: string; oscuro: string }) => ({ '--c': c.claro, '--cd': c.oscuro }) as Record<string, string>;

/** Busca un apartado y su contexto dentro de los paquetes. */
function localizar(paquetes: Paquete[], id: string) {
  for (const p of paquetes) for (const t of p.temas) for (const s of t.subtemas) {
    const a = s.apartados.find(x => x.id === id);
    if (a) return { p, t, s, a };
  }
  return null;
}

/** Busca una actividad por id dentro de los paquetes. Devuelve [actividad, paquete] o null. */
function localizarActividad(paquetes: Paquete[], id: string): [Actividad, Paquete] | null {
  for (const p of paquetes) {
    const a = p.actividades.find(x => x.id === id);
    if (a) return [a, p];
  }
  return null;
}

/** Quita los marcadores de negrita y cursiva del texto enriquecido. */
function limpio(md: string): string {
  return md.replace(/\*/g, '');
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
      <h1 class="sec-h1">Errores</h1>
      <p class="sec-sub">Preguntas que fallaste y aún no has acertado</p>
      {items.length === 0
        ? <div class="card sec-vacio"><b>Sin errores pendientes</b><p>Cuando falles una pregunta aparecerá aquí para repasarla.</p></div>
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

/* ── Juegos ───────────────────────────────────────────────── */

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

export function Juegos({ datos }: { datos: Datos }): preact.JSX.Element {
  const { paquetes } = datos;

  const juegos = datos.paquetes.flatMap(p =>
    p.diagramas.map(d => {
      const apartado = primerApartadoConDiagrama(paquetes, d);
      return apartado ? { d, apartado } : null;
    }).filter((x): x is NonNullable<typeof x> => x !== null)
  );

  return (
    <div class="p-secciones">
      <h1 class="sec-h1">Juegos</h1>
      <p class="sec-sub">Aprende jugando</p>
      <h2 class="sec-h2">Encuentra la parte</h2>
      <div class="sec-lista">
        {juegos.map(({ d, apartado }) => (
          <a class="card sec-item" href={`/teoria/${apartado}`} onClick={alPulsarEnlace}>
            <span class="sec-t"><b>{d.titulo}</b><small>{d.partes.length} {d.partes.length === 1 ? 'parte' : 'partes'}</small></span>
            <Icono id="i-arrow" />
          </a>
        ))}
      </div>
      <div class="card sec-vacio"><b>Más juegos en camino</b><p>Test, verdadero o falso y clasificar llegarán pronto.</p></div>
    </div>
  );
}

/* ── Proximamente ─────────────────────────────────────────── */

export function Proximamente({ titulo, texto }: { titulo: string; texto: string }): preact.JSX.Element {
  return (
    <div class="p-secciones">
      <h1 class="sec-h1">{titulo}</h1>
      <p class="sec-sub">{texto}</p>
      <a class="btn" href="/" onClick={alPulsarEnlace}>Volver al inicio</a>
    </div>
  );
}
