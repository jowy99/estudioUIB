// Enrutador por historial, sin dependencias externas.
import { useEffect, useState } from 'preact/hooks';

/** Ruta analizada del historial. */
export type Ruta =
  | { nombre: 'inicio' }
  | { nombre: 'asignatura'; id: string }
  | { nombre: 'teoria'; apartado: string }
  | { nombre: 'estudiar' }
  | { nombre: 'juegos' }
  | { nombre: 'juego'; tipo: string }
  | { nombre: 'jugar' }
  | { nombre: 'examenes' }
  | { nombre: 'examen' }
  | { nombre: 'semana' }
  | { nombre: 'esquema'; tema: string }
  | { nombre: 'errores' }
  | { nombre: 'apuntes' }
  | { nombre: 'ajustes' }
  | { nombre: 'repaso'; minutos: number }
  | { nombre: 'no-encontrada' };

/** Analiza una cadena de ruta y devuelve el objeto Ruta correspondiente. */
export function analizar(ruta: string): Ruta {
  // Eliminar barra final si existe (solo una).
  const limpio = /^\/[^/].*\/$/.test(ruta) ? ruta.slice(0, -1) : ruta;

  // Inicio.
  if (limpio === '/') return { nombre: 'inicio' };

  // /asignatura/<id>.
  const mAsig = limpio.match(/^\/asignatura\/([a-z0-9-]+)$/);
  if (mAsig) return { nombre: 'asignatura', id: mAsig[1]! };

  // /teoria/<apartado>.
  const mTeoria = limpio.match(/^\/teoria\/([a-z0-9-]+)$/);
  if (mTeoria) return { nombre: 'teoria', apartado: mTeoria[1]! };

  // Rutas simples.
  if (limpio === '/estudiar') return { nombre: 'estudiar' };
  if (limpio === '/juegos') return { nombre: 'juegos' };

  // /juegos/<tipo>.
  const mJuego = limpio.match(/^\/juegos\/([a-z-]+)$/);
  if (mJuego) return { nombre: 'juego', tipo: mJuego[1]! };

  // /jugar.
  if (limpio === '/jugar') return { nombre: 'jugar' };

  if (limpio === '/examenes') return { nombre: 'examenes' };
  if (limpio === '/examen') return { nombre: 'examen' };
  if (limpio === '/semana') return { nombre: 'semana' };
  const mEsq = limpio.match(/^\/esquema\/([a-z0-9-]+)$/);
  if (mEsq) return { nombre: 'esquema', tema: mEsq[1]! };
  if (limpio === '/errores') return { nombre: 'errores' };
  if (limpio === '/apuntes') return { nombre: 'apuntes' };
  if (limpio === '/ajustes') return { nombre: 'ajustes' };

  // /repaso/<minutos> — solo 5, 10 o 15.
  const mRepaso = limpio.match(/^\/repaso\/(\d+)$/);
  if (mRepaso) {
    const minutos = Number(mRepaso[1]!);
    if (minutos === 5 || minutos === 10 || minutos === 15) {
      return { nombre: 'repaso', minutos };
    }
  }

  // Cualquier otra cosa.
  return { nombre: 'no-encontrada' };
}

/** Navega a una ruta usando el historial del navegador. */
export function navegar(ruta: string): void {
  history.pushState(null, '', ruta);
  scrollTo(0, 0);
  dispatchEvent(new Event('navegar'));
}

/** Vuelve a empezar la pantalla actual (otra partida) sin recargar la app: cambia la URL y la pantalla se monta de nuevo. */
export function otraVez(): void {
  const u = new URL(location.href);
  u.searchParams.set('r', String(Date.now()));
  navegar(u.pathname + u.search);
}

/** Cambia de pantalla con un fundido suave si el navegador lo soporta (y si el usuario no pidió
 * menos movimiento); si no, cambia de golpe como siempre. */
function conFundido(actualizar: () => void): void {
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) { actualizar(); return; }
  document.startViewTransition(() => { actualizar(); });
}

/** Hook de Preact que devuelve la ruta actual y se actualiza al navegar. */
export function useRuta(): Ruta {
  const [ruta, setRuta] = useState<Ruta>(analizar(location.pathname));

  useEffect(() => {
    function onPopstate(): void {
      conFundido(() => setRuta(analizar(location.pathname)));
    }
    function onNavegar(): void {
      conFundido(() => setRuta(analizar(location.pathname)));
    }
    window.addEventListener('popstate', onPopstate);
    window.addEventListener('navegar', onNavegar);
    return () => {
      window.removeEventListener('popstate', onPopstate);
      window.removeEventListener('navegar', onNavegar);
    };
  }, []);

  return ruta;
}

/** Manejador para `<a>` internos: intercepta clics y usa el enrutador. */
export function alPulsarEnlace(e: MouseEvent): void {
  const target = e.currentTarget;
  if (!(target instanceof HTMLAnchorElement)) return;

  // Solo clic izquierdo sin modificadores.
  if (e.button !== 0) return;
  if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;

  const href = target.getAttribute('href');
  if (href !== null && href.startsWith('/')) {
    e.preventDefault();
    navegar(href);
  }
}
