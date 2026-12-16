// Prueba de extremo a extremo de la sincronización: la API real (SQLite en memoria) y dos dispositivos
// con su propia base local (fake-indexeddb), uno de ellos «sin conexión» durante un rato.
import 'fake-indexeddb/auto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { mkdirSync, mkdtempSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { abrir, copiar, crearCuenta, crearServidor, espaciosPorClave, ipCliente, leerClaves, leerRegistro, msHastaMedianoche, LIMITE_ESCRITURAS, LIMITE_FALLOS, BLOQUEO_MS, CODIGO_MS } from './api.ts';
import type { Cuenta } from './api.ts';
import { BaseDatos, ajuste, guardarAjuste, idDispositivo, registrar, todosLosEventos } from '../src/datos/db.ts';
import { bajar, crearCuenta as crearCuentaCliente, reiniciarTodo, subir } from '../src/datos/sincronizar.ts';

let servidor: Server, base = '';
const db = abrir(':memory:');
beforeAll(async () => {
  servidor = crearServidor(db);
  await new Promise<void>(r => servidor.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}/api`;
});
afterAll(() => new Promise<void>(r => servidor.close(() => r())));

const sync = async (b: BaseDatos) => { await subir(b, fetch, base); return bajar(b, fetch, base); };

describe('sincronización con dos dispositivos', () => {
  it('lo de un dispositivo llega al otro, sin duplicar y aunque uno estuviera sin conexión', async () => {
    const movil = new BaseDatos('movil'), portatil = new BaseDatos('portatil');
    await registrar('apartado-leido', { apartado: 'a1' }, movil);
    await registrar('respuesta', { actividad: 'q1', conceptos: [], acierto: true }, movil);
    await sync(movil);
    // El portátil trabaja «sin conexión» y luego sincroniza
    await registrar('respuesta', { actividad: 'q2', conceptos: [], acierto: false }, portatil);
    await sync(portatil);
    await sync(movil);
    await sync(movil);   // repetir no duplica
    expect((await todosLosEventos(movil)).length).toBe(3);
    expect((await todosLosEventos(portatil)).length).toBe(3);
    expect(await movil.pendientes.count()).toBe(0);
  });

  it('los ajustes sincronizables viajan y gana el más reciente', async () => {
    const a = new BaseDatos('aj-a'), b = new BaseDatos('aj-b');
    await guardarAjuste('objetivo-dias', 3, a);
    await new Promise(r => setTimeout(r, 5));
    await guardarAjuste('objetivo-dias', 5, b);
    await sync(a); await sync(b); await sync(a);
    expect(await ajuste('objetivo-dias', 0, a)).toBe(5);
    expect(await ajuste('objetivo-dias', 0, b)).toBe(5);
    await guardarAjuste('tam-letra', 2, a);          // local: no viaja
    expect(await a.pendientes.get('ajuste:tam-letra')).toBeUndefined();
  });
});

describe('copia restaurada en el servidor', () => {
  it('un dispositivo que iba por delante vuelve a leer y no se pierde lo nuevo', async () => {
    const otraDb = abrir(':memory:');
    const srv = crearServidor(otraDb);
    await new Promise<void>(r => srv.listen(0, '127.0.0.1', r));
    const url = `http://127.0.0.1:${(srv.address() as AddressInfo).port}/api`;
    const b = new BaseDatos('restaurada');
    await b.ajustes.put({ clave: 'sync-cursor', valor: 500 });   // iba por el 500 antes de restaurar
    const otro = new BaseDatos('restaurada-otro');
    await registrar('respuesta', { actividad: 'q9', conceptos: [], acierto: true }, otro);
    await subir(otro, fetch, url);
    await bajar(b, fetch, url);
    expect((await todosLosEventos(b)).map(e => e.datos.actividad)).toContain('q9');
    await new Promise<void>(r => srv.close(() => r()));
  });
});

