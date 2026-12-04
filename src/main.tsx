/// <reference types="vite-plugin-pwa/client" />
import { render } from 'preact';
/// <reference types="vite-plugin-pwa/client" />
import './ui/tokens.css';
import './ui/base.css';
import './ui/toast.css';
import './ui/tabla-md.css';
import './ui/revision-examen.css';
import { App } from './app.tsx';
import { iniciarSincronizacion } from './datos/sincronizar.ts';
import { recargarDatos } from './datos/useDatos.ts';

render(<App />, document.getElementById('app')!);

// Instalable y sin conexión: registra el service worker (solo en la versión compilada)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  void import('virtual:pwa-register').then(({ registerSW }) => registerSW({ immediate: true }));
}

// Sincronización con el servidor: sube lo pendiente y baja lo de otros dispositivos
iniciarSincronizacion(recargarDatos);

// Si se publica una versión nueva con esta pestaña abierta, sus archivos antiguos ya no existen: se recarga una sola vez
addEventListener('vite:preloadError', () => {
  try {
    if (sessionStorage.getItem('brot-recarga-chunk')) return;
    sessionStorage.setItem('brot-recarga-chunk', '1');
  } catch { /* sin sessionStorage: se recarga igualmente */ }
  location.reload();
});
addEventListener('load', () => setTimeout(() => { try { sessionStorage.removeItem('brot-recarga-chunk'); } catch { /* nada */ } }, 10000));

// La preferencia antigua «brot-ver-definiciones» ya no se usa: se borra una vez
try { localStorage.removeItem('brot-ver-definiciones'); } catch { /* sin localStorage */ }
