/// <reference types="vite-plugin-pwa/client" />
import { render } from 'preact';
/// <reference types="vite-plugin-pwa/client" />
import './ui/tokens.css';
import './ui/base.css';
import { App } from './app.tsx';

render(<App />, document.getElementById('app')!);

// Instalable y sin conexión: registra el service worker (solo en la versión compilada)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  void import('virtual:pwa-register').then(({ registerSW }) => registerSW({ immediate: true }));
}
