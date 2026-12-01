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

  return (
    <section class="card se-bloque p-simulacros" aria-labelledby="se-sim">
      <h2 id="se-sim">Simulacros sugeridos</h2>
      <p>Brot te avisa cuándo conviene repasar un tema o hacerte un simulacro de examen, según estos tiempos.</p>
      <div class="aj-fila">
        <label>
          <input type="checkbox" role="switch" checked={cfg.activo}
            onChange={e => cambiaActivo((e.target as HTMLInputElement).checked)} />
          Sugerirme cuándo hacer un simulacro
        </label>
      </div>
      {cfg.activo && <>
        <p class="aj-sub">Repasar cada tema varias veces desde que lo acabas: primero a los días de la izquierda, luego a los de después, y así.</p>
        <div class="aj-fila">
          <span>Repasar a los:</span>
          {cfg.intervalos.map((v, i) => (
            <span class="aj-repaso" key={i}>
              <small>{i === 0 ? '1.º repaso' : `${i + 1}.º`}</small>
              <input type="number" min={1} max={90} value={v}
                aria-label={`Repaso número ${i + 1}, en días`}
                onInput={e => {
                  const val = Math.max(1, Math.min(90, Number((e.target as HTMLInputElement).value)) || v);
                  const nuevos = [...cfg.intervalos]; nuevos[i] = val;
                  cambiaIntervalos(nuevos);
                }} />
            </span>
          ))}
          <span>días</span>
        </div>
        <p class="aj-sub">Además de esos repasos, un simulacro con todo el temario de vez en cuando:</p>
        <div class="aj-fila">
          <span>Simulacro general cada</span>
          <input type="number" min={1} max={90} value={cfg.general}
            onInput={e => cambiaGeneral(Math.max(1, Math.min(90, Number((e.target as HTMLInputElement).value)) || cfg.general))} />
          <span>días</span>
        </div>
        <p class="aj-sub">Si un simulacro te sale mal, Brot te lo vuelve a sugerir antes:</p>
        <div class="aj-fila">
          <span>Si saco menos de</span>
          <input type="number" min={1} max={10} step={0.5} value={cfg.aprobado}
            onInput={e => cambiaAprobado(Number((e.target as HTMLInputElement).value))} />
          <span>sobre 10, repetir a los</span>
          <input type="number" min={1} max={90} value={cfg.repetir}
            onInput={e => cambiaRepetir(Math.max(1, Math.min(90, Number((e.target as HTMLInputElement).value)) || cfg.repetir))} />
          <span>días</span>
        </div>
        <div class="aj-botones">
          <button class="btn soft" onClick={restauraValores}>Volver a los valores recomendados</button>
        </div>
      </>}
    </section>
  );
}