describe('API', () => {
  it('rechaza eventos mal formados y tipos desconocidos', async () => {
    const mal = (eventos: unknown) => fetch(`${base}/eventos`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ eventos }) });
    expect((await mal([{ id: 'x' }])).status).toBe(400);
    expect((await mal([{ id: 'x', tipo: 'borrar-todo', fecha: '2026-12-01T00:00:00Z', dispositivo: 'd', datos: {} }])).status).toBe(400);
    expect((await fetch(`${base}/ajustes`, { method: 'POST', body: JSON.stringify({ ajustes: [{ clave: 'dispositivo', valor: 'x', fecha: '2026-12-01T00:00:00Z' }] }) })).status).toBe(400);
  });

  it('no hay forma de borrar: DELETE no existe', async () => {
    expect((await fetch(`${base}/eventos`, { method: 'DELETE' })).status).toBe(404);
  });

  it('limita las escrituras por minuto', async () => {
    const otro = crearServidor(abrir(':memory:'));
    await new Promise<void>(r => otro.listen(0, '127.0.0.1', r));
    const url = `http://127.0.0.1:${(otro.address() as AddressInfo).port}/api/eventos`;
    let ultimo = 0;
    for (let i = 0; i <= LIMITE_ESCRITURAS; i++) ultimo = (await fetch(url, { method: 'POST', body: JSON.stringify({ eventos: [] }) })).status;
    expect(ultimo).toBe(429);
    await new Promise<void>(r => otro.close(() => r()));
  });

  it('con clave, sin la cabecera correcta no deja leer ni escribir', async () => {
    const otro = crearServidor(abrir(':memory:'), { clave: 'una-clave-larga-de-prueba' });
    await new Promise<void>(r => otro.listen(0, '127.0.0.1', r));
    const url = `http://127.0.0.1:${(otro.address() as AddressInfo).port}/api/eventos`;
    expect((await fetch(url)).status).toBe(401);
    expect((await fetch(url, { headers: { 'x-brot-clave': 'otra' } })).status).toBe(401);
    expect((await fetch(url, { method: 'POST', body: JSON.stringify({ eventos: [] }) })).status).toBe(401);
    expect((await fetch(url, { headers: { 'x-brot-clave': 'una-clave-larga-de-prueba' } })).status).toBe(200);
    await new Promise<void>(r => otro.close(() => r()));
  });

  it('cada clave tiene su propio espacio: una persona no ve ni toca lo de otra', async () => {
    const a = 'clave-de-la-pareja-123', b = 'clave-de-pruebas-4567';
    const otro = crearServidor(espaciosPorClave([{ clave: a, db: abrir(':memory:') }, { clave: b, db: abrir(':memory:') }]));
    await new Promise<void>(r => otro.listen(0, '127.0.0.1', r));
    const url = `http://127.0.0.1:${(otro.address() as AddressInfo).port}/api`;
    const evento = { id: 'e-1', tipo: 'respuesta', fecha: '2026-12-01T10:00:00Z', dispositivo: 'd1', datos: { ok: true } };
    expect((await fetch(`${url}/eventos`, { method: 'POST', headers: { 'x-brot-clave': a }, body: JSON.stringify({ eventos: [evento] }) })).status).toBe(200);
    const ver = async (clave: string) => (await (await fetch(`${url}/eventos`, { headers: { 'x-brot-clave': clave } })).json() as { eventos: unknown[] }).eventos.length;
    expect(await ver(a)).toBe(1);
    expect(await ver(b)).toBe(0);
    expect((await fetch(`${url}/eventos`, { headers: { 'x-brot-clave': 'clave-que-no-existe-00' } })).status).toBe(401);
    expect((await fetch(`${url}/eventos`)).status).toBe(401);
    await new Promise<void>(r => otro.close(() => r()));
  });

  it('BROT_CLAVES: lee nombre:clave y rechaza nombres raros, claves cortas o repetidas', () => {
    expect(leerClaves('pareja:Ab+/cd==0123456789xyz, jowy:Zz9+/==abcdefghijklm')).toEqual([{ nombre: 'pareja', clave: 'Ab+/cd==0123456789xyz' }, { nombre: 'jowy', clave: 'Zz9+/==abcdefghijklm' }]);
    expect(() => leerClaves('')).toThrow();
    expect(() => leerClaves('Pareja:0123456789abcdefg')).toThrow();
    expect(() => leerClaves('../x:0123456789abcdefg')).toThrow();
    expect(() => leerClaves('a:corta')).toThrow();
    expect(() => leerClaves('sin-dos-puntos-0123456789')).toThrow();
    expect(() => leerClaves('a:0123456789abcdefg,b:0123456789abcdefg')).toThrow();
  });

  it('bloquea una IP tras varios fallos seguidos, aunque luego mande la clave correcta, y libera pasado el tiempo', async () => {
    let t = 0;
    const otro = crearServidor(abrir(':memory:'), { clave: 'una-clave-de-prueba-ok', ahora: () => t });
    await new Promise<void>(r => otro.listen(0, '127.0.0.1', r));
    const url = `http://127.0.0.1:${(otro.address() as AddressInfo).port}/api/eventos`;
    for (let i = 0; i < LIMITE_FALLOS; i++) { t = (i + 1) * 100; expect((await fetch(url, { headers: { 'x-brot-clave': 'mala' } })).status).toBe(401); }
    const bloqueadaDesde = t;   // el último fallo puso hasta = bloqueadaDesde + BLOQUEO_MS
    t = bloqueadaDesde + 1;
    expect((await fetch(url, { headers: { 'x-brot-clave': 'una-clave-de-prueba-ok' } })).status).toBe(429);
    t = bloqueadaDesde + BLOQUEO_MS - 1;
    expect((await fetch(url, { headers: { 'x-brot-clave': 'una-clave-de-prueba-ok' } })).status).toBe(429);
    t = bloqueadaDesde + BLOQUEO_MS + 1;
    expect((await fetch(url, { headers: { 'x-brot-clave': 'una-clave-de-prueba-ok' } })).status).toBe(200);
    await new Promise<void>(r => otro.close(() => r()));
  });

  it('un acierto no reinicia el contador de fallos; los fallos caducan solos tras BLOQUEO_MS sin fallar', async () => {
    let t = 0;
    const otro = crearServidor(abrir(':memory:'), { clave: 'una-clave-de-prueba-ok', ahora: () => t });
    await new Promise<void>(r => otro.listen(0, '127.0.0.1', r));
    const url = `http://127.0.0.1:${(otro.address() as AddressInfo).port}/api/eventos`;
    const pedir = async (clave: string) => (await fetch(url, { headers: { 'x-brot-clave': clave } })).status;
    for (let i = 0; i < LIMITE_FALLOS - 1; i++) expect(await pedir('mala')).toBe(401);
    expect(await pedir('una-clave-de-prueba-ok')).toBe(200);
    expect(await pedir('mala')).toBe(401);
    expect(await pedir('una-clave-de-prueba-ok')).toBe(429);   // el acierto intermedio no borró los 9 fallos
    t += BLOQUEO_MS + 1;
    for (let i = 0; i < LIMITE_FALLOS - 1; i++) expect(await pedir('mala')).toBe(401);
    expect(await pedir('una-clave-de-prueba-ok')).toBe(200);   // lo anterior caducó: se cuenta desde cero
    await new Promise<void>(r => otro.close(() => r()));
  });

  it('sin BROT_ALTA, darse de alta no existe (404)', async () => {
    const otro = crearServidor(abrir(':memory:'));
    await new Promise<void>(r => otro.listen(0, '127.0.0.1', r));
    const url = `http://127.0.0.1:${(otro.address() as AddressInfo).port}/api/cuentas`;
    expect((await fetch(url, { method: 'POST', body: JSON.stringify({ nombre: 'ana', clave: 'una-clave-cualquiera' }) })).status).toBe(404);
    await new Promise<void>(r => otro.close(() => r()));
  });

  it('con BROT_ALTA, crea una cuenta y la deja lista para sincronizar al momento, sin reiniciar, y queda en disco', async () => {
    const datos = mkdtempSync(join(tmpdir(), 'brot-alta-'));
    const cuentas: { nombre: string; clave: string; db: ReturnType<typeof abrir> }[] = [];
    const otro = crearServidor(espaciosPorClave(cuentas), { alta: { cuentas, datos } });
    await new Promise<void>(r => otro.listen(0, '127.0.0.1', r));
    const url = `http://127.0.0.1:${(otro.address() as AddressInfo).port}/api`;
    const r1 = await fetch(`${url}/cuentas`, { method: 'POST', body: JSON.stringify({ nombre: 'Ana', clave: 'claveochoc' }) });
    expect(r1.status).toBe(200);
    expect(await r1.json()).toEqual({ ok: true, nombre: 'ana' });
    expect((await fetch(`${url}/eventos`, { headers: { 'x-brot-clave': 'claveochoc' } })).status).toBe(200);
    expect(leerRegistro(datos)).toEqual([{ nombre: 'ana', clave: 'claveochoc' }]);
    await new Promise<void>(r => otro.close(() => r()));
  });

  it('alta: una cuenta creada en caliente entra en copiasDe, para recibir copia diaria sin reiniciar', async () => {
    const datos = mkdtempSync(join(tmpdir(), 'brot-alta-'));
    const cuentas: { nombre: string; clave: string; db: ReturnType<typeof abrir> }[] = [];
    const copiasDe: { db: ReturnType<typeof abrir>; carpeta: string }[] = [];
    const otro = crearServidor(espaciosPorClave(cuentas), { alta: { cuentas, datos, copiasDe } });
    await new Promise<void>(r => otro.listen(0, '127.0.0.1', r));
    const url = `http://127.0.0.1:${(otro.address() as AddressInfo).port}/api/cuentas`;
    expect(copiasDe).toHaveLength(0);
    await fetch(url, { method: 'POST', body: JSON.stringify({ nombre: 'ana', clave: 'clave-de-ana-12' }) });
    expect(copiasDe).toHaveLength(1);
    expect(copiasDe[0]!.carpeta.endsWith(join('ana', 'copias'))).toBe(true);
    await new Promise<void>(r => otro.close(() => r()));
  });

  it('alta: no deja usar el propio alta para probar nombres/claves sin activar el bloqueo', async () => {
    const datos = mkdtempSync(join(tmpdir(), 'brot-alta-'));
    const cuentas: { nombre: string; clave: string; db: ReturnType<typeof abrir> }[] = [{ nombre: 'jowy', clave: 'clave-de-jowy-12', db: abrir(':memory:') }];
    const otro = crearServidor(espaciosPorClave(cuentas), { alta: { cuentas, datos, copiasDe: [] } });
    await new Promise<void>(r => otro.listen(0, '127.0.0.1', r));
    const url = `http://127.0.0.1:${(otro.address() as AddressInfo).port}/api/cuentas`;
    let ultimo = 0;
    for (let i = 0; i < LIMITE_FALLOS; i++) ultimo = (await fetch(url, { method: 'POST', body: JSON.stringify({ nombre: 'jowy', clave: 'otra-clave-cualquiera' }) })).status;
    expect(ultimo).toBe(409);
    const r1 = await fetch(url, { method: 'POST', body: JSON.stringify({ nombre: 'otra-persona', clave: 'una-clave-valida-99' }) });
    expect(r1.status).toBe(429);   // bloqueado aunque este intento en sí fuera válido
    await new Promise<void>(r => otro.close(() => r()));
  });

  it('reiniciar borra eventos y ajustes de esa cuenta, exige la clave y pide confirmar', async () => {
    const miDb = abrir(':memory:');
    const otro = crearServidor(miDb, { clave: 'una-clave-de-prueba-ok' });
    await new Promise<void>(r => otro.listen(0, '127.0.0.1', r));
    const url = `http://127.0.0.1:${(otro.address() as AddressInfo).port}/api`;
    const cab = { 'content-type': 'application/json', 'x-brot-clave': 'una-clave-de-prueba-ok' };
    await fetch(`${url}/eventos`, { method: 'POST', headers: cab, body: JSON.stringify({ eventos: [{ id: 'e-r1', tipo: 'nota', fecha: '2026-12-01T00:00:00Z', dispositivo: 'd', datos: {} }] }) });
    await fetch(`${url}/ajustes`, { method: 'POST', headers: cab, body: JSON.stringify({ ajustes: [{ clave: 'examenes', valor: [], fecha: '2026-12-01T00:00:00Z' }] }) });

    expect((await fetch(`${url}/reiniciar`, { method: 'POST' })).status).toBe(401);   // sin clave, no
    expect((await fetch(`${url}/reiniciar`, { method: 'POST', headers: cab, body: JSON.stringify({}) })).status).toBe(400);   // sin confirmar, no

    const r = await fetch(`${url}/reiniciar`, { method: 'POST', headers: cab, body: JSON.stringify({ confirmar: true }) });
    expect(r.status).toBe(200);
    expect((await (await fetch(`${url}/eventos`, { headers: cab })).json()).eventos).toEqual([]);
    expect((await (await fetch(`${url}/ajustes`, { headers: cab })).json()).ajustes).toEqual([]);
    await new Promise<void>(r2 => otro.close(() => r2()));
  });

  it('reiniciarTodo (cliente) borra el servidor y la base local, pero conserva el id del dispositivo', async () => {
    const miDb = abrir(':memory:');
    const otro = crearServidor(miDb, { clave: 'una-clave-de-prueba-ok' });
    await new Promise<void>(r => otro.listen(0, '127.0.0.1', r));
    const otraBase = `http://127.0.0.1:${(otro.address() as AddressInfo).port}/api`;
    const miMovil = new BaseDatos('movil-reinicio');
    const id = await idDispositivo(miMovil);
    await registrar('nota', { texto: 'se va a borrar' }, miMovil);
    const pedir = async (u: string, init: RequestInit = {}) => fetch(u, { ...init, headers: { ...(init.headers as Record<string, string> | undefined), 'x-brot-clave': 'una-clave-de-prueba-ok' } });
    await subir(miMovil, pedir, otraBase);

    await reiniciarTodo(miMovil, pedir, otraBase);

    expect(await todosLosEventos(miMovil)).toEqual([]);
    expect(await idDispositivo(miMovil)).toBe(id);   // no se regenera
    expect((await (await pedir(`${otraBase}/eventos`)).json()).eventos).toEqual([]);   // y en el servidor, también
    await new Promise<void>(r => otro.close(() => r()));
  });

  it('el cliente crea la cuenta y, con ella, ya se puede sincronizar', async () => {
    const datos = mkdtempSync(join(tmpdir(), 'brot-alta-'));
    const cuentas: { nombre: string; clave: string; db: ReturnType<typeof abrir> }[] = [];
    const otro = crearServidor(espaciosPorClave(cuentas), { alta: { cuentas, datos } });
    await new Promise<void>(r => otro.listen(0, '127.0.0.1', r));
    const otraBase = `http://127.0.0.1:${(otro.address() as AddressInfo).port}/api`;
    await crearCuentaCliente('ana', 'clave-de-ana-12', fetch, otraBase);
    await expect(crearCuentaCliente('ana', 'otra-clave-valida', fetch, otraBase)).rejects.toThrow(/en uso/);
    const movilAna = new BaseDatos('movil-ana');
    await registrar('nota', { texto: 'hola' }, movilAna);
    const pedir = async (url: string, init: RequestInit = {}) => fetch(url, { ...init, headers: { ...(init.headers as Record<string, string> | undefined), 'x-brot-clave': 'clave-de-ana-12' } });
    expect(await subir(movilAna, pedir, otraBase)).toBe(1);
    await new Promise<void>(r => otro.close(() => r()));
  });

  it('alta: rechaza nombre repetido, clave repetida, nombre raro y clave corta', async () => {
    const datos = mkdtempSync(join(tmpdir(), 'brot-alta-'));
    const cuentas: { nombre: string; clave: string; db: ReturnType<typeof abrir> }[] = [{ nombre: 'jowy', clave: 'clave-de-jowy-12', db: abrir(':memory:') }];
    const otro = crearServidor(espaciosPorClave(cuentas), { alta: { cuentas, datos } });
    await new Promise<void>(r => otro.listen(0, '127.0.0.1', r));
    const url = `http://127.0.0.1:${(otro.address() as AddressInfo).port}/api/cuentas`;
    const crear = (nombre: string, clave: string) => fetch(url, { method: 'POST', body: JSON.stringify({ nombre, clave }) });
    expect((await crear('jowy', 'otra-clave-valida')).status).toBe(409);
    expect((await crear('otra', 'clave-de-jowy-12')).status).toBe(409);
    expect((await crear('Con Espacios', 'una-clave-valida')).status).toBe(400);
    expect((await crear('valido', 'corta')).status).toBe(400);
    await new Promise<void>(r => otro.close(() => r()));
  });

  it('msHastaMedianoche da justo lo que falta hasta las 00:00 del día siguiente', () => {
    expect(msHastaMedianoche(new Date(2026, 11, 1, 0, 0, 0, 0))).toBe(24 * 3600_000);
    expect(msHastaMedianoche(new Date(2026, 11, 1, 23, 59, 59, 500))).toBe(500);
    expect(msHastaMedianoche(new Date(2026, 11, 1, 12, 0, 0, 0))).toBe(12 * 3600_000);
  });

  it('la copia diaria se crea una vez por día y rota a 30', () => {
    const carpeta = mkdtempSync(join(tmpdir(), 'brot-copias-'));
    for (let d = 1; d <= 32; d++) copiar(db, carpeta, new Date(Date.UTC(2026, 10, d)));
    copiar(db, carpeta, new Date(Date.UTC(2026, 11, 2)));   // mismo día: no duplica
    const copias = readdirSync(carpeta);
    expect(copias.length).toBe(30);
    expect(copias).toContain('brot-2026-12-02.sqlite');
    expect(copias).not.toContain('brot-2026-11-01.sqlite');
  });
});

