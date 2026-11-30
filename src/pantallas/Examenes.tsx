// Pantalla de fechas de examen.
import './examenes.css';
import { useState } from 'preact/hooks';
import type { Datos } from '../datos/useDatos.ts';
import { recargarDatos } from '../datos/useDatos.ts';
import { guardarAjuste } from '../datos/db.ts';
import { diasHasta, proximo, type FechaExamen } from '../estudio/examenes.ts';
import { PLAN_3 } from '../contenido/plan.ts';

export function Examenes({ datos }: { datos: Datos }): preact.JSX.Element {
  const [asig, setAsig] = useState<string>(PLAN_3[0]!.id);
  const [titulo, setTitulo] = useState<string>('Parcial');
  const [fecha, setFecha] = useState<string>('');

  const examenes = [...datos.examenes].sort((a, b) => a.fecha.localeCompare(b.fecha));

  function guardar() {
    if (!fecha) return;
    const nueva: FechaExamen = {
      id: crypto.randomUUID(),
      asignatura: asig,
      titulo: titulo.trim() || 'Examen',
      fecha,
    };
    void guardarAjuste('examenes', [...datos.examenes, nueva]);
    recargarDatos();
    setFecha('');
  }

  async function borrar(id: string) {
    await guardarAjuste('examenes', datos.examenes.filter(x => x.id !== id));
    recargarDatos();
  }

  function nombreAsignatura(asigId: string): string {
    return PLAN_3.find(a => a.id === asigId)?.nombre ?? asigId;
  }

  function textoDias(fechaStr: string): string {
    const d = diasHasta(fechaStr, new Date());
    if (d === 0) return 'Hoy';
    if (d === 1) return 'Mañana';
    if (d > 1) return `En ${d} días`;
    return 'Ya pasó';
  }

  return (
    <div class="p-examenes">
      <h1 class="ex-h1">Exámenes</h1>
      <p class="ex-sub">Añade tus fechas: Brot te avisará en Inicio y, más adelante, repartirá el estudio hasta ese día.</p>

      <section class="card ex-form" aria-labelledby="ex-nuevo">
        <h2 id="ex-nuevo">Añadir examen</h2>
        <label>
          Asignatura
          <select value={asig} onInput={e => setAsig((e.target as HTMLSelectElement).value)}>
            {PLAN_3.filter(a => a.semestre === 1).map(a => (
              <option value={a.id}>{a.nombre}</option>
            ))}
          </select>
        </label>
        <label>
          Nombre
          <input value={titulo} onInput={e => setTitulo((e.target as HTMLInputElement).value)} />
        </label>
        <label>
          Fecha
          <input type="date" value={fecha} onInput={e => setFecha((e.target as HTMLInputElement).value)} />
        </label>
        <button class="btn primary" disabled={!fecha} onClick={guardar}>Guardar</button>
      </section>

      <h2 class="ex-h2">Tus exámenes</h2>

      {examenes.length === 0
        ? <p class="ex-vacio">Todavía no has añadido ninguno.</p>
        : <ul class="ex-lista">
            {examenes.map(e => {
              const dias = textoDias(e.fecha);
              const fechaLarga = new Date(e.fecha + 'T12:00').toLocaleDateString('es-ES', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
              });
              return (
                <li class="card ex-item">
                  <span class="ex-dias">{dias}</span>
                  <span class="ex-t">
                    <b>{e.titulo}</b>
                    <small>{nombreAsignatura(e.asignatura)} · {fechaLarga}</small>
                  </span>
                  <button class="iconbtn" aria-label={`Borrar ${e.titulo}`} onClick={() => borrar(e.id)}>✕</button>
                </li>
              );
            })}
          </ul>
      }

      <p class="ex-nota">Los modos de examen (por temas y simulacro con tiempo) llegarán con el juego de preguntas.</p>
    </div>
  );
}
