// Juego «Encuentra la parte» a pantalla propia, fuera de los apuntes.
import './juego.css';
import { trocear } from '../contenido/markdown.ts';
import type { Datos } from '../datos/useDatos.ts';
import { navegar } from '../router.ts';
import { Diagrama } from '../ui/Diagrama.tsx';
import { Estado } from '../ui/Estado.tsx';

function Md({ md }: { md: string }) {
  return <>{trocear(md).map(t => {
    let el: preact.ComponentChild = t.texto;
    if (t.cursiva) el = <em>{el}</em>;
    if (t.negrita) el = <strong>{el}</strong>;
    return el;
  })}</>;
}

export function Parte({ datos }: { datos: Datos }): preact.JSX.Element {
  const id = new URLSearchParams(location.search).get('diagrama');
  const d = datos.paquetes.flatMap(p => p.diagramas).find(x => x.id === id);
  const salir = () => navegar('/juegos/parte');
  if (!d) return <Estado tipo="vacio" titulo="No encuentro ese dibujo" texto="Elige otro en Encuentra la parte." acciones={[{ texto: 'Ver dibujos', href: '/juegos/parte', principal: true }]} />;
  return (
    <div class="p-juego" style={{ '--c': '#0b7a75', '--cd': '#7fd3cc' }}>
      <div class="ghead"><button class="iconbtn" aria-label="Salir del juego" onClick={salir}>✕</button><span class="count">{d.titulo}</span></div>
      <Diagrama d={d} md={t => <Md md={t} />} juego={{ alSalir: salir }} />
    </div>
  );
}
