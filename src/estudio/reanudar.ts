// Guardar y reanudar una partida: se guarda en sessionStorage (solo esta pestaña) y se recupera al volver con ?reanudar=1.
const PREFIJO = 'brot-partida:';
const sinReanudar = (search: string) => { const q = new URLSearchParams(search); q.delete('reanudar'); const s = q.toString(); return s ? `?${s}` : ''; };

/** Clave de la partida actual: la ruta y sus parámetros, sin `reanudar`. */
export const clavePartida = () => PREFIJO + location.pathname + sinReanudar(location.search);

/** ¿Se llegó aquí para seguir una partida guardada? */
export const quiereReanudar = () => new URLSearchParams(location.search).has('reanudar');

export function leerPartida<T>(clave: string): T | null {
  try { const t = sessionStorage.getItem(clave); return t ? JSON.parse(t) as T : null; } catch { return null; }
}
export function guardarPartida(clave: string, valor: unknown): void {
  try { sessionStorage.setItem(clave, JSON.stringify(valor)); } catch { /* sin espacio o sin permiso: solo se pierde el guardado */ }
}
export function borrarPartida(clave: string): void {
  try { sessionStorage.removeItem(clave); } catch { /* nada */ }
}

/** Dirección para volver a esta partida desde otra pantalla: la propia ruta con `reanudar`. */
export function urlDeVuelta(): string {
  const q = new URLSearchParams(location.search); q.set('reanudar', '1');
  return `${location.pathname}?${q.toString()}`;
}

/** Hace que el botón Atrás del navegador también reanude: la entrada actual del historial pasa a llevar `reanudar`. */
export function marcarReanudable(): void {
  if (quiereReanudar()) return;
  try { history.replaceState(history.state, '', urlDeVuelta()); } catch { /* nada */ }
}
