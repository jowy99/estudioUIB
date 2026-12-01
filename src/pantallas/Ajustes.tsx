// Pantalla de ajustes: copia de seguridad y simulacros sugeridos.
import './ajustes.css';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Datos } from '../datos/useDatos.ts';
import { recargarDatos } from '../datos/useDatos.ts';
import { guardarAjuste } from '../datos/db.ts';
import { exportar, importar } from '../datos/copia.ts';
import { CONFIG_SIMULACROS, type ConfigSimulacros } from '../estudio/simulacros.ts';
import { CLAVE_SYNC, estadoSync, sincronizar } from '../datos/sincronizar.ts';

export function Ajustes({ datos }: { datos: Datos }): preact.JSX.Element {
  const fileRef = useRef<HTMLInputElement>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [err, setErr] = useState<Error | null>(null);
  const [clave, setClave] = useState('');
  const [estado, setEstado] = useState(estadoSync);
  const cfg = datos.simulacros;

  useEffect(() => {
    const handler = () => setEstado(estadoSync());
    addEventListener('brot-sync', handler);
    return () => removeEventListener('brot-sync', handler);
  }, []);

  const guardarClave = () => { localStorage.setItem(CLAVE_SYNC, clave.trim()); void sincronizar(); };
  const olvidarClave = () => { localStorage.removeItem(CLAVE_SYNC); void sincronizar(); };
  const etiqueta = () => { const e = estadoSync(); switch (e.estado) { case 'al-dia': return 'Sincronizado'; case 'sin-clave': return 'Falta la clave o no es correcta'; case 'sin-conexion': return 'Sin conexión'; case 'sincronizando': return 'Sincronizando…'; case 'error': return 'No se pudo sincronizar'; default: return ''; } };
  const hayClave = typeof localStorage !== 'undefined' && localStorage.getItem(CLAVE_SYNC);

  async function descargar() {
    setOk(null); setErr(null);
    try {
      const t = await exportar();
      const blob = new Blob([t], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url;
      a.download = `brot-copia-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) { setErr(e instanceof Error ? e : new Error(String(e))); }
  }

  async function restaurar() {
    fileRef.current?.click();
  }

  async function onFile(f: File) {
    setOk(null); setErr(null);
    try {
      const n = await importar(await f.text());
      recargarDatos();
      setOk(`Copia restaurada: ${n} registros nuevos.`);
    } catch (e) { setErr(e instanceof Error ? e : new Error(String(e))); }
  }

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
    <div class="p-ajustes">
      <h1 class="aj-h1">Ajustes</h1>
      <p class="aj-sub">Tus datos y cómo te ayuda Brot.</p>

      <section class="card aj-card">
        <h2>Sincronización</h2>
        <p>Para que tus dispositivos compartan progreso, escribe la clave de tu servidor. Se guarda solo en este dispositivo.</p>
        <div class="aj-fila">
          <input type="password" autocomplete="off" placeholder="Clave del servidor" value={clave} onInput={e => setClave((e.target as HTMLInputElement).value)} />
          <button class="btn primary" onClick={guardarClave}>Guardar clave</button>
        </div>
        {estado.estado !== 'nunca' && <p class={`aj-ok${estado.estado === 'error' || estado.estado === 'sin-clave' ? '' : ''}`} style={{ color: estado.estado === 'al-dia' ? 'var(--ok)' : estado.estado === 'sin-clave' ? 'var(--aviso)' : 'inherit' }}>{etiqueta()}</p>}
        {hayClave && <button class="btn soft" onClick={olvidarClave}>Olvidar clave</button>}
      </section>

      <section class="card aj-card">
        <h2>Copia de seguridad</h2>
        <p>Tu progreso, notas, subrayados y simulacros se guardan en este dispositivo y se sincronizan con tu servidor. Guarda también una copia por si acaso.</p>
        <div class="aj-botones">
          <button class="btn primary" onClick={descargar}>Descargar copia</button>
          <button class="btn soft" onClick={restaurar}>Restaurar copia</button>
        </div>
        <input type="file" accept="application/json" ref={fileRef} hidden
          onChange={e => { const f = (e.target as HTMLInputElement).files?.[0]; if (f) onFile(f); }} />
        {ok && <p class="aj-ok" role="status">{ok}</p>}
        {err && <p class="aj-err" role="alert">{err.message}</p>}
      </section>

      <section class="card aj-card">
        <h2>Simulacros sugeridos</h2>
        <div class="aj-fila">
          <label>
            <input type="checkbox" role="switch" checked={cfg.activo}
              onChange={e => cambiaActivo((e.target as HTMLInputElement).checked)} />
            Sugerirme cuándo hacer un simulacro
          </label>
        </div>
        {cfg.activo && <>
          <div class="aj-fila">
            <span>Repasar cada tema a los</span>
            {cfg.intervalos.map((v, i) => (
              <input type="number" min={1} max={90} value={v}
                onInput={e => {
                  const val = Math.max(1, Math.min(90, Number((e.target as HTMLInputElement).value)) || v);
                  const nuevos = [...cfg.intervalos]; nuevos[i] = val;
                  cambiaIntervalos(nuevos);
                }} />
            ))}
            <span>días</span>
          </div>
          <div class="aj-fila">
            <span>Simulacro general cada</span>
            <input type="number" min={1} max={90} value={cfg.general}
              onInput={e => cambiaGeneral(Math.max(1, Math.min(90, Number((e.target as HTMLInputElement).value)) || cfg.general))} />
            <span>días</span>
          </div>
          <div class="aj-fila">
            <span>Si saco menos de</span>
            <input type="number" min={1} max={10} step={0.5} value={cfg.aprobado}
              onInput={e => cambiaAprobado(Number((e.target as HTMLInputElement).value))} />
            <span>, repetir a los</span>
            <input type="number" min={1} max={90} value={cfg.repetir}
              onInput={e => cambiaRepetir(Math.max(1, Math.min(90, Number((e.target as HTMLInputElement).value)) || cfg.repetir))} />
            <span>días</span>
          </div>
          <div class="aj-botones">
            <button class="btn soft" onClick={restauraValores}>Volver a los valores recomendados</button>
          </div>
        </>}
      </section>
    </div>
  );
}
