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
import { Juegos, JuegoInicio } from './pantallas/Juegos.tsx';
import type { Datos } from './datos/useDatos.ts';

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
const Ajustes = lazy(() => import('./pantallas/Ajustes.tsx').then(m => ({ default: m.Ajustes })));

/** /jugar?tipo=…: cada juego con su pantalla (test, V/F y contrarreloj comparten Partida). */
function Jugar({ datos }: { datos: Datos }) {
  const tipo = new URLSearchParams(location.search).get('tipo'), k = location.search;
  return tipo === 'relaciona' ? <Relaciona key={k} datos={datos} /> : tipo === 'huecos' ? <Huecos key={k} datos={datos} />
    : tipo === 'clasificar' ? <Clasifica key={k} datos={datos} /> : tipo === 'ordenar' ? <Ordena key={k} datos={datos} />
    : tipo === 'mudo' ? <Mudo key={k} datos={datos} /> : tipo === 'explica' ? <Explica key={k} datos={datos} /> : tipo === 'parte' ? <Parte key={location.search} datos={datos} /> : <Partida key={k} datos={datos} />;
}
import { Buscador } from './ui/Buscador.tsx';
import { erroresPendientes } from './estudio/resumen.ts';
import { useState, useEffect } from 'preact/hooks';
import { activarSesion, PRINCIPAL, sesionActiva } from './datos/sesiones.ts';

function AvisoSesionAjena() {
  const viendo = sesionActiva();
  if (!viendo) return null;
  return <div class="sin-red" role="status">Viendo a {viendo.nombre} · solo lectura <button class="btn soft" onClick={() => activarSesion(PRINCIPAL)}>Volver a mi sesión</button></div>;
}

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
  const nErrores = datos ? erroresPendientes(datos.eventos).length : 0;   // una vez por pintado, para las dos barras
  return (
    <>
      <Sprite />
      <BarraSuperior actual={seccion(ruta)} errores={nErrores} />
      <AvisoSesionAjena />
      <CabeceraMovil />
      <main>
        <Barrera key={location.pathname}>
          <Suspense fallback={<p class="note" aria-live="polite">Cargando…</p>}>
          {!datos ? <p class="note" aria-live="polite">Cargando…</p>
            : ruta.nombre === 'inicio' ? <Inicio datos={datos} />
            : ruta.nombre === 'asignatura' ? <Asignatura key={ruta.id} datos={datos} id={ruta.id} />
            : ruta.nombre === 'teoria' ? <Teoria datos={datos} apartado={ruta.apartado} />
            : ruta.nombre === 'estudiar' ? <Estudiar datos={datos} />
            : ruta.nombre === 'errores' ? <Errores datos={datos} />
            : ruta.nombre === 'juegos' ? <Juegos datos={datos} />
            : ruta.nombre === 'juego' ? <JuegoInicio datos={datos} tipo={ruta.tipo} />
            : ruta.nombre === 'jugar' ? <Jugar datos={datos} />
            : ruta.nombre === 'examenes' ? <Examenes datos={datos} />
            : ruta.nombre === 'examen' ? <Examen key={location.search} datos={datos} />
            : ruta.nombre === 'semana' ? <Semana datos={datos} />
            : ruta.nombre === 'esquema' ? <Esquema datos={datos} tema={ruta.tema} />
            : ruta.nombre === 'apuntes' ? <Apuntes datos={datos} />
            : ruta.nombre === 'ajustes' ? <Ajustes datos={datos} />
            : ruta.nombre === 'repaso' ? <Partida key={location.pathname + location.search} datos={datos} minutos={ruta.minutos} />
            : <Estado tipo="404" titulo="Esta página no ha brotado" texto="No encontramos lo que buscas. Puede que el enlace esté mal escrito o que esa página ya no exista."
                acciones={[{ texto: 'Ir al inicio', href: '/', principal: true }, { texto: 'Buscar', onClick: () => dispatchEvent(new Event('abrir-buscador')) }]} />}
          </Suspense>
        </Barrera>
      </main>
      {datos && <Buscador datos={datos} />}
      <SinRed />
      <BarraInferior actual={seccion(ruta)} errores={nErrores} />
    </>
  );
}
