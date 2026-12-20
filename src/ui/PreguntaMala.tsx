// «La pregunta está mal»: se quita de los juegos y queda guardada (evento 'marca', se sincroniza) para corregirla.
import { useRef, useState } from 'preact/hooks';
import { registrar } from '../datos/db.ts';
import { Icono } from './Iconos.tsx';

export const MOTIVOS = [['respuesta', 'La respuesta está mal'], ['confusa', 'No se entiende'], ['errata', 'Hay una errata']] as const;

export function PreguntaMala({ id, alQuitar }: { id: string; alQuitar: () => void }): preact.JSX.Element {
  const hoja = useRef<HTMLDialogElement>(null);
  const [motivo, setMotivo] = useState<string | null>(null);
  const cerrar = () => hoja.current?.close();
  const marcar = () => {
    if (!motivo) return;
    cerrar();
    void registrar('marca', { actividad: id, mala: motivo });
    alQuitar();
  };
  return (
    <>
      <button type="button" class="linkish" onClick={() => { setMotivo(null); hoja.current?.showModal(); }}><Icono id="i-aviso" /><span>La pregunta está mal</span></button>
      <dialog class="mal" ref={hoja} aria-labelledby="mal-t" onClick={e => { if (e.target === e.currentTarget) cerrar(); }} onKeyDown={e => { const m = MOTIVOS[Number(e.key) - 1]; if (m) setMotivo(m[0]); }}>
        <h3 id="mal-t">¿Qué le pasa?</h3>
        {MOTIVOS.map(([v, t], k) => <button type="button" class="mal-op" aria-pressed={motivo === v} onClick={() => setMotivo(v)}><span class="k" aria-hidden="true">{k + 1}</span>{t}</button>)}
        <p>No volverá a salirte. La guardamos para corregirla.</p>
        <button type="button" class="btn primary" disabled={!motivo} onClick={marcar}>Marcar y quitar</button>
        <button type="button" class="btn soft" onClick={cerrar}>Cancelar</button>
      </dialog>
    </>
  );
}
