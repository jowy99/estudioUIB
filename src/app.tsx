// Armazón de la app: iconos, navegación y pantalla según la ruta.
import { Component } from 'preact';
import { Sprite } from './ui/Iconos.tsx';
import { Estado } from './ui/Estado.tsx';
import { BarraSuperior, BarraInferior, CabeceraMovil, type Seccion } from './ui/Navegacion.tsx';
import { useRuta, type Ruta } from './router.ts';
import { useDatos } from './datos/useDatos.ts';
import { Inicio } from './pantallas/Inicio.tsx';
import { Asignatura } from './pantallas/Asignatura.tsx';
import { Teoria } from './pantallas/Teoria.tsx';
import { Estudiar, Errores } from './pantallas/Secciones.tsx';
import { Juegos, JuegoInicio } from './pantallas/Juegos.tsx';
import { Partida } from './pantallas/Partida.tsx';
import { Relaciona } from './pantallas/Relaciona.tsx';
import { Huecos } from './pantallas/Huecos.tsx';
import { Clasifica } from './pantallas/Clasifica.tsx';
import { Ordena } from './pantallas/Ordena.tsx';
import { Mudo } from './pantallas/Mudo.tsx';
import { Explica } from './pantallas/Explica.tsx';
import type { Datos } from './datos/useDatos.ts';

/** /jugar?tipo=…: cada juego con su pantalla (test, V/F y contrarreloj comparten Partida). */
function Jugar({ datos }: { datos: Datos }) {
  const tipo = new URLSearchParams(location.search).get('tipo'), k = location.search;
  return tipo === 'relaciona' ? <Relaciona key={k} datos={datos} /> : tipo === 'huecos' ? <Huecos key={k} datos={datos} />
    : tipo === 'clasificar' ? <Clasifica key={k} datos={datos} /> : tipo === 'ordenar' ? <Ordena key={k} datos={datos} />
    : tipo === 'mudo' ? <Mudo key={k} datos={datos} /> : tipo === 'explica' ? <Explica key={k} datos={datos} /> : <Partida key={k} datos={datos} />;
}
import { Apuntes } from './pantallas/Apuntes.tsx';
import { Buscador } from './ui/Buscador.tsx';
import { Examenes } from './pantallas/Examenes.tsx';
import { Examen } from './pantallas/Examen.tsx';
import { Esquema } from './pantallas/Esquema.tsx';
import { Semana } from './pantallas/Semana.tsx';
import { erroresPendientes } from './estudio/resumen.ts';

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
  return (
    <>
      <Sprite />
      <BarraSuperior actual={seccion(ruta)} errores={datos ? erroresPendientes(datos.eventos).length : 0} />
      <CabeceraMovil />
      <main>
        <Barrera key={location.pathname}>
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
            : ruta.nombre === 'repaso' ? <Partida key={location.pathname} datos={datos} minutos={ruta.minutos} />
            : <Estado tipo="404" titulo="Esta página no ha brotado" texto="No encontramos lo que buscas. Puede que el enlace esté mal escrito o que esa página ya no exista."
                acciones={[{ texto: 'Ir al inicio', href: '/', principal: true }, { texto: 'Buscar', onClick: () => dispatchEvent(new Event('abrir-buscador')) }]} />}
        </Barrera>
      </main>
      {datos && <Buscador datos={datos} />}
      <BarraInferior actual={seccion(ruta)} errores={datos ? erroresPendientes(datos.eventos).length : 0} />
    </>
  );
}
