// Avisos push de Brot: se carga desde el service worker de workbox (vite.config.ts → importScripts).
self.addEventListener('push', (evento) => {
  let aviso = { titulo: 'Brot', cuerpo: 'Hoy toca estudiar un rato.', url: '/' };
  try { aviso = { ...aviso, ...evento.data.json() }; } catch { /* sin datos: aviso por defecto */ }
  evento.waitUntil(self.registration.showNotification(aviso.titulo, {
    body: aviso.cuerpo,
    icon: '/iconos/icono-192.png',
    badge: '/iconos/insignia-96.png',
    tag: 'brot-aviso',
    data: { url: aviso.url },
  }));
});

self.addEventListener('notificationclick', (evento) => {
  evento.notification.close();
  const url = new URL(evento.notification.data?.url || '/', self.location.origin).href;
  evento.waitUntil((async () => {
    const abiertas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const propia = abiertas.find((c) => new URL(c.url).origin === self.location.origin);
    if (propia) { await propia.focus(); if ('navigate' in propia && propia.url !== url) await propia.navigate(url); return; }
    await self.clients.openWindow(url);
  })());
});
