// Prueba de extremo a extremo de la sincronización: la API real (SQLite en memoria) y dos dispositivos
// con su propia base local (fake-indexeddb), uno de ellos «sin conexión» durante un rato.
import 'fake-indexeddb/auto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { mkdtempSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { abrir, copiar, crearServidor, LIMITE_ESCRITURAS } from './api.ts';
import { BaseDatos, ajuste, guardarAjuste, registrar, todosLosEventos } from '../src/datos/db.ts';
import { bajar, subir } from '../src/datos/sincronizar.ts';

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
