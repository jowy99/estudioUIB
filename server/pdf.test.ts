// PDF del resumen hecho en el servidor (#29): datos validados, texto escapado, Chromium sin JavaScript ni red.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { createServer, request, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { chromium } from 'playwright-core';
import { abrir, crearServidor } from './api.ts';
import { generarPdf, htmlResumen, validarResumen, LIMITE_PDF, MAX_TEXTO_PDF } from './pdf.ts';

const tema = (nota: string) => ({ id: 't1', titulo: 'La célula', asignatura: 'Biología', apartados: [{ id: 't1-1', titulo: 'Membrana', subrayados: ['Bicapa lipídica'], nota }] });

describe('validarResumen', () => {
  it('acepta un resumen bien formado', () => {
    expect(validarResumen({ resumen: [tema('nota')] })).toHaveLength(1);
  });
  it('rechaza formas raras, vacíos y textos demasiado largos', () => {
    expect(validarResumen(null)).toBeNull();
    expect(validarResumen({ resumen: [] })).toBeNull();
    expect(validarResumen({ resumen: [{ ...tema(''), titulo: 3 }] })).toBeNull();
    expect(validarResumen({ resumen: [{ ...tema(''), apartados: [{ id: 'a', titulo: 'b', subrayados: [1], nota: '' }] }] })).toBeNull();
    expect(validarResumen({ resumen: [tema('x'.repeat(MAX_TEXTO_PDF + 1))] })).toBeNull();
  });
});

describe('htmlResumen', () => {
  const html = htmlResumen([tema('<script>alert(1)</script><img src=x onerror=alert(2)>')], '7 de diciembre de 2026');
  it('escapa todo el texto del usuario', () => {
    expect(html).not.toContain('<script>alert');
    expect(html).not.toContain('<img');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
  });
  it('lleva portada, tema y una CSP que no deja cargar nada', () => {
    expect(html).toContain('class="rs-portada"');
    expect(html).toContain('Biología');
    expect(html).toContain("default-src 'none'");
  });
});

describe('POST /api/pdf', () => {
  let servidor: Server, base = '';
  const hechos: string[] = [];
  beforeAll(async () => {
    servidor = crearServidor(abrir(':memory:'), { clave: 'clave-de-prueba', pdf: async html => { hechos.push(html); return Buffer.from('%PDF-falso'); } });
    await new Promise<void>(r => servidor.listen(0, '127.0.0.1', r));
    base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}/api/pdf`;
  });
  afterAll(() => { servidor.close(); });
  const pedir = (cuerpo: unknown, clave = 'clave-de-prueba') => fetch(base, { method: 'POST', headers: { 'content-type': 'application/json', 'x-brot-clave': clave }, body: JSON.stringify(cuerpo) });

  it('sin la clave de la cuenta responde 401 y no genera nada', async () => {
    expect((await pedir({ resumen: [tema('')] }, 'otra-clave-mala')).status).toBe(401);
    expect(hechos).toHaveLength(0);
  });
  it('con datos no válidos responde 400', async () => {
    expect((await pedir({ resumen: 'hola' })).status).toBe(400);
  });
  it('devuelve el PDF con cabeceras de descarga sin caché', async () => {
    const r = await pedir({ resumen: [tema('nota')] });
    expect(r.status).toBe(200);
    expect(r.headers.get('content-type')).toBe('application/pdf');
    expect(r.headers.get('cache-control')).toBe('no-store');
    expect(r.headers.get('content-disposition')).toContain('attachment');
    expect(Buffer.from(await r.arrayBuffer()).toString()).toBe('%PDF-falso');
  });
  it(`limita a ${LIMITE_PDF} PDF por minuto`, async () => {
    const estados: number[] = [];
    for (let i = 0; i < LIMITE_PDF + 1; i++) estados.push((await pedir({ resumen: [tema('n')] })).status);
    expect(estados).toContain(429);
  });
});

// Auditoría #29: los límites se reservan antes de leer el cuerpo; si no, peticiones lentas a la vez los saltan.
describe('POST /api/pdf con peticiones simultáneas y cuerpo lento', () => {
  it('no abre más de 2 Chromium a la vez ni pasa del límite por minuto', async () => {
    let abiertos = 0, maximo = 0;
    const soltar: (() => void)[] = [];
    const srv = crearServidor(abrir(':memory:'), { clave: 'clave-de-prueba', pdf: async () => { abiertos++; maximo = Math.max(maximo, abiertos); await new Promise<void>(r => soltar.push(r)); abiertos--; return Buffer.from('%PDF'); } });
    await new Promise<void>(r => srv.listen(0, '127.0.0.1', r));
    const { port } = srv.address() as AddressInfo;
    const cuerpo = JSON.stringify({ resumen: [tema('n')] });
    const lenta = () => new Promise<number>(resolver => {
      const req = request({ host: '127.0.0.1', port, path: '/api/pdf', method: 'POST', headers: { 'content-type': 'application/json', 'x-brot-clave': 'clave-de-prueba', 'content-length': Buffer.byteLength(cuerpo) } }, r => { r.resume(); resolver(r.statusCode ?? 0); });
      req.write(cuerpo.slice(0, 5));
      setTimeout(() => req.end(cuerpo.slice(5)), 150);
    });
    const estados = Promise.all(Array.from({ length: LIMITE_PDF + 2 }, lenta));
    await new Promise(r => setTimeout(r, 400));
    soltar.forEach(f => f());
    const fin = await estados;
    srv.close();
    expect(maximo).toBeLessThanOrEqual(2);
    expect(fin.filter(e => e === 200).length).toBeLessThanOrEqual(2);
  });
});

// Con el Chromium de Playwright instalado (en local y en el servidor); sin él, se salta.
describe.skipIf(!existsSync(chromium.executablePath()))('generarPdf con Chromium real', () => {
  let espia: Server, url = '', peticiones = 0;
  beforeAll(async () => {
    espia = createServer((_q, s) => { peticiones++; s.end('x'); });
    await new Promise<void>(r => espia.listen(0, '127.0.0.1', r));
    url = `http://127.0.0.1:${(espia.address() as AddressInfo).port}`;
  });
  afterAll(() => { espia.close(); });

  it('hace un PDF de verdad', async () => {
    const pdf = await generarPdf(htmlResumen([tema('nota')], 'hoy'));
    expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');
  }, 30_000);
  it('no hace ninguna petición de red ni ejecuta JavaScript, aunque el HTML lo pida', async () => {
    const html = `<!doctype html><link rel="stylesheet" href="${url}/a.css"><img src="${url}/b.png"><iframe src="${url}/c"></iframe><script>fetch('${url}/d')</script><p>hola</p>`;
    const pdf = await generarPdf(html);
    expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');
    expect(peticiones).toBe(0);
  }, 30_000);
});

// Auditoría #29: Playwright añade --no-sandbox salvo que se pida el sandbox de forma expresa.
describe('generarPdf arranca Chromium con sandbox', () => {
  it('pasa chromiumSandbox: true al lanzar', async () => {
    const { readFileSync } = await import('node:fs');
    const fuente = readFileSync(new URL('./pdf.ts', import.meta.url), 'utf8');
    expect(fuente).toMatch(/chromium\.launch\(\{[^}]*chromiumSandbox:\s*true/);
  });
});
