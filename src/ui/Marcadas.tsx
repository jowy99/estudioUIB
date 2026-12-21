import { textoPlano as limpio } from '../contenido/util.ts';
import type { Paquete } from '../contenido/esquema.ts';
import { malas, type Evento } from '../datos/eventos.ts';
import { registrar } from '../datos/db.ts';
import { MOTIVOS } from './PreguntaMala.tsx';

/** Preguntas marcadas como mal: plegadas, con su respuesta y «Recuperar». */
export function Marcadas({ paquetes, eventos }: { paquetes: Paquete[]; eventos: Evento[] }): preact.JSX.Element | null {
  const actividades = paquetes.flatMap(p => p.actividades);
  const motivos = new Map<string, string>();
  for (const e of eventos) if (e.tipo === 'marca' && typeof e.datos.mala === 'string') motivos.set(String(e.datos.actividad), e.datos.mala);
  const filas = [...malas(eventos)].flatMap(id => {
    const a = actividades.find(x => x.id === id);
    if (!a || (a.tipo !== 'test' && a.tipo !== 'vf')) return [];
    return [{
      id,
      pregunta: limpio(a.tipo === 'vf' ? a.afirmacion : a.pregunta),
      respuesta: a.tipo === 'vf' ? (a.verdadera ? 'Verdadero' : 'Falso') : limpio(a.correcta),
      explicacion: limpio(a.explicacion),
      motivo: MOTIVOS.find(([m]) => m === motivos.get(id))?.[1],
    }];
  });
  if (!filas.length) return null;
  return (
    <details class="card mk-card">
      <summary class="mk-cab">
        <span class="mk-ico"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 4L2.5 20h19zM12 10v4M12 17.2v.1" /></svg></span>
        <span class="mk-tit"><b class="mk-n">{filas.length} {filas.length === 1 ? 'pregunta marcada como mal' : 'preguntas marcadas como mal'}</b><small>No te salen en los juegos</small></span>
        <svg class="mk-chev" aria-hidden="true" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6" /></svg>
      </summary>
      <ul class="mk">
        {filas.map(f => (
          <li class="mk-fila" key={f.id}>
            <p class="mk-q">{f.pregunta}</p>
            {f.motivo && <span class="mk-motivo">{f.motivo}</span>}
            <div class="mk-sol"><b>Respuesta: {f.respuesta}</b><p>{f.explicacion}</p></div>
            <button type="button" class="btn soft mk-rec" onClick={() => { void registrar('marca', { actividad: f.id, mala: null }); }}>Recuperar</button>
          </li>
        ))}
      </ul>
    </details>
  );
}
