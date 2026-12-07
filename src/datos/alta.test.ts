import 'fake-indexeddb/auto';
import { describe, it, expect, vi } from 'vitest';
import { BaseDatos, registrar } from './db.ts';
import { altaAutomatica } from './sincronizar.ts';

const almacen = new Map<string, string>();
vi.stubGlobal('localStorage', { getItem: (k: string) => almacen.get(k) ?? null, setItem: (k: string, v: string) => void almacen.set(k, v), removeItem: (k: string) => void almacen.delete(k) });

describe('alta automática', () => {
  it('no crea cuenta al abrir la app sin progreso; sí con el primer progreso', async () => {
    const b = new BaseDatos('alta-1'); await b.open();
    const pedir = vi.fn(async () => new Response(JSON.stringify({ ok: true }), { status: 200 }));
    expect(await altaAutomatica(pedir, '/api', b)).toBe(false);
    expect(pedir).not.toHaveBeenCalled();
    await registrar('apartado-leido', { apartado: 't4-1-1' }, b);
    expect(await altaAutomatica(pedir, '/api', b)).toBe(true);
    expect(pedir).toHaveBeenCalledTimes(1);
  });
});
