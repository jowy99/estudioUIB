import { useEffect, useRef, useState } from 'preact/hooks';
import {
  estadoPush,
  activarPush,
  desactivarPush,
  guardarHorarioPush,
  CLAVE_HORARIO,
} from '../datos/push-cliente.ts';
import type { EstadoPush } from '../datos/push-cliente.ts';
import {
  DIAS,
  leerHorario,
  totalSemanal,
  conHora,
  copiarADias,
} from '../estudio/avisos.ts';
import { CLAVE_SYNC } from '../datos/sincronizar.ts';
import { alPulsarEnlace } from '../router.ts';
import './avisos.css';

const HORA_NUEVA_DEFECTO = '19:00';

function notaAviso(estado: EstadoPush, horario: string[][]): string {
  const total = totalSemanal(horario);
  switch (estado) {
    case 'desactivado':
      return 'Te avisamos a las horas que elijas para que estudies un rato.';
    case 'activado':
      return `${total} aviso${total !== 1 ? 's' : ''} por semana.`;
    case 'bloqueado':
      return 'Has bloqueado los avisos de Brot en este navegador. Actívalos en los ajustes del navegador o del sistema.';
    case 'instalar':
      return 'En iPhone y iPad los avisos solo funcionan con Brot instalada: pulsa Compartir y «Añadir a pantalla de inicio», y vuelve a abrirla desde allí.';
    case 'no-soportado':
      return 'Este navegador no admite avisos.';
    case 'sin-servidor':
      return 'Une este dispositivo a tu cuenta para poder activar los avisos.';
  }
}

