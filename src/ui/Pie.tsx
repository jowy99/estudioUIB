// Pie de página discreto, solo en escritorio (ver pie.css).
import './pie.css';
import { Icono } from './Iconos.tsx';

export function Pie(): preact.JSX.Element {
  const atajo = /Mac|iPhone|iPad/.test(navigator.userAgent) ? '⌘K' : 'Ctrl K';
  return (
    <footer class="pie">
      <div class="pie-in">
        <span class="pie-marca">
          <span class="logo"><Icono id="i-sprout" /></span>
          Brot
          <span class="pie-txt">Estudio de 3.º GEIP · UIB</span>
        </span>
        <button type="button" class="pie-buscar" onClick={() => dispatchEvent(new Event('abrir-buscador'))}>
          Buscar <kbd>{atajo}</kbd>
        </button>
      </div>
    </footer>
  );
}
