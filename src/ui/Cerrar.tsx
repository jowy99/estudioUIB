// Cerrar · botón ✕ para salir de un juego (opción A de #28: círculo violeta suave).
import type { JSX } from 'preact';

export function Cerrar({ onClick, etiqueta = 'Salir del juego' }: { onClick: () => void; etiqueta?: string }): JSX.Element {
  return (
    <button class="cerrar" type="button" aria-label={etiqueta} onClick={onClick}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
    </button>
  );
}