describe('enlazar dispositivos', () => {
  const montar = async (ahora: () => number) => {
    const clave = 'clave-de-la-pareja-123';
    const otro = crearServidor(espaciosPorClave([{ clave, db: abrir(':memory:') }]), { ahora });
    await new Promise<void>(r => otro.listen(0, '127.0.0.1', r));
    const url = `http://127.0.0.1:${(otro.address() as AddressInfo).port}/api`;
    const pedir = async () => (await (await fetch(`${url}/enlace`, { method: 'POST', headers: { 'x-brot-clave': clave } })).json() as { codigo: string }).codigo;
    const canjear = (codigo: string) => fetch(`${url}/enlace/canjear`, { method: 'POST', body: JSON.stringify({ codigo }) });
    return { otro, url, clave, pedir, canjear };
  };

  it('un código entrega la clave, sirve una sola vez y caduca a los 10 minutos', async () => {
    let t = 1_000_000;
    const { otro, url, clave, pedir, canjear } = await montar(() => t);
    expect((await fetch(`${url}/enlace`, { method: 'POST' })).status).toBe(401);
    const c1 = await pedir();
    expect(c1).toMatch(/^[A-HJ-NP-Z2-9]{8}$/);
    const r1 = await canjear(c1.toLowerCase());
    expect(r1.status).toBe(200);
    expect(await r1.json()).toEqual({ clave });
    expect((await canjear(c1)).status).toBe(404);
    const c2 = await pedir();
    t += CODIGO_MS + 1;
    expect((await canjear(c2)).status).toBe(404);
    await new Promise<void>(r => otro.close(() => r()));
  });

  it('probar códigos al azar bloquea la IP', async () => {
    const { otro, canjear } = await montar(() => 1_000_000);
    for (let i = 0; i < LIMITE_FALLOS; i++) expect((await canjear('AAAAAAAA')).status).toBe(404);
    expect((await canjear('AAAAAAAA')).status).toBe(429);
    await new Promise<void>(r => otro.close(() => r()));
  });

  it('una petición con clave válida no borra los intentos fallidos de código', async () => {
    const { otro, url, clave, canjear } = await montar(() => 1_000_000);
    for (let i = 0; i < LIMITE_FALLOS - 1; i++) await canjear('AAAAAAAA');
    await fetch(`${url}/eventos`, { headers: { 'x-brot-clave': clave } });
    expect((await canjear('AAAAAAAA')).status).toBe(404);
    expect((await canjear('AAAAAAAA')).status).toBe(429);
    await new Promise<void>(r => otro.close(() => r()));
  });
});

