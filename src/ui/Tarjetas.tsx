import { useState } from 'preact/hooks';
import './tarjetas.css';
import { registrar } from '../datos/db.ts';
import { idTarjeta } from '../estudio/mazo.ts';

export interface Tarjeta { id: string; frente: string; dorso: string; estado?: string }

export function Tarjetas({ tarjetas, md, valorar }: { tarjetas: Tarjeta[]; md: (t: string) => preact.ComponentChild; valorar?: boolean }): preact.JSX.Element | null {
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

  if (valorar) {
    const ids = tarjetas.map(t => t.id);
    const [sabidas, setSabidas] = useState<Set<string>>(new Set());
    const [orden, setOrden] = useState<string[]>(ids);

    const restantes = orden.filter(id => !sabidas.has(id));

    const sabido = async (id: string) => {
      await registrar('respuesta', { actividad: idTarjeta(id), conceptos: [id], acierto: true });
      setSabidas(prev => {
        const siguiente = new Set(prev);
        siguiente.add(id);
        return siguiente;
      });
    };

    const repasar = async (id: string) => {
      await registrar('respuesta', { actividad: idTarjeta(id), conceptos: [id], acierto: false });
      setGirados(prev => {
        const siguiente = new Set(prev);
        siguiente.delete(id);
        return siguiente;
      });
      setOrden(prev => {
        const siguiente = prev.filter(i => i !== id);
        return [...siguiente, id];
      });
    };

    const reiniciar = () => {
      setSabidas(new Set());
      setOrden(ids);
    };

    const [pagina, setPagina] = useState(12);

    const visibles = restantes.slice(0, pagina);
    const mas = restantes.length - pagina;

    return (
      <section class="tarjetas" aria-labelledby="tj-h">
        <div class="tj-cab">
          <h3 id="tj-h">Lo esencial</h3>
          <p class="tj-cuenta">Te quedan {restantes.length} · sabes {sabidas.size}</p>
        </div>
        <p class="tj-ayuda">Piensa la definición y toca la tarjeta para comprobarla.</p>
        {restantes.length === 0 ? (
          <>
            <p class="tj-fin">¡Las sabes todas!</p>
            <button class="btn soft" onClick={reiniciar}>Empezar de nuevo</button>
          </>
        ) : (
          <>
            <ul class="tj-lista">
              {visibles.map(id => {
                const t = tarjetas.find(c => c.id === id)!;
                const girada = girados.has(id);
                return (
                  <li key={t.id}>
                    <button
                      type="button"
                      class="tj"
                      aria-pressed={girada ? 'true' : 'false'}
                      aria-label={girada ? `${t.frente}: volver` : `${t.frente}: ver definición`}
                      onClick={() => alternar(id)}
                    >
                      <span class="tj-cara tj-frente">
                        <b>{t.frente}</b>
                        {t.estado === 'toca' && <span class="tj-toca">Toca hoy</span>}
                        <small>Toca para girar</small>
                      </span>
                      <span class="tj-cara tj-dorso">{md(t.dorso)}</span>
                    </button>
                    {girada && (
                      <div class="tj-botones">
                        <button class="btn soft" onClick={() => repasar(id)}>Repasar</button>
                        <button class="btn primary" onClick={() => sabido(id)}>Lo sé</button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
            {mas > 0 && <button class="btn soft tj-mas" onClick={() => setPagina(p => p + 12)}>Ver {mas} más</button>}
          </>
        )}
      </section>
    );
  }

  const [pagina, setPagina] = useState(12);
  const visibles = tarjetas.slice(0, pagina);
  const mas = tarjetas.length - pagina;

  return (
    <section class="tarjetas" aria-labelledby="tj-h">
      <div class="tj-cab">
        <h3 id="tj-h">Lo esencial</h3>
        <span class="tj-cuenta">{vistas} de {total} vistas</span>
      </div>
      <p class="tj-ayuda">Piensa la definición y toca la tarjeta para comprobarla.</p>
      <ul class="tj-lista">
        {visibles.map(t => {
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
                  {t.estado === 'toca' && <span class="tj-toca">Toca hoy</span>}
                  <small>Toca para girar</small>
                </span>
                <span class="tj-cara tj-dorso">{md(t.dorso)}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {mas > 0 && <button class="btn soft tj-mas" onClick={() => setPagina(p => p + 12)}>Ver {mas} más</button>}
    </section>
  );
}