export function TarjetaAvisos(): preact.JSX.Element | null {
  const [estado, setEstado] = useState<EstadoPush | null>(null);
  const [activado, setActivado] = useState(false);
  const [horario, setHorario] = useState(() => leerHorario(localStorage.getItem(CLAVE_HORARIO)));
  const [cargandoSwitch, setCargandoSwitch] = useState(false);
  const [error, setError] = useState('');
  const [horaEdicion, setHoraEdicion] = useState<Record<number, string>>({});
  const [diaSel, setDiaSel] = useState(() => (new Date().getDay() + 6) % 7);
  const dialogo = useRef<HTMLDialogElement>(null);

  const abrir = () => { const d = dialogo.current; if (d && !d.open) d.showModal(); };
  const cerrar = () => dialogo.current?.close();

  const copiarATodos = () => {
    const nuevo = copiarADias(horario, diaSel);
    setHorario(nuevo);
    guardarHorarioPush(nuevo).then((ok) => {
      if (!ok) setError('No se ha podido guardar el horario. Inténtalo de nuevo.');
    });
  };

  useEffect(() => {
    let cancel = false;
    estadoPush().then((s) => {
      if (cancel) return;
      setEstado(s);
      if (s === 'activado') setActivado(true);
    });
    return () => { cancel = true; };
  }, []);

  const sinClave = estado === 'sin-servidor' && localStorage.getItem(CLAVE_SYNC) === null;
  if (estado === null || (estado === 'sin-servidor' && !sinClave)) return null;

  const muestraSwitch = estado === 'desactivado' || estado === 'activado';

  const activar = async () => {
    setCargandoSwitch(true);
    const resultado = await activarPush(horario);
    setCargandoSwitch(false);
    if (resultado === 'ok') {
      setActivado(true);
      setEstado('activado');
    } else if (resultado === 'denegado') {
      setEstado('bloqueado');
    } else {
      setError('No se han podido activar los avisos. Inténtalo de nuevo más tarde.');
    }
  };

  const desactivar = async () => {
    setCargandoSwitch(true);
    await desactivarPush();
    setCargandoSwitch(false);
    setActivado(false);
    setEstado('desactivado');
  };

  const quitarHora = (dia: number, hora: string) => {
    const nuevo = horario.map((d, i) => i === dia ? d.filter(hh => hh !== hora) : [...d]);
    setHorario(nuevo);
    guardarHorarioPush(nuevo).then((ok) => {
      if (!ok) setError('No se ha podido guardar el horario. Inténtalo de nuevo.');
    });
  };

  const anadirHora = (dia: number) => {
    const valor = horaEdicion[dia] || HORA_NUEVA_DEFECTO;
    if (horario[dia]!.length >= 6) return;
    const nuevo = conHora(horario, dia, valor);
    if (nuevo === horario) return;
    setHorario(nuevo);
    guardarHorarioPush(nuevo).then((ok) => {
      if (!ok) setError('No se ha podido guardar el horario. Inténtalo de nuevo.');
    });
  };

  const restablecer = () => {
    const def = leerHorario(null);
    setHorario(def);
    guardarHorarioPush(def).then((ok) => {
      if (!ok) setError('No se ha podido guardar el horario. Inténtalo de nuevo.');
    });
  };

  const valorNuevo = horaEdicion[diaSel] || HORA_NUEVA_DEFECTO;
  const llena = (horario[diaSel] ?? []).length >= 6;
  const repetida = (horario[diaSel] ?? []).includes(valorNuevo);
  const cambiarHora = (dia: number, dh: number, dm: number) => {
    const actual = horaEdicion[dia] || HORA_NUEVA_DEFECTO;
    const h = Number(actual.slice(0, 2));
    const m = Number(actual.slice(3, 5));
    const nh = (h + dh + 24) % 24;
    const nm = (m + dm + 60) % 60;
    setHoraEdicion(prev => ({ ...prev, [dia]: `${String(nh).padStart(2, '0')}:${String(nm).padStart(2, '0')}` }));
  };

  return (
    <section class="card av" aria-labelledby="h-avisos">
      <div class="av-cab">
        <div>
          <h2 id="h-avisos" class="av-t">Avisos para estudiar</h2>
          <p class="note av-nota">{notaAviso(estado, horario)}</p>
          {error && <p class="av-error" role="alert">{error}</p>}
        </div>
        {muestraSwitch && (
          <button
            type="button"
            class={activado ? 'av-pastilla on' : 'av-pastilla'}
            aria-label={activado ? 'Activado: desactivar avisos' : 'Activar avisos'}
            disabled={cargandoSwitch}
            onClick={activado ? desactivar : activar}
          >
            {activado ? <><span aria-hidden="true">✓ </span>Activado</> : 'Activar'}
          </button>
        )}
      </div>

      {estado === 'activado' && (
        <>
          <button type="button" class="av-abrir" onClick={abrir}>
            Cambiar horario<span aria-hidden="true">›</span>
          </button>
          <dialog
            class="av-hoja"
            ref={dialogo}
            aria-labelledby="h-av-hoja"
            onClick={(e: Event) => { if (e.target === e.currentTarget) cerrar(); }}
          >
            <div class="av-hoja-cab">
              <h3 id="h-av-hoja">Horario de avisos</h3>
              <button type="button" class="av-cerrar" aria-label="Cerrar" onClick={cerrar}>✕</button>
            </div>
            <div class="av-hoja-cuerpo">
              <div class="av-selector" role="group" aria-label="Día de la semana">
                {DIAS.map((dia, i) => (
                  <button
                    type="button"
                    class="av-dsel"
                    key={dia}
                    aria-pressed={i === diaSel}
                    onClick={() => setDiaSel(i)}
                  >
                    {dia.slice(0, 3)}
                  </button>
                ))}
              </div>
              <div class="av-panel">
                <h3>{DIAS[diaSel]}</h3>
                {(horario[diaSel] ?? []).length === 0
                  ? <p class="av-vacio">Sin aviso este día.</p>
                  : <ul class="av-horas">
                      {(horario[diaSel] ?? []).map(hora => (
                        <li key={hora}>
                          <button
                            type="button"
                            class="av-hora"
                            aria-label={`Quitar las ${hora} del ${DIAS[diaSel]!.toLowerCase()}`}
                            onClick={() => quitarHora(diaSel, hora)}
                          >
                            {hora}
                            <span aria-hidden="true">×</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                }
                <div class="av-pasos" role="group" aria-label={`Hora nueva del ${DIAS[diaSel]!.toLowerCase()}`}>
                  <div class="av-paso">
                    <button type="button" class="av-paso-btn" aria-label="Subir la hora" onClick={() => cambiarHora(diaSel, 1, 0)}>+</button>
                    <output class="av-paso-val" aria-label="Hora">{valorNuevo.slice(0, 2)}</output>
                    <button type="button" class="av-paso-btn" aria-label="Bajar la hora" onClick={() => cambiarHora(diaSel, -1, 0)}>−</button>
                  </div>
                  <span class="av-paso-sep" aria-hidden="true">:</span>
                  <div class="av-paso">
                    <button type="button" class="av-paso-btn" aria-label="Subir los minutos" onClick={() => cambiarHora(diaSel, 0, 5)}>+</button>
                    <output class="av-paso-val" aria-label="Minutos">{valorNuevo.slice(3, 5)}</output>
                    <button type="button" class="av-paso-btn" aria-label="Bajar los minutos" onClick={() => cambiarHora(diaSel, 0, -5)}>−</button>
                  </div>
                </div>
                <button type="button" class="av-add" disabled={llena || repetida} onClick={() => anadirHora(diaSel)}>
                  {llena ? 'Máximo 6 horas' : repetida ? 'Esa hora ya está' : `Añadir ${valorNuevo}`}
                </button>
              </div>
            </div>
            <div class="av-hoja-pie">
              <button type="button" onClick={copiarATodos} aria-label="Copiar este día a todos los días">Copiar a todos</button>
              <button type="button" onClick={restablecer} aria-label="Restaurar el horario por defecto">Por defecto</button>
              <button type="button" class="av-listo" onClick={cerrar}>Listo</button>
            </div>
          </dialog>
        </>
      )}
      {sinClave && (
        <a class="av-abrir" href="/semana" onClick={alPulsarEnlace}>
          Unir este dispositivo<span aria-hidden="true">›</span>
        </a>
      )}
    </section>
  );
}