describe('límites de tamaño, de respuesta y de cuentas', () => {
  const levantar = async (...args: Parameters<typeof crearServidor>) => {
    const s = crearServidor(...args);
    await new Promise<void>(r => s.listen(0, '127.0.0.1', r));
    return { s, url: `http://127.0.0.1:${(s.address() as AddressInfo).port}/api`, cerrar: () => new Promise<void>(r => s.close(() => r())) };
  };
  const ev = (id: string, datos: Record<string, unknown>) => ({ id, tipo: 'nota', fecha: new Date().toISOString(), dispositivo: 'd1', datos });
  const enviar = (url: string, eventos: unknown[]) => fetch(`${url}/eventos`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ eventos }) });

  it('rechaza un evento con datos enormes y acepta uno normal', async () => {
    const { url, cerrar } = await levantar(abrir(':memory:'));
    expect((await enviar(url, [ev('ok1', { texto: 'hola' })])).status).toBe(200);
    expect((await enviar(url, [ev('gr1', { texto: 'x'.repeat(250_000) })])).status).toBe(400);
    await cerrar();
  });

  it('GET /api/eventos corta la respuesta por bytes y marca mas, sin perder ni repetir eventos', async () => {
    const { url, cerrar } = await levantar(abrir(':memory:'));
    const lote = Array.from({ length: 40 }, (_, i) => ev(`g${i}`, { texto: 'y'.repeat(30_000) }));
    expect((await enviar(url, lote)).status).toBe(200);
    const r1 = await (await fetch(`${url}/eventos?desde=0`)).json() as { eventos: unknown[]; cursor: number; mas: boolean };
    expect(r1.mas).toBe(true);
    expect(r1.eventos.length).toBeGreaterThan(0);
    expect(r1.eventos.length).toBeLessThan(40);
    const r2 = await (await fetch(`${url}/eventos?desde=${r1.cursor}`)).json() as { eventos: unknown[]; mas: boolean };
    expect(r1.eventos.length + r2.eventos.length).toBe(40);
    expect(r2.mas).toBe(false);
    await cerrar();
  });

  it('las respuestas llevan cabeceras de seguridad', async () => {
    const { url, cerrar } = await levantar(abrir(':memory:'));
    const r = await fetch(`${url}/eventos?desde=0`);
    expect(r.headers.get('x-content-type-options')).toBe('nosniff');
    expect(r.headers.get('referrer-policy')).toBe('no-referrer');
    expect(r.headers.get('cache-control')).toBe('no-store');
    await cerrar();
  });

  it('no admite más altas al llegar al tope de cuentas', async () => {
    const compartida = abrir(':memory:');
    const cuentas = Array.from({ length: 10 }, (_, i) => ({ nombre: `n${i}`, clave: `clave-${i}-xxxxxx`, db: compartida }));
    const { url, cerrar } = await levantar(espaciosPorClave(cuentas), { alta: { cuentas, datos: mkdtempSync(join(tmpdir(), 'brot-tope-')) } });
    const r = await fetch(`${url}/cuentas`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ nombre: 'nueva', clave: 'clave-nueva-123' }) });
    expect(r.status).toBe(503);
    await cerrar();
  });
});

