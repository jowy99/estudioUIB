// Pantalla final común de los juegos nuevos (mismo aspecto que la de Partida; va dentro de .p-juego).
import { alPulsarEnlace } from '../router.ts';

export function Resultado({ aciertos, total, volver, nombre, children }: { aciertos: number; total: number; volver: string; nombre: string; children?: preact.ComponentChildren }) {
  const pct = total ? Math.round(aciertos / total * 100) : 0;
  return (
    <section class="screen on" aria-labelledby="r-h">
      <div class="card res-top">
        <div class="bigring" style={{ '--v': pct }}><b>{pct} %<small>aciertos</small></b></div>
        <h1 id="r-h">{pct >= 80 ? '¡Muy bien!' : pct >= 50 ? 'Vas por buen camino' : 'A repasar un poco'}</h1>
        <p>{aciertos} de {total} correctas.</p>
      </div>
      {children}
      <div class="res-actions">
        <button class="btn primary" onClick={() => location.reload()}>Jugar otra vez</button>
        <a class="btn soft" href={volver} onClick={alPulsarEnlace}>Volver a {nombre}</a>
      </div>
    </section>
  );
}
