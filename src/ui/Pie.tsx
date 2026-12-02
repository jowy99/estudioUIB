// Pie de página discreto, solo en escritorio (ver pie.css).
import './pie.css';
import { Icono } from './Iconos.tsx';

export function Pie(): preact.JSX.Element {
  return (
    <footer class="pie">
      <div class="pie-in">
        <span class="pie-marca">
          <span class="logo"><Icono id="i-sprout" /></span>
          Brot
        </span>
        <span class="pie-txt">Estudio de 3.º GEIP · UIB</span>
      </div>
    </footer>
  );
}
