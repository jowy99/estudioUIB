import type { JSX } from 'preact';
import { alPulsarEnlace } from '../router.ts';
import { Icono } from './Iconos.tsx';
import './nav-contexto.css';

export function NavContexto({ href, texto }: { href: string; texto: string }): JSX.Element {
  return (
    <a class="nvc nvc-a" href={href} onClick={alPulsarEnlace} aria-label={'Volver a ' + texto}>
      <Icono id="i-arrow" />
      <span class="nvc-t">{texto}</span>
    </a>
  );
}
