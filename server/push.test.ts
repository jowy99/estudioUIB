import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { abrir, crearServidor } from './api.ts';
import { avisoDe, baja, endpointValido, enviarDebidos, fallados, guardar, horarioValido, prepararPush, zonaValida, type Aviso } from './push.ts';

const FCM = 'https://fcm.googleapis.com/fcm/send/abc123';
const sub = (o: Record<string, unknown> = {}) => {
  const H: string[][] = [['20:00'], ['20:00'], ['20:00'], ['20:00'], ['20:00'], ['20:00'], ['20:00']];
  return { endpoint: FCM, claves: { p256dh: 'BPublicKeyAAAAAAAA', auth: 'authSecret12' }, horario: H, zona: 'Europe/Madrid', ...o };
};
const nueva = () => { const db = abrir(':memory:'); prepararPush(db); return db; };
const resp = (db: ReturnType<typeof nueva>, id: string, actividad: string, fecha: string, acierto: boolean) =>
  db.prepare("INSERT INTO eventos (id, tipo, fecha, dispositivo, datos, recibido) VALUES (?, 'respuesta', ?, 'd', ?, ?)").run(id, fecha, JSON.stringify({ actividad, acierto }), fecha);
// 2026-12-09 19:30 UTC = 20:30 en Madrid (invierno, UTC+1)
const T = Date.parse('2026-12-09T19:30:00Z');

