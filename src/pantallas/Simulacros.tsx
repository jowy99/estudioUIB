// Simulacros sugeridos: configuración que se muestra dentro de «Tu semana».
import './simulacros.css';
import type { Datos } from '../datos/useDatos.ts';
import { recargarDatos } from '../datos/useDatos.ts';
import { guardarAjuste } from '../datos/db.ts';
import { CONFIG_SIMULACROS, type ConfigSimulacros } from '../estudio/simulacros.ts';

export function Simulacros({ datos }: { datos: Datos }): preact.JSX.Element {
  const cfg = datos.simulacros;

  function cambiaActivo(v: boolean) {
    const nuevo: ConfigSimulacros = { ...cfg, activo: v };
    void guardarAjuste('simulacros', nuevo);
    recargarDatos();
  }

  function cambiaIntervalos(v: number[]) {
    const nuevo: ConfigSimulacros = { ...cfg, intervalos: v };
    void guardarAjuste('simulacros', nuevo);
    recargarDatos();
  }

  function cambiaGeneral(v: number) {
    const nuevo: ConfigSimulacros = { ...cfg, general: v };
    void guardarAjuste('simulacros', nuevo);
    recargarDatos();
  }

  function cambiaAprobado(v: number) {
    const nuevo: ConfigSimulacros = { ...cfg, aprobado: v };
    void guardarAjuste('simulacros', nuevo);
    recargarDatos();
  }

  function cambiaRepetir(v: number) {
    const nuevo: ConfigSimulacros = { ...cfg, repetir: v };
    void guardarAjuste('simulacros', nuevo);
    recargarDatos();
  }

  function restauraValores() {
    void guardarAjuste('simulacros', CONFIG_SIMULACROS);
    recargarDatos();
  }

  const num = (v: number, min: number, max: number, alCambiar: (n: number) => void, etiqueta: string, paso = 1) => (
    <input type="number" inputMode="decimal" min={min} max={max} step={paso} value={v} aria-label={etiqueta}
      onInput={e => alCambiar(Math.max(min, Math.min(max, Number((e.target as HTMLInputElement).value) || v)))} />
  );

  return (
    <section class="card se-bloque p-simulacros" aria-labelledby="se-sim">
      <h2 id="se-sim">Simulacros sugeridos</h2>
      <p>Brot te avisa cuándo conviene repasar un tema o hacerte un simulacro de examen.</p>
      <label class="sim-fila">
        <span>Sugerirme cuándo hacer un simulacro</span>
        <input type="checkbox" role="switch" checked={cfg.activo}
          onChange={e => cambiaActivo((e.target as HTMLInputElement).checked)} />
      </label>
      {cfg.activo && <>
        <div class="sim-grupo">
          <h3>Repasar cada tema</h3>
          <p>Días que pasan desde que lo acabas hasta cada repaso.</p>
          <div class="sim-repasos">
            {cfg.intervalos.map((v, i) => (
              <label class="sim-campo" key={i}>
                <small>{i + 1}.º</small>
                {num(v, 1, 90, n => { const nuevos = [...cfg.intervalos]; nuevos[i] = n; cambiaIntervalos(nuevos); }, `Repaso número ${i + 1}, en días`)}
              </label>
            ))}
          </div>
        </div>
        <div class="sim-grupo">
          <h3>Simulacro general</h3>
          <label class="sim-fila">
            <span>Cada cuántos días</span>
            {num(cfg.general, 1, 90, cambiaGeneral, 'Simulacro general, cada cuántos días')}
          </label>
        </div>
        <div class="sim-grupo">
          <h3>Si un simulacro sale mal</h3>
          <label class="sim-fila">
            <span>Nota mínima (sobre 10)</span>
            {num(cfg.aprobado, 1, 10, cambiaAprobado, 'Nota mínima sobre 10', 0.5)}
          </label>
          <label class="sim-fila">
            <span>Repetirlo a los (días)</span>
            {num(cfg.repetir, 1, 90, cambiaRepetir, 'Repetir a los días')}
          </label>
        </div>
        <button class="btn soft sim-restaurar" onClick={restauraValores}>Volver a los valores recomendados</button>
      </>}
    </section>
  );
}
