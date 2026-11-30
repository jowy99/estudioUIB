// Armazón de la app: iconos, navegación y pantalla según la ruta.
import { Sprite } from './ui/Iconos.tsx';
import { BarraSuperior, BarraInferior, CabeceraMovil, type Seccion } from './ui/Navegacion.tsx';
import { useRuta, type Ruta } from './router.ts';
import { useDatos } from './datos/useDatos.ts';
import { Inicio } from './pantallas/Inicio.tsx';
import { Asignatura } from './pantallas/Asignatura.tsx';
import { Teoria } from './pantallas/Teoria.tsx';
import { Estudiar, Errores, Juegos, Proximamente } from './pantallas/Secciones.tsx';
import { Buscar } from './pantallas/Buscar.tsx';
import { erroresPendientes } from './estudio/resumen.ts';

function seccion(r: Ruta): Seccion | null {
  if (r.nombre === 'asignatura' || r.nombre === 'teoria' || r.nombre === 'estudiar') return 'estudiar';
  if (r.nombre === 'inicio' || r.nombre === 'juegos' || r.nombre === 'examenes' || r.nombre === 'errores' || r.nombre === 'apuntes') return r.nombre;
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
          : ruta.nombre === 'examenes' ? <Proximamente titulo="Exámenes" texto="Aquí podrás hacer simulacros de examen con nota (aprobado con un 5 y penalización por fallo). Llegará cuando estén los juegos de preguntas." />
          : ruta.nombre === 'apuntes' ? <Proximamente titulo="Apuntes" texto="Aquí verás tus apuntes originales y tus notas y subrayados. De momento, la teoría está en Estudiar." />
          : ruta.nombre === 'repaso' ? <Proximamente titulo={`Repaso de ${ruta.minutos} minutos`} texto="Un repaso corto con lo que más te conviene repasar hoy. Llegará con el sistema de repaso espaciado." />
          : <><h1 style={{ font: '700 32px var(--display)' }}>{ruta.nombre === 'no-encontrada' ? 'Página no encontrada' : 'En construcción'}</h1>
              <p class="card" style={{ marginTop: 16 }}>Ruta: {JSON.stringify(ruta)}</p></>}
      </main>
      <BarraInferior actual={seccion(ruta)} errores={datos ? erroresPendientes(datos.eventos).length : 0} />
    </>
  );
}
