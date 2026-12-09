import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { abrir, crearServidor } from './api.ts';
import { avisoDe, baja, endpointValido, enviarDebidos, fallados, guardar, prepararPush, zonaValida, type Aviso } from './push.ts';

const FCM = 'https://fcm.googleapis.com/fcm/send/abc123';
const sub = (o: Record<string, unknown> = {}) => ({ endpoint: FCM, claves: { p256dh: 'BPublicKeyAAAAAAAA', auth: 'authSecret12' }, hora: '20:00', zona: 'Europe/Madrid', ...o });
const nueva = () => { const db = abrir(':memory:'); prepararPush(db); return db; };
const resp = (db: ReturnType<typeof nueva>, id: string, actividad: string, fecha: string, acierto: boolean) =>
  db.prepare("INSERT INTO eventos (id, tipo, fecha, dispositivo, datos, recibido) VALUES (?, 'respuesta', ?, 'd', ?, ?)").run(id, fecha, JSON.stringify({ actividad, acierto }), fecha);
// 2026-12-09 19:30 UTC = 20:30 en Madrid (invierno, UTC+1)
const T = Date.parse('2026-12-09T19:30:00Z');

describe('endpoint y zona', () => {
  it('solo acepta servicios push de navegadores por https', () => {
    expect(endpointValido(FCM)).toBe(true);
    expect(endpointValido('https://updates.push.services.mozilla.com/wpush/v2/x')).toBe(true);
    for (const malo of ['http://fcm.googleapis.com/x', 'https://127.0.0.1/x', 'https://evil.example/x', 'https://fcm.googleapis.com.evil.example/x',
      'https://u:p@fcm.googleapis.com/x', 'https://fcm.googleapis.com:8443/x', 'https://169.254.169.254/latest', 42, null]) expect(endpointValido(malo)).toBe(false);
  });
  it('rechaza zonas inventadas', () => { expect(zonaValida('Europe/Madrid')).toBe(true); expect(zonaValida('Marte/Olimpo')).toBe(false); });
});

describe('guardar y dar de baja', () => {
  it('guarda, actualiza la hora y da de baja', () => {
    const db = nueva();
    expect(guardar(db, sub())).toBe('ok');
    expect(guardar(db, sub({ hora: '08:15' }))).toBe('ok');
    expect(db.prepare('SELECT hora FROM suscripciones').all()).toEqual([{ hora: '08:15' }]);
    expect(baja(db, FCM)).toBe(true);
    expect(baja(db, FCM)).toBe(false);
  });
  it('rechaza datos no válidos y pone tope de dispositivos', () => {
    const db = nueva();
    for (const malo of [null, sub({ endpoint: 'https://evil.example/x' }), sub({ hora: '25:00' }), sub({ zona: 'x' }), sub({ claves: {} })]) expect(guardar(db, malo)).toBe('no valida');
    for (let i = 0; i < 10; i++) expect(guardar(db, sub({ endpoint: `https://fcm.googleapis.com/fcm/send/${i}` }))).toBe('ok');
    expect(guardar(db, sub({ endpoint: 'https://fcm.googleapis.com/fcm/send/otra' }))).toBe('demasiadas');
  });
});

