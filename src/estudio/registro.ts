export type Registro = 'coloquial' | 'tecnico';
const CLAVE = 'brot-registro';

export function leerRegistro(): Registro {
  try { return localStorage.getItem(CLAVE) === 'tecnico' ? 'tecnico' : 'coloquial'; } catch { return 'coloquial'; }
}

export function guardarRegistro(r: Registro): void {
  try { localStorage.setItem(CLAVE, r); } catch { /* sin almacenamiento: se ignora */ }
}

export function definicionDe(c: { definicion: string; sencilla?: string | undefined }, r: Registro): string {
  return r === 'coloquial' && c.sencilla ? c.sencilla : c.definicion;
}
