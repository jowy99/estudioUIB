// Armazón de la app: iconos, navegación y pantalla según la ruta.
import { Sprite } from './ui/Iconos.tsx';
import { BarraSuperior, BarraInferior, CabeceraMovil, type Seccion } from './ui/Navegacion.tsx';
import { useRuta, type Ruta } from './router.ts';
import { useDatos } from './datos/useDatos.ts';
import { Inicio } from './pantallas/Inicio.tsx';
import { Asignatura } from './pantallas/Asignatura.tsx';
import { Teoria } from './pantallas/Teoria.tsx';
import { Estudiar, Errores, Proximamente } from './pantallas/Secciones.tsx';
import { Juegos, JuegoInicio } from './pantallas/Juegos.tsx';
import { Partida } from './pantallas/Partida.tsx';
import { Apuntes } from './pantallas/Apuntes.tsx';
import { Buscar } from './pantallas/Buscar.tsx';
import { Examenes } from './pantallas/Examenes.tsx';
import { erroresPendientes } from './estudio/resumen.ts';

function seccion(r: Ruta): Seccion | null {
  if (r.nombre === 'asignatura' || r.nombre === 'teoria' || r.nombre === 'estudiar') return 'estudiar';
  if (r.nombre === 'juegos' || r.nombre === 'juego' || r.nombre === 'jugar') return 'juegos';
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
        {!datos ? <p class="note" aria-live="polite">Cargando…</p>
          : ruta.nombre === 'inicio' ? <Inicio datos={datos} />
          : ruta.nombre === 'asignatura' ? <Asignatura key={ruta.id} datos={datos} id={ruta.id} />
          : ruta.nombre === 'teoria' ? <Teoria datos={datos} apartado={ruta.apartado} />
          : ruta.nombre === 'buscar' ? <Buscar datos={datos} />
          : ruta.nombre === 'estudiar' ? <Estudiar datos={datos} />
          : ruta.nombre === 'errores' ? <Errores datos={datos} />
          : ruta.nombre === 'juegos' ? <Juegos datos={datos} />
          : ruta.nombre === 'juego' ? <JuegoInicio datos={datos} tipo={ruta.tipo} />
          : ruta.nombre === 'jugar' ? <Partida key={location.search} datos={datos} />
          : ruta.nombre === 'examenes' ? <Examenes datos={datos} />
          : ruta.nombre === 'apuntes' ? <Apuntes datos={datos} />
          : ruta.nombre === 'repaso' ? <Proximamente titulo={`Repaso de ${ruta.minutos} minutos`} texto="Un repaso corto con lo que más te conviene repasar hoy. Llegará con el sistema de repaso espaciado." />
          : <><h1 style={{ font: '700 32px var(--display)' }}>{ruta.nombre === 'no-encontrada' ? 'Página no encontrada' : 'En construcción'}</h1>
              <p class="card" style={{ marginTop: 16 }}>Ruta: {JSON.stringify(ruta)}</p></>}
      </main>
      <BarraInferior actual={seccion(ruta)} errores={datos ? erroresPendientes(datos.eventos).length : 0} />
    </>
  );
}
