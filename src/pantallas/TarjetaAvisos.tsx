import { useEffect, useState } from 'preact/hooks';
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
} from '../estudio/avisos.ts';
import './avisos.css';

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
      return '';
  }
}

export function TarjetaAvisos(): preact.JSX.Element | null {
  const [estado, setEstado] = useState<EstadoPush | null>(null);
  const [activado, setActivado] = useState(false);
  const [horario, setHorario] = useState(() => leerHorario(localStorage.getItem(CLAVE_HORARIO)));
  const [cargandoSwitch, setCargandoSwitch] = useState(false);
  const [error, setError] = useState('');
  const [horaEdicion, setHoraEdicion] = useState<Record<number, string>>({});

  useEffect(() => {
    let cancel = false;
    estadoPush().then((s) => {
      if (cancel) return;
      setEstado(s);
      if (s === 'activado') setActivado(true);
    });
    return () => { cancel = true; };
  }, []);

  if (estado === null || estado === 'sin-servidor') return null;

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
    const valor = horaEdicion[dia];
    if (!valor) return;
    if (horario[dia]!.length >= 6) return;
    const nuevo = conHora(horario, dia, valor);
    if (nuevo === horario) return;
    setHorario(nuevo);
    guardarHorarioPush(nuevo).then((ok) => {
      if (!ok) setError('No se ha podido guardar el horario. Inténtalo de nuevo.');
      else setHoraEdicion(prev => ({ ...prev, [dia]: '' }));
    });
  };

  const restablecer = () => {
    const def = leerHorario(null);
    setHorario(def);
    guardarHorarioPush(def).then((ok) => {
      if (!ok) setError('No se ha podido guardar el horario. Inténtalo de nuevo.');
    });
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
          <label class="av-sw">
            <span class="av-sw-t">Activar</span>
            <input
              type="checkbox"
              role="switch"
              checked={activado}
              disabled={cargandoSwitch}
              onChange={activado ? desactivar : activar}
            />
          </label>
        )}
      </div>

      {estado === 'activado' && (
        <details class="av-hor">
          <summary>Horario por día</summary>
            <ul class="av-dias">
              {DIAS.map((dia, i) => {
                const horas = horario[i] ?? [];
                const horaValor = horaEdicion[i] ?? '';
                const lleno = horas.length >= 6;
                const vacia = horaValor === '';
                return (
                  <li class="av-dia" key={i}>
                    <span class="av-dia-n">{dia}</span>
                    {horas.length === 0
                      ? <span class="av-vacio">Sin aviso</span>
                      : <ul class="av-horas">
                          {horas.map(hora => (
                            <li key={hora}>
                              <button
                                type="button"
                                class="av-hora"
                                aria-label={`Quitar las ${hora} del ${dia.toLowerCase()}`}
                                onClick={() => quitarHora(i, hora)}
                              >
                                {hora}
                                <span aria-hidden="true">×</span>
                              </button>
                            </li>
                          ))}
                        </ul>
                    }
                    <div class="av-nueva">
                      <input
                        type="time"
                        class="av-input"
                        aria-label={`Hora nueva del ${dia.toLowerCase()}`}
                        value={horaValor}
                        onChange={(e) => setHoraEdicion(prev => ({ ...prev, [i]: (e.target as HTMLInputElement).value }))}
                        onKeyDown={(e) => { if (e.key === 'Enter') anadirHora(i); }}
                      />
                      <button
                        type="button"
                        class="av-add"
                        disabled={vacia || lleno}
                        onClick={() => anadirHora(i)}
                      >
                        Añadir
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
            <button type="button" class="av-reset" onClick={restablecer}>Horario por defecto</button>
          </details>
      )}
    </section>
  );
}
