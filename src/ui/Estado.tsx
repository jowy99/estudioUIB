// Pantallas de estado (404, vacío, pronto, error, sin conexión) con ilustración propia de Brot: un brote en su maceta.
import './estado.css';
import { alPulsarEnlace } from '../router.ts';

export type TipoEstado = '404' | 'vacio' | 'pronto' | 'error' | 'sin-conexion';
export interface Accion { texto: string; href?: string; onClick?: () => void; principal?: boolean }

/** Maceta común a todas las ilustraciones (viewBox 0 0 200 170). */
const Maceta = () => <>
  <ellipse class="es-sombra" cx="100" cy="160" rx="58" ry="7" />
  <path class="es-maceta" d="M58 108h84l-9 46a6 6 0 0 1-6 5H73a6 6 0 0 1-6-5z" />
  <rect class="es-borde" x="52" y="98" width="96" height="16" rx="6" />
  <path class="es-tierra" d="M60 104c12-5 26-5 40-2s28 3 40-2" />
</>;

function Ilustracion({ tipo }: { tipo: TipoEstado }) {
  return (
    <svg class="es-ilu" viewBox="0 0 200 170" aria-hidden="true">
      {tipo === '404' && <>
        <text class="es-cod" x="100" y="46" text-anchor="middle">404</text>
        <Maceta />
        {/* brote que se asoma buscando el camino */}
        <path class="es-tallo" d="M100 100c0-14 4-24 14-30" />
        <path class="es-hoja" d="M114 70c4-12 16-16 26-14-2 11-12 19-26 14z" />
        <path class="es-hoja es-hoja2" d="M104 86c-10-8-22-6-28 0 8 7 20 7 28 0z" />
        <circle class="es-punto" cx="150" cy="78" r="3" /><circle class="es-punto" cx="160" cy="70" r="2" />
      </>}
      {tipo === 'vacio' && <>
        <Maceta />
        <ellipse class="es-semilla" cx="100" cy="96" rx="8" ry="5" />
        <path class="es-linea" d="M70 70h60M80 56h40" />
      </>}
      {tipo === 'pronto' && <>
        <Maceta />
        <path class="es-tallo" d="M100 100V74" />
        <path class="es-hoja" d="M100 80c-4-10-14-14-22-12 2 9 10 15 22 12z" />
        <path class="es-hoja es-hoja2" d="M100 76c4-10 14-14 22-12-2 9-10 15-22 12z" />
        <circle class="es-reloj" cx="150" cy="46" r="18" /><path class="es-aguja" d="M150 36v10l7 5" />
      </>}
      {tipo === 'error' && <>
        <Maceta />
        <path class="es-tallo" d="M100 100c0-16-2-26 10-34" />
        <path class="es-hoja es-mustia" d="M110 66c-2 14-12 20-22 20 2-11 10-19 22-20z" />
        <path class="es-gota" d="M134 52c4 6 6 9 6 12a6 6 0 0 1-12 0c0-3 2-6 6-12z" />
      </>}
      {tipo === 'sin-conexion' && <>
        <Maceta />
        <path class="es-tallo" d="M100 100V78" />
        <path class="es-hoja" d="M100 84c-4-10-14-14-22-12 2 9 10 15 22 12z" />
        <path class="es-nube" d="M60 50a14 14 0 0 1 27-6 11 11 0 0 1 20 7 9 9 0 0 1-2 18H63a10 10 0 0 1-3-19z" />
        <path class="es-raya" d="M62 34l52 44" />
      </>}
    </svg>
  );
}

export function Estado({ tipo, titulo, texto, acciones = [] }: { tipo: TipoEstado; titulo: string; texto: string; acciones?: Accion[] }): preact.JSX.Element {
  return (
    <section class={`estado es-${tipo}`} aria-labelledby="es-t">
      <Ilustracion tipo={tipo} />
      <h1 id="es-t" class="es-titulo">{titulo}</h1>
      <p class="es-texto">{texto}</p>
      {acciones.length > 0 && <div class="es-acciones">
        {acciones.map(a => a.href
          ? <a class={`btn ${a.principal ? 'primary' : 'soft'}`} href={a.href} onClick={alPulsarEnlace}>{a.texto}</a>
          : <button class={`btn ${a.principal ? 'primary' : 'soft'}`} onClick={a.onClick}>{a.texto}</button>)}
      </div>}
    </section>
  );
}
