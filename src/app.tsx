// Armazón de la app: iconos, navegación y pantalla según la ruta.
import { Sprite } from './ui/Iconos.tsx';
import { BarraSuperior, BarraInferior, CabeceraMovil, type Seccion } from './ui/Navegacion.tsx';
import { useRuta, type Ruta } from './router.ts';
import { useDatos } from './datos/useDatos.ts';
import { Inicio } from './pantallas/Inicio.tsx';
import { Asignatura } from './pantallas/Asignatura.tsx';
import { Teoria } from './pantallas/Teoria.tsx';
import { erroresPendientes } from './estudio/resumen.ts';

function seccion(r: Ruta): Seccion | null {
  return r.nombre === 'inicio' ? 'inicio' : r.nombre === 'asignatura' || r.nombre === 'teoria' ? 'estudiar' : null;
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
          : <><h1 style={{ font: '700 32px var(--display)' }}>{ruta.nombre === 'no-encontrada' ? 'Página no encontrada' : 'En construcción'}</h1>
              <p class="card" style={{ marginTop: 16 }}>Ruta: {JSON.stringify(ruta)}</p></>}
      </main>
      <BarraInferior actual={seccion(ruta)} />
    </>
  );
}
