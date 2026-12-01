// Navegación · barra superior, cabecera móvil y barra inferior.
import type { JSX } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { alPulsarEnlace } from '../router.ts';
import { Icono } from './Iconos.tsx';

/** Sección actual de la aplicación. */
export type Seccion = 'inicio' | 'estudiar' | 'juegos' | 'examenes' | 'errores' | 'apuntes';

const APARTADOS: { seccion: Seccion; texto: string; href: string; icono: string }[] = [
  { seccion: 'inicio',  texto: 'Inicio',  href: '/',         icono: 'i-home' },
  { seccion: 'estudiar', texto: 'Estudiar', href: '/estudiar', icono: 'i-study' },
  { seccion: 'juegos',  texto: 'Juegos',  href: '/juegos',   icono: 'i-games' },
  { seccion: 'examenes', texto: 'Exámenes', href: '/examenes', icono: 'i-exam' },
  { seccion: 'errores', texto: 'Errores', href: '/errores',  icono: 'i-errors' },
  { seccion: 'apuntes', texto: 'Apuntes', href: '/apuntes',  icono: 'i-notes' },
];

/** Cambia el tema entre 'light' y 'dark' y lo guarda en localStorage. */
export function alternarTema(): void {
  const root = document.documentElement;
  const nuevo = root.dataset.theme === 'light' ? 'dark' : 'light';
  // Sin transiciones durante el cambio: si no, las tarjetas pasan un instante por colores mezclados
  root.classList.add('sin-transicion');
  root.dataset.theme = nuevo;
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('sin-transicion')));
  try {
    localStorage.setItem('tema', nuevo);
  } catch {
    // Ignorar errores de localStorage.
  }
}

/** Botón de cambio de tema. */
export function BotonTema(): JSX.Element {
  return (
    <button class="iconbtn" onClick={alternarTema} aria-label="Cambiar entre tema claro y oscuro">
      <Icono id="i-sun" clase="sun" />
      <Icono id="i-moon" clase="moon" />
    </button>
  );
}

/** Barra superior de navegación. */
export function BarraSuperior({ actual, errores }: { actual: Seccion | null; errores: number }): JSX.Element {
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const header = headerRef.current as HTMLElement | null;
    if (!header) return;

    function onScroll(): void {
      header?.classList.toggle('scrolled', window.scrollY > 4);
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    return () => {
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  return (
    <header class="top" id="top" ref={headerRef}>
      <a class="brand" href="/" aria-label="Brot, inicio" onClick={alPulsarEnlace}>
        <span class="logo">
          <Icono id="i-sprout" />
        </span>
        Brot
      </a>
      <nav class="pill" aria-label="Principal">
        {APARTADOS.filter(({ seccion }) => seccion !== 'errores').map(({ seccion, texto, href, icono }) => (
          <a
            href={href}
            onClick={alPulsarEnlace}
            aria-current={actual === seccion ? 'page' : undefined}
          >
            <Icono id={icono} />
            {texto}
            {seccion === 'inicio' && errores > 0
              ? <span class="badge" aria-label={`${errores} ${errores === 1 ? "error pendiente" : "errores pendientes"}`}>{errores}</span>
              : null}
          </a>
        ))}
      </nav>
      <button class="iconbtn" type="button" onClick={() => dispatchEvent(new Event('abrir-buscador'))} aria-label="Buscar (⌘K)" title="Buscar (⌘K)"><Icono id="i-search" /></button>
      <BotonTema />
      <a class="iconbtn" href="/ajustes" onClick={alPulsarEnlace} aria-label="Ajustes" title="Ajustes"><Icono id="i-settings" /></a>
    </header>
  );
}

/** Cabecera para dispositivos móviles. */
export function CabeceraMovil(): JSX.Element {
  return (
    <div class="mhead">
      <a class="brand" href="/" aria-label="Brot, inicio" onClick={alPulsarEnlace}>
        <span class="logo">
          <Icono id="i-sprout" />
        </span>
        Brot
      </a>
      <span style={{ display: 'flex', gap: 8 }}>
        <button class="iconbtn" type="button" onClick={() => dispatchEvent(new Event('abrir-buscador'))} aria-label="Buscar (⌘K)" title="Buscar (⌘K)"><Icono id="i-search" /></button>
        <BotonTema />
        <a class="iconbtn" href="/ajustes" onClick={alPulsarEnlace} aria-label="Ajustes" title="Ajustes"><Icono id="i-settings" /></a>
      </span>
    </div>
  );
}

/** Barra inferior de navegación (sin Errores). */
export function BarraInferior({ actual, errores }: { actual: Seccion | null; errores: number }): JSX.Element {
  return (
    <nav class="tabs" aria-label="Principal">
      {APARTADOS.filter(({ seccion }) => seccion !== 'errores').map(({ seccion, texto, href, icono }) => (
        <a
          key={seccion}
          href={href}
          onClick={alPulsarEnlace}
          aria-label={seccion === 'inicio' && errores > 0 ? `${texto}, ${errores} ${errores === 1 ? "error pendiente" : "errores pendientes"}` : texto}
          title={texto}
          aria-current={actual === seccion ? 'page' : undefined}
        >
          <Icono id={icono} />
          {seccion === 'inicio' && errores > 0 ? <span class="badge" aria-hidden="true">{errores}</span> : null}
          <span class="sr">{texto}</span>
        </a>
      ))}
    </nav>
  );
}

