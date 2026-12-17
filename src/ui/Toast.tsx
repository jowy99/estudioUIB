// Avisos breves (toast): `avisar('Texto')` desde cualquier pantalla; `<Avisos />` se monta una vez en app.tsx.
import { useEffect, useState } from 'preact/hooks';

type Aviso = { id: number; texto: string; tipo: 'ok' | 'error'; accion?: { texto: string; hacer: () => void } };
const oyentes = new Set<(a: Aviso | null) => void>();
let contador = 0;
let temporizador: number | undefined;

export function avisar(texto: string, tipo: 'ok' | 'error' = 'ok', ms = 2400, accion?: Aviso['accion']): void {
  contador += 1;
  const a: Aviso = { id: contador, texto, tipo, accion };
  oyentes.forEach(f => f(a));
  window.clearTimeout(temporizador);
  temporizador = window.setTimeout(() => oyentes.forEach(f => f(null)), ms);
}

export function Avisos(): preact.JSX.Element {
  const [aviso, setAviso] = useState<Aviso | null>(null);
  useEffect(() => { oyentes.add(setAviso); return () => { oyentes.delete(setAviso); }; }, []);
  return (
    <div class="avisos" role="status" aria-live="polite">
      {aviso && <div key={aviso.id} class={`aviso ${aviso.tipo}`}>{aviso.texto}{aviso.accion && <button type="button" onClick={() => { aviso.accion!.hacer(); setAviso(null); }}>{aviso.accion.texto}</button>}</div>}
    </div>
  );
}
