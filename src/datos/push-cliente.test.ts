// Pruebas del cliente de notificaciones push.
// Entorno Node: se simulan navigator, ServiceWorker, PushManager, Notification y localStorage.
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  activarPush,
  CLAVE_HORARIO,
  desactivarPush,
  estadoPush,
  guardarHorarioPush,
  urlBase64ABytes,
} from './push-cliente.ts';
import { CLAVE_SYNC } from './sincronizar.ts';

afterEach(() => { vi.unstubAllGlobals(); });

/* ─── urlBase64ABytes ─── */

describe('urlBase64ABytes', () => {
  it('convierte "AQID" en [1, 2, 3]', () => {
    expect(urlBase64ABytes('AQID')).toEqual(Uint8Array.from([1, 2, 3]));
  });
  it('convierte "-_8" en [251, 255]', () => {
    expect(urlBase64ABytes('-_8')).toEqual(Uint8Array.from([251, 255]));
  });
});

/* ─── estadoPush ─── */

describe('estadoPush', () => {
  it('devuelve "no-soportado" cuando falta serviceWorker', async () => {
    vi.stubGlobal('navigator', {});
    await expect(estadoPush()).resolves.toBe('no-soportado');
  });

  it('devuelve "instalar" en iOS sin PushManager', async () => {
    vi.stubGlobal('navigator', {
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)',
    });
    await expect(estadoPush()).resolves.toBe('instalar');
  });

  it('devuelve "sin-servidor" si fetch("/api/push/clave") no es ok', async () => {
    vi.stubGlobal('navigator', { serviceWorker: {} });
    vi.stubGlobal('PushManager', {});
    vi.stubGlobal('Notification', { permission: 'default' });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }));
    vi.stubGlobal('localStorage', { getItem: () => 'mi-clave', setItem: () => {}, removeItem: () => {} });
    await expect(estadoPush()).resolves.toBe('sin-servidor');
  });

  it('sin clave guardada no llama al servidor (cada 401 cuenta para bloquear la IP)', async () => {
    vi.stubGlobal('navigator', { serviceWorker: {} });
    vi.stubGlobal('PushManager', {});
    vi.stubGlobal('Notification', { permission: 'default' });
    const f = vi.fn().mockResolvedValue({ ok: false });
    vi.stubGlobal('fetch', f);
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {}, removeItem: () => {} });
    await expect(estadoPush()).resolves.toBe('sin-servidor');
    expect(f).not.toHaveBeenCalled();
  });

  it('envía x-brot-clave al pedir /api/push/clave (el servidor la exige)', async () => {
    vi.stubGlobal('navigator', { serviceWorker: {} });
    vi.stubGlobal('PushManager', {});
    vi.stubGlobal('Notification', { permission: 'default' });
    const f = vi.fn().mockResolvedValue({ ok: false });
    vi.stubGlobal('fetch', f);
    vi.stubGlobal('localStorage', { getItem: () => 'mi-clave', setItem: () => {}, removeItem: () => {} });
    await estadoPush();
    expect(f).toHaveBeenCalledWith('/api/push/clave', { headers: { 'x-brot-clave': 'mi-clave' } });
  });

  it('devuelve "bloqueado" cuando Notification.permission es "denied"', async () => {
    vi.stubGlobal('navigator', { serviceWorker: {} });
    vi.stubGlobal('PushManager', {});
    vi.stubGlobal('Notification', { permission: 'denied' });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true }));
    vi.stubGlobal('localStorage', { getItem: () => 'mi-clave', setItem: () => {}, removeItem: () => {} });
    await expect(estadoPush()).resolves.toBe('bloqueado');
  });

  it('devuelve "activado" con suscripción y permiso "granted"', async () => {
    const swMock = {
      ready: Promise.resolve({
        pushManager: { getSubscription: () => ({}) },
      }),
    };
    vi.stubGlobal('navigator', { serviceWorker: swMock });
    vi.stubGlobal('PushManager', {});
    vi.stubGlobal('Notification', { permission: 'granted' });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true }));
    vi.stubGlobal('localStorage', { getItem: () => 'mi-clave', setItem: () => {}, removeItem: () => {} });
    await expect(estadoPush()).resolves.toBe('activado');
  });

  it('devuelve "desactivado" sin suscripción', async () => {
    const swMock = {
      ready: Promise.resolve({
        pushManager: { getSubscription: () => null },
      }),
    };
    vi.stubGlobal('navigator', { serviceWorker: swMock });
    vi.stubGlobal('PushManager', {});
    vi.stubGlobal('Notification', { permission: 'granted' });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true }));
    vi.stubGlobal('localStorage', { getItem: () => 'mi-clave', setItem: () => {}, removeItem: () => {} });
    await expect(estadoPush()).resolves.toBe('desactivado');
  });
});

/* ─── activarPush ─── */