describe('registro de cuentas y alta con carpeta existente', () => {
  it('leerRegistro: sin archivo devuelve vacío y con archivo corrupto lanza', () => {
    const datos = mkdtempSync(join(tmpdir(), 'brot-reg-'));
    expect(leerRegistro(datos)).toEqual([]);
    writeFileSync(join(datos, 'cuentas.json'), '{corrupto');
    expect(() => leerRegistro(datos)).toThrow();
  });

  it('el registro se guarda con permisos 0600 y sin dejar archivos temporales', () => {
    const datos = mkdtempSync(join(tmpdir(), 'brot-perm-'));
    crearCuenta('ana', 'clave-de-ana-12', datos, []);
    expect(statSync(join(datos, 'cuentas.json')).mode & 0o777).toBe(0o600);
    expect(readdirSync(datos).filter(f => f.endsWith('.tmp'))).toEqual([]);
  });

  it('un alta cuyo nombre ya tiene carpeta se rechaza con 409 sin abrir esa base', async () => {
    const datos = mkdtempSync(join(tmpdir(), 'brot-dir-'));
    mkdirSync(join(datos, 'huerfana'));
    const cuentas: Cuenta[] = [];
    const s = crearServidor(espaciosPorClave(cuentas), { alta: { cuentas, datos } });
    await new Promise<void>(r => s.listen(0, '127.0.0.1', r));
    const url = `http://127.0.0.1:${(s.address() as AddressInfo).port}/api`;
    const r = await fetch(`${url}/cuentas`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ nombre: 'huerfana', clave: 'clave-nueva-123' }) });
    expect(r.status).toBe(409);
    expect(readdirSync(join(datos, 'huerfana'))).toEqual([]);
    expect(cuentas.length).toBe(0);
    await new Promise<void>(r2 => s.close(() => r2()));
  });
});

