// Entorno node (vite.config.ts): sin localStorage ni location, así que los simulamos aquí.
import { beforeEach, describe, expect, it, vi } from 'vitest';

class LocalStorageFalso {
  private m = new Map<string, string>();
  getItem(k: string) { return this.m.has(k) ? this.m.get(k)! : null; }
  setItem(k: string, v: string) { this.m.set(k, v); }
  removeItem(k: string) { this.m.delete(k); }
}

beforeEach(() => {
  vi.stubGlobal('localStorage', new LocalStorageFalso());
  vi.stubGlobal('location', { reload: vi.fn() });
});

const { PRINCIPAL, sesiones, idSesionActiva, sesionActiva, nombreBase, anadirSesion, quitarSesion, activarSesion } = await import('./sesiones.ts');

describe('sesiones', () => {
  it('sin nada guardado, la activa es la principal y su base es «brot»', () => {
    expect(idSesionActiva()).toBe(PRINCIPAL);
    expect(sesionActiva()).toBeNull();
    expect(nombreBase(PRINCIPAL)).toBe('brot');
    expect(sesiones()).toEqual([]);
  });

  it('añadir crea un id a partir del nombre, sin activarla, con su propia base', () => {
    const s = anadirSesion('Pareja', 'una-clave-larga-de-16');
    expect(s.id).toBe('pareja');
    expect(nombreBase(s.id)).toBe('brot-pareja');
    expect(sesiones()).toEqual([s]);
    expect(idSesionActiva()).toBe(PRINCIPAL);   // seguimos en la principal hasta activarla
  });

  it('dos sesiones con el mismo nombre (o con acentos/mayúsculas) no chocan de id', () => {
    const a = anadirSesion('María', 'clave-larga-aaaaaaaaaa');
    const b = anadirSesion('maria', 'clave-larga-bbbbbbbbbb');
    expect(a.id).toBe('maria');
    expect(b.id).not.toBe(a.id);
    expect(sesiones().map(s => s.id)).toEqual([a.id, b.id]);
  });

  it('activar guarda la sesión activa y recarga la página', () => {
    const s = anadirSesion('Pareja', 'una-clave-larga-de-16');
    activarSesion(s.id);
    expect(idSesionActiva()).toBe(s.id);
    expect(sesionActiva()).toEqual(s);
    expect(location.reload).toHaveBeenCalledOnce();
  });

  it('quitar la sesión activa vuelve a la principal', () => {
    const s = anadirSesion('Pareja', 'una-clave-larga-de-16');
    activarSesion(s.id);
    quitarSesion(s.id);
    expect(sesiones()).toEqual([]);
    expect(idSesionActiva()).toBe(PRINCIPAL);
  });

  it('quitar una sesión que no está activa no cambia la activa', () => {
    const a = anadirSesion('Pareja', 'clave-larga-aaaaaaaaaa');
    const b = anadirSesion('Amiga', 'clave-larga-bbbbbbbbbb');
    activarSesion(a.id);
    quitarSesion(b.id);
    expect(idSesionActiva()).toBe(a.id);
    expect(sesiones()).toEqual([a]);
  });
});
