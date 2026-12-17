// Pruebas de seguridad del servidor: rutas inválidas, validación de fecha y comportamiento tras errores
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import http from 'node:http';
import { abrir, crearServidor, LIMITE_FALLOS } from './api.ts';

let servidor: Server, base = '';

beforeAll(async () => {
  const db = abrir(':memory:');
  servidor = crearServidor(db);
  await new Promise<void>(r => servidor.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
});

afterAll(() => new Promise<void>(r => servidor.close(() => r())));

function peticion(path: string, metodo = 'GET', cuerpo?: unknown): Promise<{ status: number }> {
  return new Promise((resolve, reject) => {
    const opts = new URL(`${base}${path}`);
    const req = http.request({
      hostname: opts.hostname,
      port: opts.port,
      path: opts.pathname,
      method: metodo,
      headers: cuerpo ? { 'content-type': 'application/json' } : {},
    }, res => {
      const datos: Buffer[] = [];
      res.on('data', d => datos.push(d));
      res.on('end', () => resolve({ status: res.statusCode ?? 0 }));
    });
    req.on('error', reject);
    if (cuerpo) req.write(JSON.stringify(cuerpo));
    req.end();
  });
}

describe('ruta no válida no tumba el proceso', () => {
  it('GET // responde 400 y el servidor sigue vivo', async () => {
    const r1 = await peticion('//');
    expect(r1.status).toBe(400);

    // Verificar que el servidor sigue respondiendo a peticiones normales
    const r2 = await peticion('/api/eventos');
    expect(r2.status).toBe(200);
  });
});

describe('validación de campos', () => {
  it('POST /api/eventos con fecha de 1000 caracteres responde 400', async () => {
    const fechaLarga = 'a'.repeat(1000);
    const r = await peticion('/api/eventos', 'POST', {
      eventos: [{
        id: 'e1',
        tipo: 'apartado-leido',
        fecha: fechaLarga,
        dispositivo: 'test',
        datos: { apartado: 'a1' },
      }],
    });
    expect(r.status).toBe(400);
  });

  it('POST /api/eventos con fecha válida pasa la validación', async () => {
    const r = await peticion('/api/eventos', 'POST', {
      eventos: [{
        id: 'e-valida',
        tipo: 'apartado-leido',
        fecha: '2026-12-15T10:00:00Z',
        dispositivo: 'test',
        datos: { apartado: 'a1' },
      }],
    });
    expect(r.status).toBe(200);
  });
});

describe('una clave válida no borra los fallos', () => {
  it('tras 9 fallos + 1 acierto + 1 fallo, el siguiente acierte da 429', async () => {
    const db = abrir(':memory:');
    const servidor2 = crearServidor(db, { clave: 'clave-valida-ok' });
    await new Promise<void>(r => servidor2.listen(0, '127.0.0.1', r));
    const base2 = `http://127.0.0.1:${(servidor2.address() as AddressInfo).port}`;

    const pet2 = (path: string, metodo = 'GET', cuerpo?: unknown, cabeceras?: Record<string, string>) => new Promise<{ status: number }>((resolve, reject) => {
      const opts = new URL(`${base2}${path}`);
      const req = http.request({ hostname: opts.hostname, port: opts.port, path: opts.pathname, method: metodo, headers: { ...(cuerpo ? { 'content-type': 'application/json' } : {}), ...cabeceras } }, res => {
        const datos: Buffer[] = [];
        res.on('data', d => datos.push(d));
        res.on('end', () => resolve({ status: res.statusCode ?? 0 }));
      });
      req.on('error', reject);
      if (cuerpo) req.write(JSON.stringify(cuerpo));
      req.end();
    });

    for (let i = 0; i < LIMITE_FALLOS - 1; i++) expect((await pet2('/api/eventos', 'GET', undefined, { 'x-brot-clave': 'clave-mala' })).status).toBe(401);
    expect((await pet2('/api/eventos', 'GET', undefined, { 'x-brot-clave': 'clave-valida-ok' })).status).toBe(200);
    expect((await pet2('/api/eventos', 'GET', undefined, { 'x-brot-clave': 'clave-mala' })).status).toBe(401);
    expect((await pet2('/api/eventos', 'GET', undefined, { 'x-brot-clave': 'clave-valida-ok' })).status).toBe(429);

    await new Promise<void>(r => servidor2.close(() => r()));
  });
});
