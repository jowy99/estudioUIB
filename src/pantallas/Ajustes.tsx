// Pantalla de ajustes: copia de seguridad y simulacros sugeridos.
import './ajustes.css';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Datos } from '../datos/useDatos.ts';
import { recargarDatos } from '../datos/useDatos.ts';
import { guardarAjuste } from '../datos/db.ts';
import { exportar, importar } from '../datos/copia.ts';
import { CONFIG_SIMULACROS, type ConfigSimulacros } from '../estudio/simulacros.ts';
import { CLAVE_SYNC, crearCuenta, estadoSync, reiniciarTodo, sincronizar } from '../datos/sincronizar.ts';
import { anadirSesion, PRINCIPAL, quitarSesion, sesionActiva, sesiones, activarSesion } from '../datos/sesiones.ts';

export function Ajustes({ datos }: { datos: Datos }): preact.JSX.Element {
  const fileRef = useRef<HTMLInputElement>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [err, setErr] = useState<Error | null>(null);
  const [clave, setClave] = useState('');
  const [verClave, setVerClave] = useState(false);
  const [estado, setEstado] = useState(estadoSync);
  const [nombreVer, setNombreVer] = useState('');
  const [claveVer, setClaveVer] = useState('');
  const [verClaveVer, setVerClaveVer] = useState(false);
  const [nombreAlta, setNombreAlta] = useState('');
  const [claveAlta, setClaveAlta] = useState('');
  const [errorAlta, setErrorAlta] = useState<string | null>(null);
  const [confirmarReinicio, setConfirmarReinicio] = useState(false);
  const [reiniciando, setReiniciando] = useState(false);
  const [errorReinicio, setErrorReinicio] = useState<string | null>(null);
  const cfg = datos.simulacros;
  const viendo = sesionActiva();

  useEffect(() => {
    const handler = () => setEstado(estadoSync());
    addEventListener('brot-sync', handler);
    return () => removeEventListener('brot-sync', handler);
  }, []);

  const guardarClave = () => { localStorage.setItem(CLAVE_SYNC, clave.trim()); void sincronizar(); };
  const olvidarClave = () => { localStorage.removeItem(CLAVE_SYNC); void sincronizar(); };
  const etiqueta = () => { const e = estadoSync(); switch (e.estado) { case 'al-dia': return 'Sincronizado'; case 'sin-clave': return 'Falta la clave o no es correcta'; case 'sin-conexion': return 'Sin conexión'; case 'sincronizando': return 'Sincronizando…'; case 'error': return 'No se pudo sincronizar'; default: return ''; } };
  const hayClave = typeof localStorage !== 'undefined' && localStorage.getItem(CLAVE_SYNC);
  const pegarClave = async () => { try { setClave((await navigator.clipboard.readText()).trim()); } catch { /* el navegador puede negar el permiso de portapapeles */ } };
  const pegarClaveVer = async () => { try { setClaveVer((await navigator.clipboard.readText()).trim()); } catch { /* el navegador puede negar el permiso de portapapeles */ } };

  function anadirYVer() {
    if (!nombreVer.trim() || claveVer.trim().length < 8) return;   // 8 = CLAVE_MINIMA del servidor (server/api.ts); solo evita un viaje de ida y vuelta en vano, el servidor manda
    const s = anadirSesion(nombreVer.trim(), claveVer.trim());
    activarSesion(s.id);
  }

  /** Crea tu cuenta con el nombre y la clave que elijas (o una fácil generada aquí si la dejas en blanco);
   * solo si el servidor lo permite (BROT_ALTA). */
  async function crearMiClave() {
    setErrorAlta(null);
    if (!nombreAlta.trim()) return;
    const nueva = claveAlta.trim() || crypto.randomUUID().replace(/-/g, '').slice(0, 10);
    if (nueva.length < 8) { setErrorAlta('La clave necesita al menos 8 caracteres.'); return; }
    try {
      await crearCuenta(nombreAlta.trim(), nueva);
      localStorage.setItem(CLAVE_SYNC, nueva);
      setClave(nueva);
      void sincronizar();
    } catch (e) { setErrorAlta(e instanceof Error ? e.message : 'no se pudo crear la cuenta'); }
  }

  /** Borra todo tu historial, aquí y en el servidor. Pide confirmar una vez antes de hacerlo. */
  async function reiniciarHistorial() {
    if (!confirmarReinicio) { setConfirmarReinicio(true); return; }
    setReiniciando(true); setErrorReinicio(null);
    try { await reiniciarTodo(); location.reload(); }
    catch (e) { setErrorReinicio(e instanceof Error ? e.message : 'no se pudo reiniciar'); setReiniciando(false); }
  }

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
        <p>Escribe tu clave para que tus dispositivos compartan tu progreso entre sí: si dos dispositivos usan la misma clave, van juntos; con claves distintas, cada uno va por su cuenta. Se guarda solo en este dispositivo y nunca se comparte con nadie más.</p>
        <div class="aj-fila">
          {verClave
            ? <input type="text" autocomplete="off" placeholder="Clave del servidor" value={clave} onInput={e => setClave((e.target as HTMLInputElement).value)} />
            : <input type="password" autocomplete="off" placeholder="Clave del servidor" value={clave} onInput={e => setClave((e.target as HTMLInputElement).value)} />}
          <button class="btn soft" type="button" onClick={pegarClave}>Pegar</button>
          <button class="btn soft" type="button" onClick={() => setVerClave(v => !v)}>{verClave ? 'Ocultar' : 'Mostrar'}</button>
          <button class="btn primary" onClick={guardarClave}>Guardar clave</button>
        </div>
        {estado.estado !== 'nunca' && <p class={estado.estado === 'al-dia' ? 'aj-ok' : estado.estado === 'sin-clave' || estado.estado === 'error' ? 'aj-err' : 'aj-info'}>{etiqueta()}</p>}
        {hayClave && <button class="btn soft" onClick={olvidarClave}>Olvidar clave</button>}
        {!hayClave && <>
          <p class="aj-sub">¿No tienes clave todavía? Pon tu nombre y, si quieres elegir tú la clave, escríbela (si la dejas en blanco, te creamos una fácil).</p>
          <div class="aj-fila">
            <input type="text" placeholder="Tu nombre (p. ej. Ana)" value={nombreAlta} onInput={e => setNombreAlta((e.target as HTMLInputElement).value)} />
            <input type="text" placeholder="Tu clave (opcional)" value={claveAlta} onInput={e => setClaveAlta((e.target as HTMLInputElement).value)} />
            <button class="btn soft" type="button" onClick={crearMiClave}>Crear mi clave</button>
          </div>
          {errorAlta && <p class="aj-err" role="alert">{errorAlta}</p>}
        </>}
      </section>

      <section class="card aj-card">
        <h2>Ver el progreso de otra persona</h2>
        <p>Para ayudar a alguien sin tocar tu propio progreso: pide su clave y añádela aquí. Verás su progreso en este dispositivo, pero de solo lectura — nunca se sube nada con su clave, así que no hay forma de estudiar «como ella» por error. Tu sesión sigue intacta y puedes volver cuando quieras.</p>
        {sesiones().length > 0 && <ul class="aj-sesiones">
          {sesiones().map(s => (
            <li key={s.id} class="aj-fila">
              <span>{s.nombre}{viendo?.id === s.id ? ' · viendo ahora' : ''}</span>
              {viendo?.id !== s.id && <button class="btn soft" onClick={() => activarSesion(s.id)}>Ver</button>}
              <button class="btn soft" onClick={() => quitarSesion(s.id)}>Quitar</button>
            </li>
          ))}
        </ul>}
        {viendo && <p class="aj-info">Ahora mismo estás viendo a <strong>{viendo.nombre}</strong>, de solo lectura.</p>}
        {viendo && <button class="btn primary" onClick={() => activarSesion(PRINCIPAL)}>Volver a mi sesión</button>}
        <div class="aj-fila">
          <input type="text" placeholder="Nombre (p. ej. Pareja)" value={nombreVer} onInput={e => setNombreVer((e.target as HTMLInputElement).value)} />
          {verClaveVer
            ? <input type="text" autocomplete="off" placeholder="Su clave" value={claveVer} onInput={e => setClaveVer((e.target as HTMLInputElement).value)} />
            : <input type="password" autocomplete="off" placeholder="Su clave" value={claveVer} onInput={e => setClaveVer((e.target as HTMLInputElement).value)} />}
          <button class="btn soft" type="button" onClick={pegarClaveVer}>Pegar</button>
          <button class="btn soft" type="button" onClick={() => setVerClaveVer(v => !v)}>{verClaveVer ? 'Ocultar' : 'Mostrar'}</button>
          <button class="btn soft" onClick={anadirYVer}>Añadir y ver</button>
        </div>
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

      {hayClave && <section class="card aj-card aj-peligro">
        <h2>Borrar todo mi historial</h2>
        <p>Borra tu progreso de este dispositivo y del servidor, sin marcha atrás. Solo afecta a tu clave: nadie más puede hacerlo por ti, y a nadie más le pasa nada.</p>
        {!confirmarReinicio
          ? <button class="btn danger" type="button" onClick={reiniciarHistorial}>Borrar todo mi historial</button>
          : <div class="aj-fila">
              <button class="btn danger" type="button" disabled={reiniciando} onClick={reiniciarHistorial}>{reiniciando ? 'Borrando…' : 'Sí, borrarlo todo'}</button>
              <button class="btn soft" type="button" disabled={reiniciando} onClick={() => setConfirmarReinicio(false)}>Cancelar</button>
            </div>}
        {errorReinicio && <p class="aj-err" role="alert">{errorReinicio}</p>}
      </section>}
    </div>
  );
}
