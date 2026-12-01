// Sesiones de sincronización en este dispositivo: la «principal» (de siempre, clave en CLAVE_SYNC)
// más las que añadas para VER el progreso de otra persona. Cada una tiene su propia base local (Dexie
// aparte), así que no se mezcla con la tuya, y es de solo lectura: baja su progreso pero nunca sube nada.
export interface Sesion { id: string; nombre: string; clave: string }
export const PRINCIPAL = 'principal';

const LS_LISTA = 'brot-sesiones';
const LS_ACTIVA = 'brot-sesion-activa';

function leerLista(): Sesion[] {
  try { const l = JSON.parse(localStorage.getItem(LS_LISTA) ?? '[]'); return Array.isArray(l) ? l : []; }
  catch { return []; }
}
function escribirLista(l: Sesion[]) { localStorage.setItem(LS_LISTA, JSON.stringify(l)); }

/** Las sesiones añadidas (sin la principal, que no se guarda en esta lista). */
export function sesiones(): Sesion[] { return leerLista(); }

export function idSesionActiva(): string {
  return (typeof localStorage !== 'undefined' && localStorage.getItem(LS_ACTIVA)) || PRINCIPAL;
}

/** null para la principal (usa la clave de siempre, CLAVE_SYNC); si no, la sesión guardada. */
export function sesionActiva(): Sesion | null {
  const id = idSesionActiva();
  return id === PRINCIPAL ? null : sesiones().find(s => s.id === id) ?? null;
}

/** Nombre de la base Dexie para un id de sesión («brot» para la principal, para no perder lo ya guardado). */
export function nombreBase(id: string): string { return id === PRINCIPAL ? 'brot' : `brot-${id}`; }

function slug(nombre: string): string {
  return nombre.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'sesion';
}

/** Añade una sesión de solo ver (id único a partir del nombre) y la deja guardada, sin activarla. */
export function anadirSesion(nombre: string, clave: string): Sesion {
  const lista = leerLista();
  const base = slug(nombre);
  let id = base, n = 2;
  while (id === PRINCIPAL || lista.some(s => s.id === id)) id = `${base}-${n++}`;
  const sesion: Sesion = { id, nombre: nombre.trim(), clave: clave.trim() };
  escribirLista([...lista, sesion]);
  return sesion;
}

/** Quita una sesión guardada; si era la activa, vuelve a la principal (recarga). */
export function quitarSesion(id: string) {
  escribirLista(leerLista().filter(s => s.id !== id));
  if (idSesionActiva() === id) activarSesion(PRINCIPAL);
}

/** Cambia la sesión activa y recarga la app, para que toda ella use su base local. */
export function activarSesion(id: string) {
  localStorage.setItem(LS_ACTIVA, id);
  location.reload();
}
