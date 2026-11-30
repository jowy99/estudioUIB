import { useState } from 'preact/hooks';
import './tarjetas.css';

export interface Tarjeta { id: string; frente: string; dorso: string }

export function Tarjetas({ tarjetas, md }: { tarjetas: Tarjeta[]; md: (t: string) => preact.ComponentChild }): preact.JSX.Element | null {
  const [girados, setGirados] = useState<Set<string>>(new Set());

  if (tarjetas.length === 0) return null;

  const total = tarjetas.length;
  const vistas = girados.size;

  const alternar = (id: string) => {
    setGirados(prev => {
      const siguiente = new Set(prev);
      if (siguiente.has(id)) siguiente.delete(id);
      else siguiente.add(id);
      return siguiente;
    });
  };

  return (
    <section class="tarjetas" aria-labelledby="tj-h">
      <div class="tj-cab">
        <h3 id="tj-h">Lo esencial</h3>
        <span class="tj-cuenta">{vistas} de {total} vistas</span>
      </div>
      <p class="tj-ayuda">Piensa la definición y toca la tarjeta para comprobarla.</p>
      <ul class="tj-lista">
        {tarjetas.map(t => {
          const girada = girados.has(t.id);
          return (
            <li key={t.id}>
              <button
                type="button"
                class="tj"
                aria-pressed={girada ? 'true' : 'false'}
                aria-label={girada ? `${t.frente}: volver` : `${t.frente}: ver definición`}
                onClick={() => alternar(t.id)}
              >
                <span class="tj-cara tj-frente">
                  <b>{t.frente}</b>
                  <small>Toca para girar</small>
                </span>
                <span class="tj-cara tj-dorso">{md(t.dorso)}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