describe('subida por tandas de tamaño', () => {
  it('muchos eventos grandes se suben sin superar el límite de la petición', async () => {
    const s = crearServidor(abrir(':memory:'));
    await new Promise<void>(r => s.listen(0, '127.0.0.1', r));
    const url = `http://127.0.0.1:${(s.address() as AddressInfo).port}/api`;
    const grande = new BaseDatos('grande');
    for (let i = 0; i < 14; i++) await registrar('nota', { apartado: `a${i}`, texto: 'z'.repeat(150_000) }, grande);
    expect(await subir(grande, fetch, url)).toBe(14);
    expect(await grande.pendientes.count()).toBe(0);
    await new Promise<void>(r => s.close(() => r()));
  });

  it('leerRegistro trata un archivo vacío como sin cuentas', () => {
    const datos = mkdtempSync(join(tmpdir(), 'brot-vacio-'));
    writeFileSync(join(datos, 'cuentas.json'), '');
    expect(leerRegistro(datos)).toEqual([]);
  });
});

describe('ipCliente (quién llama, para los límites)', () => {
  const pet = (socket: string, headers: Record<string, string> = {}) => ({ headers, socket: { remoteAddress: socket } }) as never;

  it('desde esta misma máquina cree la IP que anuncia el proxy, mejor x-brot-ip que cf-connecting-ip', () => {
    expect(ipCliente(pet('127.0.0.1', { 'x-brot-ip': '203.0.113.7' })).ip).toBe('203.0.113.7');
    expect(ipCliente(pet('::1', { 'cf-connecting-ip': '203.0.113.8' })).ip).toBe('203.0.113.8');
    expect(ipCliente(pet('127.0.0.1', { 'x-brot-ip': '203.0.113.7', 'cf-connecting-ip': '198.51.100.1' })).ip).toBe('203.0.113.7');
  });

  it('un valor que no es una IP, o ninguna cabecera, cae a la dirección del socket', () => {
    expect(ipCliente(pet('127.0.0.1', { 'x-brot-ip': 'no-soy-una-ip' })).ip).toBe('127.0.0.1');
    expect(ipCliente(pet('127.0.0.1')).ip).toBe('127.0.0.1');
  });

  it('desde otra máquina ignora las cabeceras: no se puede falsificar', () => {
    expect(ipCliente(pet('192.168.1.50', { 'x-brot-ip': '8.8.8.8', 'cf-connecting-ip': '8.8.4.4' })).ip).toBe('192.168.1.50');
  });

  it('una IPv6 cuenta por su bloque /64 y ::ffff:a.b.c.d como IPv4', () => {
    const a = ipCliente(pet('127.0.0.1', { 'x-brot-ip': '2001:db8:1:2:aaaa:bbbb:cccc:dddd' }));
    const b = ipCliente(pet('127.0.0.1', { 'x-brot-ip': '2001:db8:1:2::9' }));
    expect(a.cubo).toBe('2001:0db8:0001:0002::/64');
    expect(b.cubo).toBe(a.cubo);
    expect(a.ip).toBe('2001:db8:1:2:aaaa:bbbb:cccc:dddd');
    expect(ipCliente(pet('127.0.0.1', { 'x-brot-ip': '2001:db8::1' })).cubo).toBe('2001:0db8:0000:0000::/64');
    expect(ipCliente(pet('127.0.0.1', { 'x-brot-ip': '::ffff:203.0.113.9' })).cubo).toBe('203.0.113.9');
  });
});
