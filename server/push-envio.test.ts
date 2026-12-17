import { describe, expect, it, vi } from 'vitest';
import * as webpush from 'web-push';
import { abrir } from './api.ts';
import { crearEnvio, enviarDebidos, guardar, prepararPush } from './push.ts';

vi.mock('web-push', () => ({ setVapidDetails: vi.fn(), sendNotification: vi.fn(async () => ({})) }));

const FCM = 'https://fcm.googleapis.com/fcm/send/secreto123';
const H = Array.from({ length: 7 }, () => ['20:00']);

describe('envío de avisos', () => {
  it('pide entrega urgente', async () => {
    const enviar = crearEnvio({ publica: 'p', privada: 'q', contacto: 'mailto:a@b.c' });
    await enviar({ endpoint: FCM, p256dh: 'k', auth: 'a' }, { titulo: 't', cuerpo: 'c', url: '/' });
    expect(vi.mocked(webpush.sendNotification).mock.calls[0]![2]).toMatchObject({ urgency: 'high' });
  });
  it('registra el código de un envío fallido sin el endpoint', async () => {
    const db = abrir(':memory:'); prepararPush(db);
    guardar(db, { endpoint: FCM, claves: { p256dh: 'BPublicKeyAAAAAAAA', auth: 'authSecret12' }, horario: H, zona: 'Europe/Madrid' });
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    await enviarDebidos(db, async () => { throw Object.assign(new Error(`rechazado ${FCM}`), { statusCode: 403 }); }, Date.parse('2026-12-09T19:30:00Z'));
    expect(log).toHaveBeenCalledWith('push fallido', 403);
    expect(JSON.stringify(log.mock.calls)).not.toContain('secreto123');
    log.mockRestore();
  });
});
