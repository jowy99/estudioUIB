/** Cliente de notificaciones push: estado, activación, horario y baja. */

import type { Horario } from '../estudio/avisos.ts';
import { CLAVE_SYNC } from './sincronizar.ts';

/** Clave de localStorage donde se guarda el último horario en JSON. */
export const CLAVE_HORARIO = 'brot-avisos-horario';

/** Estado del servicio push en el navegador actual. */
export type EstadoPush = 'no-soportado' | 'instalar' | 'bloqueado' | 'sin-servidor' | 'desactivado' | 'activado';

/** Convierte una cadena base64url (con `-` y `_`, sin relleno) en un Uint8Array. */
export function urlBase64ABytes(b64: string): Uint8Array<ArrayBuffer> {
  // Añadir relleno `=` hasta que la longitud sea múltiplo de 4
  const relleno = (4 - (b64.length % 4)) % 4;
  const base64 = b64 + '='.repeat(relleno);
  // Sustituir caracteres base64url por base64 estándar
  const normal = base64.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(normal);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

/** El servidor exige la clave de acceso también para pedir la clave pública VAPID. */
function cabeceraClave(): Record<string, string> {
  try {
    const clave = localStorage.getItem(CLAVE_SYNC);
    return clave ? { 'x-brot-clave': clave } : {};
  } catch {
    return {};   // almacenamiento no disponible (modo privado): sin cabecera
  }
}

/** Devuelve el estado actual del push en este navegador. */
export async function estadoPush(): Promise<EstadoPush> {
  // 1. Comprobar soporte del navegador
  if (
    !('serviceWorker' in navigator) ||
    !('PushManager' in globalThis) ||
    !('Notification' in globalThis)
  ) {
    if (/iPhone|iPod|iPad/.test(navigator.userAgent)) return 'instalar';
    return 'no-soportado';
  }

  // 2. Comprobar que el servidor soporta push. Sin clave no se pregunta: respondería 401
  // y cada 401 cuenta como clave incorrecta (a la décima bloquea la IP, también para vincular).
  const cabecera = cabeceraClave();
  if (!cabecera['x-brot-clave']) return 'sin-servidor';
  try {
    const r = await fetch('/api/push/clave', { headers: cabecera });
    if (!r.ok) return 'sin-servidor';
  } catch {
    return 'sin-servidor';
  }

  // 3. Comprobar permiso de notificaciones
  if (globalThis.Notification.permission === 'denied') return 'bloqueado';

  // 4. Comprobar suscripción activa
  const reg = await navigator.serviceWorker.ready;
  const sub = await reg.pushManager.getSubscription();
  if (sub && globalThis.Notification.permission === 'granted') return 'activado';
  return 'desactivado';
}

/** Activa el push: pide permiso, se suscribe y envía el horario al servidor. */
export async function activarPush(h: Horario): Promise<'ok' | 'denegado' | 'error'> {
  try {
    if (await Notification.requestPermission() !== 'granted') return 'denegado';

    const r = await fetch('/api/push/clave', { headers: cabeceraClave() });
    const { clave } = await r.json();

    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ABytes(clave),
    });

    const ok = await enviar(sub, h);
    if (!ok) {
      await sub.unsubscribe();
      return 'error';
    }
    localStorage.setItem(CLAVE_HORARIO, JSON.stringify(h));
    return 'ok';
  } catch {
    return 'error';
  }
}

/** Reenvía la suscripción con un nuevo horario al servidor. */
export async function guardarHorarioPush(h: Horario): Promise<boolean> {
  const reg = await navigator.serviceWorker.ready;
  const sub = await reg.pushManager.getSubscription();
  if (!sub) return false;
  const ok = await enviar(sub, h);
  if (ok) localStorage.setItem(CLAVE_HORARIO, JSON.stringify(h));
  return ok;
}

/** Desactiva el push: da de baja la suscripción y borra el horario local. */
export async function desactivarPush(): Promise<void> {
  try {
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if (sub) {
      const clave = localStorage.getItem(CLAVE_SYNC);
      await fetch('/api/push/baja', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          ...(clave ? { 'x-brot-clave': clave } : {}),
        },
        body: JSON.stringify({ endpoint: sub.endpoint }),
      }).catch(() => {});
      await sub.unsubscribe();
    }
  } finally {
    localStorage.removeItem(CLAVE_HORARIO);
  }
}

/** Envía la suscripción y el horario al servidor. Devuelve true si ok. */
async function enviar(sub: PushSubscription, h: Horario): Promise<boolean> {
  const clave = localStorage.getItem(CLAVE_SYNC);
  const keys = sub.toJSON().keys;
  if (!keys) return false;
  const p256dh = keys.p256dh;
  const auth = keys.auth;
  if (!p256dh || !auth) return false;
  const r = await fetch('/api/push', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(clave ? { 'x-brot-clave': clave } : {}),
    },
    body: JSON.stringify({
      endpoint: sub.endpoint,
      claves: { p256dh, auth },
      horario: h,
      zona: Intl.DateTimeFormat().resolvedOptions().timeZone,
    }),
  });
  return r.ok;
}