describe('validación de horario', () => {
  it('acepta 7 arrays válidos', () => {
    expect(horarioValido([['10:00'], ['14:00'], ['20:00'], [], [], ['12:00'], ['11:30']])).toBe(true);
    expect(horarioValido([[], [], [], [], [], [], []])).toBe(true);
  });
  it('rechaza longitud distinta a 7', () => {
    expect(horarioValido([])).toBe(false);
    expect(horarioValido([['10:00'], ['10:00'], ['10:00'], ['10:00'], ['10:00'], ['10:00']])).toBe(false);
  });
  it('rechaza horas inválidas', () => {
    expect(horarioValido([['25:00'], [], [], [], [], [], []])).toBe(false);
    expect(horarioValido([['10:0'], [], [], [], [], [], []])).toBe(false);
  });
  it('rechaza repetidas en un día', () => {
    expect(horarioValido([['10:00', '10:00'], [], [], [], [], [], []])).toBe(false);
  });
  it('rechaza más de 6 horas en un día', () => {
    expect(horarioValido([['10:00','11:00','12:00','13:00','14:00','15:00','16:00'], [], [], [], [], [], []])).toBe(false);
  });
});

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
  it('guarda, actualiza el horario y da de baja', () => {
    const db = nueva();
    expect(guardar(db, sub())).toBe('ok');
    const otro: string[][] = [['08:00'], ['08:00'], ['08:00'], ['08:00'], ['08:00'], ['08:00'], ['08:00']];
    expect(guardar(db, sub({ horario: otro }))).toBe('ok');
    expect(db.prepare('SELECT horario FROM suscripciones').all()).toEqual([{ horario: JSON.stringify(otro) }]);
    expect(baja(db, FCM)).toBe(true);
    expect(baja(db, FCM)).toBe(false);
  });
  it('rechaza datos no válidos y pone tope de dispositivos', () => {
    const db = nueva();
    for (const malo of [null, sub({ endpoint: 'https://evil.example/x' }), sub({ horario: [['25:00'],[],[],[],[],[],[]] }), sub({ horario: [] }), sub({ horario: undefined, hora: '20:00' }), sub({ horario: [['10:00','10:00'],['10:00','10:00'],['10:00','10:00'],['10:00','10:00'],['10:00','10:00'],['10:00','10:00'],['10:00','10:00']] }), sub({ zona: 'x' }), sub({ claves: {} })]) expect(guardar(db, malo)).toBe('no valida');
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
    const db = nueva(); guardar(db, sub({ horario: [['20:00'],['20:00'],['20:00'],['20:00'],['20:00'],['20:00'],['20:00']] }));
    const enviados: Aviso[] = [];
    const enviar = async (_s: unknown, a: Aviso) => { enviados.push(a); };
    expect(await enviarDebidos(db, enviar, Date.parse('2026-12-09T18:30:00Z'))).toBe(0);   // 19:30 en Madrid: aún no
    expect(await enviarDebidos(db, enviar, T)).toBe(1);                                    // 20:30: toca
    expect(await enviarDebidos(db, enviar, T + 60_000)).toBe(0);                           // mismo día: no repite
    expect(await enviarDebidos(db, enviar, T + 24 * 3600_000)).toBe(1);                    // día siguiente
    expect(enviados).toHaveLength(2);
  });
  it('respeta la zona de cada dispositivo', async () => {
    const db = nueva(); guardar(db, sub({ zona: 'America/Mexico_City', horario: [['20:00'],['20:00'],['20:00'],['20:00'],['20:00'],['20:00'],['20:00']] }));   // a las 19:30 UTC allí son las 13:30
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
  it('varias franjas el mismo día envía una por franja', async () => {
    const db = nueva();
    const miEje: string[][] = [[], [], ['10:00','14:00','20:00'], [], [], [], []];
    guardar(db, sub({ horario: miEje }));
    const enviados: Aviso[] = [];
    const enviar = async (_s: unknown, a: Aviso) => { enviados.push(a); };
    // 10:05 miércoles Madrid → envía 1 (primera franja)
    expect(await enviarDebidos(db, enviar, Date.parse('2026-12-09T09:05:00Z'))).toBe(1);
    // 10:06 miércoles Madrid → no repite (mismo dia+franja)
    expect(await enviarDebidos(db, enviar, Date.parse('2026-12-09T09:06:00Z'))).toBe(0);
    // 14:02 miércoles Madrid → envía 1 (segunda franja)
    expect(await enviarDebidos(db, enviar, Date.parse('2026-12-09T13:02:00Z'))).toBe(1);
    // 20:10 miércoles Madrid → envía 1 (tercera franja)
    expect(await enviarDebidos(db, enviar, Date.parse('2026-12-09T19:10:00Z'))).toBe(1);
    expect(enviados).toHaveLength(3);
  });
  it('día sin aviso no envía, pero el siguiente día sí', async () => {
    const db = nueva();
    const miEje: string[][] = [[], [], [], ['10:00'], [], [], []];
    guardar(db, sub({ horario: miEje }));
    const enviados: Aviso[] = [];
    const enviar = async (_s: unknown, a: Aviso) => { enviados.push(a); };
    // miércoles 20:30 Madrid → 0 (miércoles vacío)
    expect(await enviarDebidos(db, enviar, T)).toBe(0);
    // jueves 11:00 Madrid → 1 (jueves tiene 10:00)
    expect(await enviarDebidos(db, enviar, Date.parse('2026-12-10T10:00:00Z'))).toBe(1);
  });
  it('pasada la ventana (90 min) no envía ni marca ultimo', async () => {
    const db = nueva();
    const miEje: string[][] = [[], [], ['10:00'], [], [], [], []];
    guardar(db, sub({ horario: miEje }));
    const enviados: Aviso[] = [];
    const enviar = async (_s: unknown, a: Aviso) => { enviados.push(a); };
    // 12:00 Madrid (11:00 UTC) → más de 90 min desde 10:00
    expect(await enviarDebidos(db, enviar, Date.parse('2026-12-09T11:00:00Z'))).toBe(0);
    // comprobar que no se marcó ultimo
    expect(db.prepare('SELECT ultimo FROM suscripciones').get()).toEqual({ ultimo: null });
  });
  it('cada día su horario', async () => {
    const db = nueva();
    const miEje: string[][] = [['19:15'], ['13:00','19:15'], [], [], [], [], []];
    guardar(db, sub({ horario: miEje }));
    const enviados: Aviso[] = [];
    const enviar = async (_s: unknown, a: Aviso) => { enviados.push(a); };
    // lunes 19:20 Madrid → envía 1 (19:15)
    expect(await enviarDebidos(db, enviar, Date.parse('2026-12-07T18:20:00Z'))).toBe(1);
    // martes 13:05 Madrid → envía 1 (13:00)
    expect(await enviarDebidos(db, enviar, Date.parse('2026-12-08T12:05:00Z'))).toBe(1);
  });
  it('migración: crea tabla vieja y preparaPush la actualiza', () => {
    const db = abrir(':memory:');
    db.exec('DROP TABLE IF EXISTS suscripciones');
    db.exec('CREATE TABLE suscripciones (endpoint TEXT PRIMARY KEY, p256dh TEXT NOT NULL, auth TEXT NOT NULL, hora TEXT NOT NULL, zona TEXT NOT NULL, ultimo TEXT)');
    prepararPush(db);
    const info = db.prepare('PRAGMA table_info(suscripciones)').all();
    const nombres = info.map(c => c.name);
    expect(nombres).toContain('horario');
    expect(nombres).not.toContain('hora');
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
