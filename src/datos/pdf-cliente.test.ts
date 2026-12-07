// #29: en iPhone/iPad el resumen se guarda como PDF hecho en el servidor (window.print() no deja).
import { afterEach, describe, expect, it, vi } from 'vitest';
import { esIOS } from '../ui/plataforma.ts';
import { pedirPdf, CLAVE_SYNC } from './sincronizar.ts';
import type { TemaResumen } from '../estudio/resumen-propio.ts';

const resumen: TemaResumen[] = [{ id: 't1', titulo: 'La célula', asignatura: 'Biología', apartados: [{ id: 't1-1', titulo: 'Membrana', subrayados: ['Bicapa'], nota: '' }] }];
const conClave = (clave: string | null) => vi.stubGlobal('localStorage', { getItem: (k: string) => (k === CLAVE_SYNC ? clave : null) });
afterEach(() => { vi.unstubAllGlobals(); });

describe('esIOS', () => {
  it('reconoce iPhone y el iPad que se presenta como Mac táctil', () => {
    expect(esIOS({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', maxTouchPoints: 5 })).toBe(true);
    expect(esIOS({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', maxTouchPoints: 5 })).toBe(true);
  });
  it('no confunde un Mac ni un PC de escritorio', () => {
    expect(esIOS({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', maxTouchPoints: 0 })).toBe(false);
    expect(esIOS({ userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', maxTouchPoints: 0 })).toBe(false);
  });
});

describe('pedirPdf', () => {
  it('sin clave de sincronización no llama al servidor', async () => {
    conClave(null);
    const pedir = vi.fn();
    await expect(pedirPdf(resumen, pedir)).rejects.toThrow('sincronizado');
    expect(pedir).not.toHaveBeenCalled();
  });
  it('manda la clave y solo los datos del resumen, y devuelve el PDF', async () => {
    conClave('mi-clave-larga');
    const pedir = vi.fn(async () => new Response('%PDF-1', { headers: { 'content-type': 'application/pdf' } }));
    const pdf = await pedirPdf(resumen, pedir);
    expect(await pdf.text()).toBe('%PDF-1');
    const [url, init] = pedir.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('/api/pdf');
    expect((init.headers as Record<string, string>)['x-brot-clave']).toBe('mi-clave-larga');
    expect(JSON.parse(init.body as string)).toEqual({ resumen });
  });
  it('explica el límite, la falta de conexión y cualquier otro fallo', async () => {
    conClave('mi-clave-larga');
    await expect(pedirPdf(resumen, async () => new Response('{}', { status: 429 }))).rejects.toThrow('Espera un minuto');
    await expect(pedirPdf(resumen, async () => { throw new TypeError('Failed to fetch'); })).rejects.toThrow('Sin conexión');
    await expect(pedirPdf(resumen, async () => new Response('{}', { status: 503, headers: { 'content-type': 'application/json' } }))).rejects.toThrow('No se pudo hacer el PDF');
  });
});
