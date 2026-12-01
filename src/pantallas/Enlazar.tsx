// Llevar tu progreso a otro dispositivo con un código de un solo uso, sin cuentas ni correo.
import './enlazar.css';
import { useEffect, useState } from 'preact/hooks';
import { recargarDatos } from '../datos/useDatos.ts';
import { canjearCodigoEnlace, estadoSync, pedirCodigoEnlace } from '../datos/sincronizar.ts';

export function Enlazar(): preact.JSX.Element {
  const [e, setE] = useState(estadoSync);
  const [codigo, setCodigo] = useState<string | null>(null);
  const [uniendo, setUniendo] = useState(false);
  const [escrito, setEscrito] = useState('');
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null);
  const [ocupado, setOcupado] = useState(false);
  useEffect(() => {
    const f = () => setE(estadoSync());
    addEventListener('brot-sync', f);
    return () => removeEventListener('brot-sync', f);
  }, []);

  const hora = e.ultima ? new Date(e.ultima).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }) : '';
  const texto = e.estado === 'al-dia' ? `Sincronizado a las ${hora}`
    : e.estado === 'sincronizando' ? 'Sincronizando…'
    : e.estado === 'sin-conexion' ? 'Sin conexión: se enviará todo al volver.'
    : e.estado === 'error' ? 'No se pudo sincronizar. Se reintentará solo.'
    : 'Tu progreso se guarda solo en este dispositivo.';
  const sincronizado = e.estado === 'al-dia' || e.estado === 'sincronizando';
  const limpio = escrito.replace(/[^A-Za-z0-9]/g, '');

  const llevar = async () => {
    setOcupado(true); setAviso(null);
    try { setCodigo(await pedirCodigoEnlace()); }
    catch (x) { setAviso({ ok: false, texto: (x as Error).message }); }
    finally { setOcupado(false); }
  };
  const unir = async () => {
    setOcupado(true); setAviso(null);
    try {
      await canjearCodigoEnlace(limpio);
      recargarDatos(); setUniendo(false); setEscrito('');
      setAviso(estadoSync().estado === 'al-dia' ? { ok: true, texto: 'Listo: tu progreso ya está unido en este dispositivo.' } : { ok: true, texto: 'Código aceptado: tu progreso se unirá en cuanto haya conexión.' });
    } catch (x) { setAviso({ ok: false, texto: (x as Error).message }); }
    finally { setOcupado(false); }
  };

  return (
    <section class="card se-bloque p-enlazar" aria-labelledby="se-enl">
      <h2 id="se-enl">Tu progreso en otros dispositivos</h2>
      <p class="enl-estado" role="status">{texto}</p>
      {codigo ? (
        <div class="enl-codigo" role="group" aria-label="Código para el otro dispositivo">
          <b>{codigo.slice(0, 4)} {codigo.slice(4)}</b>
          <p>Vale 10 minutos y solo se puede usar una vez. Escríbelo en el otro dispositivo, en «Ya tengo progreso en otro dispositivo».</p>
          <button class="btn soft" onClick={() => setCodigo(null)}>Listo</button>
        </div>
      ) : (
        <button class="btn primary" disabled={ocupado || !sincronizado} onClick={llevar}>Llevar mi progreso a otro dispositivo</button>
      )}
      {uniendo ? (
        <div class="enl-unir">
          <input type="text" autoCapitalize="characters" autoComplete="off" spellcheck={false} maxLength={9}
            placeholder="Código de 8 letras y números" aria-label="Código del otro dispositivo"
            value={escrito} onInput={ev => setEscrito((ev.target as HTMLInputElement).value)} />
          <button class="btn primary" disabled={ocupado || limpio.length < 8} onClick={unir}>Unir mi progreso</button>
          <button class="btn soft" onClick={() => { setUniendo(false); setEscrito(''); setAviso(null); }}>Cancelar</button>
        </div>
      ) : (
        <button class="btn soft" onClick={() => { setUniendo(true); setAviso(null); }}>Ya tengo progreso en otro dispositivo</button>
      )}
      {aviso && <p class={aviso.ok ? 'enl-ok' : 'enl-err'} role={aviso.ok ? 'status' : 'alert'}>{aviso.texto}</p>}
    </section>
  );
}