describe('activarPush', () => {
  it('devuelve "denegado" cuando el permiso es rechazado', async () => {
    vi.stubGlobal('Notification', {
      permission: 'default',
      requestPermission: () => Promise.resolve('denied'),
    });
    const res = await activarPush([['10:00'], [], [], [], [], [], []]);
    expect(res).toBe('denegado');
  });

  it('flujo feliz: comprueba cuerpo y cabecera del POST /api/push y devuelve "ok"', async () => {
    const horario: [string[], string[], string[], string[], string[], string[], string[]] =
      [['10:00'], ['13:00'], [], [], [], [], []];

    vi.stubGlobal('Notification', {
      permission: 'default',
      requestPermission: () => Promise.resolve('granted'),
    });

    vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
      if (url === '/api/push/clave') {
        return new Response(JSON.stringify({ clave: 'AQID' }));
      }
      // POST /api/push
      const body = JSON.parse(init!.body as string);
      expect(body.horario).toEqual(horario);
      expect(body.zona).toBeDefined();
      expect(body.claves.p256dh).toBe('AQID');
      expect(body.claves.auth).toBe('AQID');
      expect((init!.headers as Record<string, string>)).toHaveProperty('content-type', 'application/json');
      expect((init!.headers as Record<string, string>)).toHaveProperty('x-brot-clave', 'mi-clave');
      return new Response('', { status: 200 });
    }));

    vi.stubGlobal('localStorage', {
      getItem: (k: string) => (k === CLAVE_SYNC ? 'mi-clave' : null),
      setItem: () => {},
      removeItem: () => {},
    });

    const swMock = {
      ready: Promise.resolve({
        pushManager: {
          subscribe: () => ({
            endpoint: 'https://push.ejemplo/abc',
            toJSON: () => ({ keys: { p256dh: 'AQID', auth: 'AQID' } }),
            unsubscribe: () => Promise.resolve(true),
          }),
          getSubscription: () => null,
        },
      }),
    };
    vi.stubGlobal('navigator', { serviceWorker: swMock });

    const res = await activarPush(horario);
    expect(res).toBe('ok');
  });

  it('si el POST no es ok, llama a unsubscribe y devuelve "error"', async () => {
    let unsubscribed = false;

    vi.stubGlobal('Notification', {
      permission: 'default',
      requestPermission: () => Promise.resolve('granted'),
    });

    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      if (url === '/api/push/clave') {
        return new Response(JSON.stringify({ clave: 'AQID' }));
      }
      return new Response('', { status: 500 });
    }));

    vi.stubGlobal('localStorage', {
      getItem: () => null,
      setItem: () => {},
      removeItem: () => {},
    });

    const swMock = {
      ready: Promise.resolve({
        pushManager: {
          subscribe: () => ({
            endpoint: 'https://push.ejemplo/abc',
            toJSON: () => ({ keys: { p256dh: 'AQID', auth: 'AQID' } }),
            unsubscribe: () => { unsubscribed = true; return Promise.resolve(true); },
          }),
          getSubscription: () => null,
        },
      }),
    };
    vi.stubGlobal('navigator', { serviceWorker: swMock });

    const res = await activarPush([['10:00'], [], [], [], [], [], []]);
    expect(res).toBe('error');
    expect(unsubscribed).toBe(true);
  });
});

/* ─── guardarHorarioPush ─── */

describe('guardarHorarioPush', () => {
  it('devuelve false si no hay suscripción', async () => {
    const swMock = {
      ready: Promise.resolve({
        pushManager: { getSubscription: () => null },
      }),
    };
    vi.stubGlobal('navigator', { serviceWorker: swMock });

    const res = await guardarHorarioPush([['10:00'], [], [], [], [], [], []]);
    expect(res).toBe(false);
  });

  it('devuelve true y guarda horario si el servidor responde ok', async () => {
    const horario: [string[], string[], string[], string[], string[], string[], string[]] =
      [['11:00'], [], [], [], [], [], []];
    let itemGuardado: string | null = null;

    vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
      if (url === '/api/push') {
        const body = JSON.parse(init!.body as string);
        expect(body.horario).toEqual(horario);
        expect(body.zona).toBeDefined();
        expect(body.claves.p256dh).toBe('AQID');
        return new Response('', { status: 200 });
      }
      return new Response('', { status: 200 });
    }));

    vi.stubGlobal('localStorage', {
      getItem: (k: string) => (k === CLAVE_SYNC ? 'mi-clave' : null),
      setItem: (k: string, v: string) => { if (k === CLAVE_HORARIO) itemGuardado = v; },
      removeItem: () => {},
    });

    const swMock = {
      ready: Promise.resolve({
        pushManager: {
          getSubscription: () => ({
            endpoint: 'https://push.ejemplo/abc',
            toJSON: () => ({ keys: { p256dh: 'AQID', auth: 'AQID' } }),
          }),
        },
      }),
    };
    vi.stubGlobal('navigator', { serviceWorker: swMock });

    const res = await guardarHorarioPush(horario);
    expect(res).toBe(true);
    expect(itemGuardado).toBe(JSON.stringify(horario));
  });
});

/* ─── desactivarPush ─── */

describe('desactivarPush', () => {
  it('llama a /api/push/baja con el endpoint y a unsubscribe', async () => {
    let unsubscribed = false;

    vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
      if (url === '/api/push/baja') {
        const body = JSON.parse(init!.body as string);
        expect(body.endpoint).toBe('https://push.ejemplo/abc');
        expect((init!.headers as Record<string, string>)).toHaveProperty('x-brot-clave', 'mi-clave');
        return new Response('', { status: 200 });
      }
      return new Response('', { status: 200 });
    }));

    vi.stubGlobal('localStorage', {
      getItem: (k: string) => (k === CLAVE_SYNC ? 'mi-clave' : null),
      setItem: () => {},
      removeItem: () => {},
    });

    const swMock = {
      ready: Promise.resolve({
        pushManager: {
          getSubscription: () => ({
            endpoint: 'https://push.ejemplo/abc',
            unsubscribe: () => { unsubscribed = true; return Promise.resolve(true); },
          }),
        },
      }),
    };
    vi.stubGlobal('navigator', { serviceWorker: swMock });

    await desactivarPush();
    expect(unsubscribed).toBe(true);
  });
});