describe('aviso diario', () => {
  it('cuenta como falladas solo las preguntas cuya última respuesta falló', () => {
    const db = nueva();
    resp(db, '1', 'q1', '2026-12-01T10:00:00Z', false);
    resp(db, '2', 'q1', '2026-12-02T10:00:00Z', true);    // q1 ya acertada
    resp(db, '3', 'q2', '2026-12-01T10:00:00Z', true);
    resp(db, '4', 'q2', '2026-12-03T10:00:00Z', false);   // q2 fallada la última vez
    resp(db, '5', 'q3', '2026-12-03T10:00:00Z', false);
    expect(fallados(db)).toBe(2);
    expect(avisoDe(2).cuerpo).toContain('2 preguntas');
    expect(avisoDe(1).cuerpo).toContain('1 pregunta');
    expect(avisoDe(0).cuerpo).toContain('estudiar');
  });
  it('envía una vez al día, a su hora local, y no antes', async () => {
    const db = nueva(); guardar(db, sub({ hora: '20:00' }));
    const enviados: Aviso[] = [];
    const enviar = async (_s: unknown, a: Aviso) => { enviados.push(a); };
    expect(await enviarDebidos(db, enviar, Date.parse('2026-12-09T18:30:00Z'))).toBe(0);   // 19:30 en Madrid: aún no
    expect(await enviarDebidos(db, enviar, T)).toBe(1);                                    // 20:30: toca
    expect(await enviarDebidos(db, enviar, T + 60_000)).toBe(0);                           // mismo día: no repite
    expect(await enviarDebidos(db, enviar, T + 24 * 3600_000)).toBe(1);                    // día siguiente
    expect(enviados).toHaveLength(2);
  });
  it('respeta la zona de cada dispositivo', async () => {
    const db = nueva(); guardar(db, sub({ zona: 'America/Mexico_City', hora: '20:00' }));   // a las 19:30 UTC allí son las 13:30
    expect(await enviarDebidos(db, async () => {}, T)).toBe(0);
  });
  it('borra la suscripción si el servicio push dice que ya no existe y no repite si falla', async () => {
    const db = nueva(); guardar(db, sub());
    let llamadas = 0;
    const caida = async () => { llamadas++; throw Object.assign(new Error('gone'), { statusCode: 410 }); };
    expect(await enviarDebidos(db, caida, T)).toBe(0);
    expect(db.prepare('SELECT COUNT(*) AS n FROM suscripciones').get()).toEqual({ n: 0 });
    guardar(db, sub());
    const rota = async () => { llamadas++; throw new Error('red'); };
    await enviarDebidos(db, rota, T); await enviarDebidos(db, rota, T + 60_000);
    expect(llamadas).toBe(2);   // 1 de la caída + 1 de la rota; el minuto siguiente no reintenta
  });
});

describe('rutas /api/push', () => {
  let servidor: Server, base = '', sinClaves: Server, baseSin = '';
  const db = nueva();
  beforeAll(async () => {
    servidor = crearServidor(db, { vapid: { publica: 'BClavePublicaDePrueba' } });
    sinClaves = crearServidor(nueva());
    await Promise.all([servidor, sinClaves].map(s => new Promise<void>(r => s.listen(0, '127.0.0.1', r))));
    base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}/api`;
    baseSin = `http://127.0.0.1:${(sinClaves.address() as AddressInfo).port}/api`;
  });
  afterAll(() => Promise.all([servidor, sinClaves].map(s => new Promise<void>(r => s.close(() => r())))));
  const post = (url: string, cuerpo: unknown) => fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(cuerpo) });

  it('sin claves VAPID no existe', async () => {
    expect((await fetch(`${baseSin}/push/clave`)).status).toBe(404);
    expect((await post(`${baseSin}/push`, sub())).status).toBe(404);
  });
  it('da la clave pública, suscribe, rechaza lo no válido y da de baja', async () => {
    expect(await (await fetch(`${base}/push/clave`)).json()).toEqual({ clave: 'BClavePublicaDePrueba' });
    expect((await post(`${base}/push`, sub())).status).toBe(200);
    expect(db.prepare('SELECT COUNT(*) AS n FROM suscripciones').get()).toEqual({ n: 1 });
    expect((await post(`${base}/push`, sub({ endpoint: 'https://evil.example/x' }))).status).toBe(400);
    expect((await post(`${base}/push/baja`, { endpoint: FCM })).status).toBe(200);
    expect(db.prepare('SELECT COUNT(*) AS n FROM suscripciones').get()).toEqual({ n: 0 });
  });
});
