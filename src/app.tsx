// Armazón de la app: iconos, navegación y pantalla según la ruta.
import { Component } from 'preact';
import { lazy, Suspense } from 'preact/compat';
import { Sprite } from './ui/Iconos.tsx';
import { Estado } from './ui/Estado.tsx';
import { BarraSuperior, BarraInferior, CabeceraMovil, type Seccion } from './ui/Navegacion.tsx';
import { useRuta, type Ruta } from './router.ts';
import { useDatos } from './datos/useDatos.ts';
import { Inicio } from './pantallas/Inicio.tsx';
import { Estudiar, Errores } from './pantallas/Secciones.tsx';
import { Juegos, JuegoInicio, ElegirAsignatura } from './pantallas/Juegos.tsx';
import type { SelectorAsig } from './ui/SelectorAsignatura.tsx';
import { PLAN_3 } from './contenido/plan.ts';
import type { Datos } from './datos/useDatos.ts';
import { asignaturaDeUrl, asignaturaActual, type Eleccion } from './estudio/asignatura.ts';

// Pantallas que se cargan al abrirlas (el arranque solo lleva Inicio, navegación y catálogos)
const Teoria = lazy(() => import('./pantallas/Teoria.tsx').then(m => ({ default: m.Teoria })));
const Partida = lazy(() => import('./pantallas/Partida.tsx').then(m => ({ default: m.Partida })));
const Relaciona = lazy(() => import('./pantallas/Relaciona.tsx').then(m => ({ default: m.Relaciona })));
const Huecos = lazy(() => import('./pantallas/Huecos.tsx').then(m => ({ default: m.Huecos })));
const Clasifica = lazy(() => import('./pantallas/Clasifica.tsx').then(m => ({ default: m.Clasifica })));
const Ordena = lazy(() => import('./pantallas/Ordena.tsx').then(m => ({ default: m.Ordena })));
const Mudo = lazy(() => import('./pantallas/Mudo.tsx').then(m => ({ default: m.Mudo })));
const Explica = lazy(() => import('./pantallas/Explica.tsx').then(m => ({ default: m.Explica })));
const Parte = lazy(() => import('./pantallas/Parte.tsx').then(m => ({ default: m.Parte })));
const Apuntes = lazy(() => import('./pantallas/Apuntes.tsx').then(m => ({ default: m.Apuntes })));
const Examenes = lazy(() => import('./pantallas/Examenes.tsx').then(m => ({ default: m.Examenes })));
const Examen = lazy(() => import('./pantallas/Examen.tsx').then(m => ({ default: m.Examen })));
const Esquema = lazy(() => import('./pantallas/Esquema.tsx').then(m => ({ default: m.Esquema })));
const Semana = lazy(() => import('./pantallas/Semana.tsx').then(m => ({ default: m.Semana })));
const Asignatura = lazy(() => import('./pantallas/Asignatura.tsx').then(m => ({ default: m.Asignatura })));

/** Búsqueda de la URL sin `reanudar`: `Partida` lo añade al montarse y no debe cambiar la clave (remontaría la partida). */
const busquedaEstable = (): string => { const u = new URLSearchParams(location.search); u.delete('reanudar'); return u.toString(); };

/** /jugar?tipo=…: cada juego con su pantalla (test, V/F y contrarreloj comparten Partida). */
function Jugar({ datos }: { datos: Datos }) {
  const tipo = new URLSearchParams(location.search).get('tipo'), k = busquedaEstable();
  return tipo === 'relaciona' ? <Relaciona key={k} datos={datos} /> : tipo === 'huecos' ? <Huecos key={k} datos={datos} />
    : tipo === 'clasificar' ? <Clasifica key={k} datos={datos} /> : tipo === 'ordenar' ? <Ordena key={k} datos={datos} />
    : tipo === 'mudo' ? <Mudo key={k} datos={datos} /> : tipo === 'explica' ? <Explica key={k} datos={datos} /> : tipo === 'parte' ? <Parte key={location.search} datos={datos} /> : <Partida key={k} datos={datos} />;
}

// Juegos nunca mezcla asignaturas: las tres rutas de juego reciben solo el paquete de la actual.
const CLAVE_ASIG = 'brot-juegos-asignatura';
function PorAsignatura({ datos, ruta, visita, setVisita }: { datos: Datos; ruta: Extract<Ruta, { nombre: 'juegos' | 'juego' | 'jugar' }>; visita: string | null; setVisita: (v: string | null) => void }) {
  const [eleccion, setEleccion] = useState<Eleccion | null>(() => {
    try { return JSON.parse(localStorage.getItem(CLAVE_ASIG) ?? 'null'); } catch { return null; }
  });
  const elegir = (id: string) => {
    const nueva = { id, fecha: new Date().toISOString() };
    setEleccion(nueva);
    setVisita(id);
    try { localStorage.setItem(CLAVE_ASIG, JSON.stringify(nueva)); } catch { /* sin almacenamiento: dura la sesión */ }
  };
  const deUrl = asignaturaDeUrl(datos.paquetes, new URLSearchParams(location.search));
  const id = ruta.nombre === 'juegos'
    ? (deUrl ?? visita ?? (datos.paquetes.length === 1 ? datos.paquetes[0]!.asignatura.id : null))
    : (deUrl ?? visita ?? asignaturaActual(datos.paquetes, datos.eventos, eleccion));
  useEffect(() => { if (id && id !== visita) setVisita(id); }, [id]);
  const opciones: SelectorAsig['opciones'] = PLAN_3.map(p => { const pkg = datos.paquetes.find(q => q.asignatura.id === p.id); const tiene = pkg != null && pkg.temas.length > 0 && pkg.actividades.length > 0; return { id: p.id, nombreCorto: p.nombreCorto, tiene, meta: pkg && tiene ? `${pkg.temas.length === 1 ? '1 tema' : `${pkg.temas.length} temas`} · ${pkg.actividades.length} preguntas` : 'Sin preguntas todavía' }; });
  const filtrado = useMemo(() => ({ ...datos, paquetes: datos.paquetes.filter(p => p.asignatura.id === id) }), [datos, id]);
  if (id === null) return <ElegirAsignatura datos={datos} elegir={elegir} />;
  return ruta.nombre === 'juego' ? <JuegoInicio datos={filtrado} tipo={ruta.tipo} />
    : ruta.nombre === 'jugar' ? <Jugar datos={filtrado} />
    : <Juegos datos={filtrado} selector={{ actual: id, elegir, opciones }} />;
}

