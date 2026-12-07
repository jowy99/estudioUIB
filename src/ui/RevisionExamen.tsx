// Revisión de un examen ya hecho: sus preguntas falladas con la respuesta correcta y la teoría. Solo dentro de la app (sin ruta ni enlace público).
import { useEffect, useRef } from 'preact/hooks';
import type { Datos } from '../datos/useDatos.ts';
import type { Evento } from '../datos/eventos.ts';
import type { Actividad } from '../contenido/esquema.ts';
import { enunciado } from '../estudio/juego.ts';
import { destinoPorQue } from '../estudio/porque.ts';
import { alPulsarEnlace } from '../router.ts';
import { Md } from './Md.tsx';

const correcta = (a: Actividad): string => a.tipo === 'vf' ? (a.verdadera ? 'Verdadero' : 'Falso') : a.tipo === 'test' ? a.correcta : '';

export function RevisionExamen({ evento, datos, alCerrar }: { evento: Evento; datos: Datos; alCerrar: () => void }): preact.JSX.Element {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  const ids = Array.isArray(evento.datos.fallos) ? evento.datos.fallos.map(String) : null;
  const todas = datos.paquetes.flatMap(p => p.actividades);
  const falladas = (ids ?? []).map(id => todas.find(a => a.id === id)).filter((a): a is Actividad => a !== undefined);
  return (
    <dialog class="ex-rev" ref={ref} aria-label="Revisión del examen" onClose={alCerrar} onClick={e => { if (e.target === e.currentTarget) ref.current?.close(); }}>
      <div class="ex-rev-h"><h2>Revisión del examen</h2><button type="button" class="iconbtn" aria-label="Cerrar" onClick={() => ref.current?.close()}>✕</button></div>
      {ids === null
        ? <p class="ex-rev-vacio">Este examen se hizo antes de que se guardara el detalle de las preguntas.</p>
        : falladas.length === 0
          ? <p class="ex-rev-vacio">No fallaste ninguna pregunta cerrada. ¡Buen trabajo!</p>
          : <div class="ex-rev-lista">{falladas.map(a => (
              <details class="card ex-rev-it" key={a.id}>
                <summary><Md md={enunciado(a)} /></summary>
                <div class="ex-rev-cuerpo">
                  {correcta(a) && <p class="ex-rev-ok">Correcta: <Md md={correcta(a)} /></p>}
                  {(a.tipo === 'test' || a.tipo === 'vf') && <p><Md md={a.explicacion} /></p>}
                  <a class="linkish" href={destinoPorQue(a, datos.paquetes.flatMap(k => k.conceptos))} onClick={alPulsarEnlace}>Ver la teoría</a>
                </div>
              </details>))}
            </div>}
      {falladas.length > 0 && <a class="btn primary ex-rev-rep" href={`/jugar?tipo=test&ids=${falladas.map(a => a.id).join(',')}`} onClick={alPulsarEnlace}>Repasar estos {falladas.length} fallos</a>}
    </dialog>
  );
}
