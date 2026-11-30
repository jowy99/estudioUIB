// Armazón de la app: iconos, navegación y pantalla según la ruta.
import { Sprite } from './ui/Iconos.tsx';
import { BarraSuperior, BarraInferior, CabeceraMovil, type Seccion } from './ui/Navegacion.tsx';
import { useRuta, type Ruta } from './router.ts';

function seccion(r: Ruta): Seccion | null {
  return r.nombre === 'inicio' ? 'inicio' : r.nombre === 'asignatura' || r.nombre === 'teoria' ? 'estudiar' : null;
}

export function App() {
  const ruta = useRuta();
  return (
    <>
      <Sprite />
      <BarraSuperior actual={seccion(ruta)} errores={14} />
      <CabeceraMovil />
      <main>
        <h1 style={{ font: '700 32px var(--display)' }}>{ruta.nombre === 'no-encontrada' ? 'Página no encontrada' : 'Brot'}</h1>
        <p class="card" style={{ marginTop: 16 }}>Ruta: {JSON.stringify(ruta)}</p>
      </main>
      <BarraInferior actual={seccion(ruta)} />
    </>
  );
}