import { Buscador } from './ui/Buscador.tsx';
import { Atajos } from './ui/Atajos.tsx';
import { Avisos } from './ui/Toast.tsx';
import { Pie } from './ui/Pie.tsx';
import { erroresPendientes } from './estudio/resumen.ts';
import { useState, useEffect, useMemo } from 'preact/hooks';

function SinRed() {
  const [on, setOn] = useState(navigator.onLine);
  useEffect(() => { const a = () => setOn(true), b = () => setOn(false); addEventListener('online', a); addEventListener('offline', b); return () => { removeEventListener('online', a); removeEventListener('offline', b); }; }, []);
  return on ? null : <div class="sin-red" role="status">Sin conexión · lo que hagas se guarda y se sincroniza al volver</div>;
}

class Barrera extends Component<{ children: preact.ComponentChildren }, { fallo: boolean }> {
  state = { fallo: false };
  componentDidCatch(e: unknown) { console.error(e); this.setState({ fallo: true }); }
  render() {
    return this.state.fallo
      ? <Estado tipo="error" titulo="Algo se ha torcido" texto="Esta pantalla ha fallado. Tu progreso está a salvo." acciones={[{ texto: 'Recargar', onClick: () => location.reload(), principal: true }, { texto: 'Ir al inicio', href: '/' }]} />
      : this.props.children;
  }
}

function seccion(r: Ruta): Seccion | null {
  if (r.nombre === 'asignatura' || r.nombre === 'teoria' || r.nombre === 'estudiar' || r.nombre === 'esquema') return 'estudiar';
  if (r.nombre === 'juegos' || r.nombre === 'juego' || r.nombre === 'jugar') return 'juegos';
  if (r.nombre === 'examen') return 'examenes';
  if (r.nombre === 'semana') return 'inicio';
  if (r.nombre === 'inicio' || r.nombre === 'examenes' || r.nombre === 'errores' || r.nombre === 'apuntes') return r.nombre;
  return null;
}

export function App() {
  const ruta = useRuta();
  const datos = useDatos();
  const [visita, setVisita] = useState<string | null>(null);
  const enJuegos = seccion(ruta) === 'juegos';
  useEffect(() => { if (!enJuegos) setVisita(null); }, [enJuegos]);
  const [vez, setVez] = useState(0);
  useEffect(() => {
    const reiniciar = () => { setVisita(null); setVez(v => v + 1); };
    addEventListener('ir-seccion', reiniciar);
    return () => removeEventListener('ir-seccion', reiniciar);
  }, []);
  const nErrores = datos ? erroresPendientes(datos.eventos).length : 0;   // una vez por pintado, para las dos barras
  return (
    <>
      <Sprite />
      <BarraSuperior actual={seccion(ruta)} errores={nErrores} />
      <CabeceraMovil />
      <main>
        <Barrera key={`${location.pathname}#${vez}`}>
          <Suspense fallback={<p class="note" aria-live="polite">Cargando…</p>}>
          {!datos ? <p class="note" aria-live="polite">Cargando…</p>
            : ruta.nombre === 'inicio' ? <Inicio datos={datos} />
            : ruta.nombre === 'asignatura' ? <Asignatura key={ruta.id} datos={datos} id={ruta.id} />
            : ruta.nombre === 'teoria' ? <Teoria datos={datos} apartado={ruta.apartado} />
            : ruta.nombre === 'estudiar' ? <Estudiar datos={datos} />
            : ruta.nombre === 'errores' ? <Errores datos={datos} />
            : ruta.nombre === 'juegos' || ruta.nombre === 'juego' || ruta.nombre === 'jugar' ? <PorAsignatura datos={datos} ruta={ruta} visita={visita} setVisita={setVisita} />
            : ruta.nombre === 'examenes' ? <Examenes datos={datos} />
            : ruta.nombre === 'examen' ? <Examen key={location.search} datos={datos} />
            : ruta.nombre === 'semana' ? <Semana datos={datos} />
            : ruta.nombre === 'esquema' ? <Esquema datos={datos} tema={ruta.tema} />
            : ruta.nombre === 'apuntes' ? <Apuntes datos={datos} />
            : ruta.nombre === 'repaso' ? <Partida key={location.pathname + busquedaEstable()} datos={datos} minutos={ruta.minutos} />
            : <Estado tipo="404" titulo="Esta página no ha brotado" texto="No encontramos lo que buscas. Puede que el enlace esté mal escrito o que esa página ya no exista."
                acciones={[{ texto: 'Ir al inicio', href: '/', principal: true }, { texto: 'Buscar', onClick: () => dispatchEvent(new Event('abrir-buscador')) }]} />}
          </Suspense>
        </Barrera>
      </main>
      <Pie />
      {datos && <Buscador datos={datos} />}
      <Atajos />
      <Avisos />
      <SinRed />
      <BarraInferior actual={seccion(ruta)} errores={nErrores} />
    </>
  );
}
