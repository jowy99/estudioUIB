// PDF del resumen de apuntes hecho en el servidor (#29): en el iPhone, window.print() no deja guardar PDF.
// Seguridad: solo se aceptan datos con forma fija (nunca HTML), todo el texto se escapa, y Chromium abre
// la página sin JavaScript, sin red (toda petición se aborta) y con una CSP que no deja cargar nada.
import type { TemaResumen } from '../src/estudio/resumen-propio.ts';

export const LIMITE_PDF = 5;               // PDF por minuto y por IP
export const MAX_TEXTO_PDF = 300_000;      // caracteres de texto en total
const MAX_TEMAS = 200, MAX_APARTADOS = 2000, MAX_CORTO = 300;
const TIEMPO_MS = 20_000;

const texto = (x: unknown, max: number): x is string => typeof x === 'string' && x.length <= max;
const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Devuelve el resumen si tiene la forma exacta y cabe en los límites; si no, null. */
export function validarResumen(cuerpo: unknown): TemaResumen[] | null {
  const lista = (cuerpo as { resumen?: unknown } | null)?.resumen;
  if (!Array.isArray(lista) || lista.length === 0 || lista.length > MAX_TEMAS) return null;
  let total = 0, apartados = 0;
  const salida: TemaResumen[] = [];
  for (const t of lista as unknown[]) {
    if (!t || typeof t !== 'object') return null;
    const { id, titulo, asignatura, apartados: aps } = t as Record<string, unknown>;
    if (!texto(id, MAX_CORTO) || !texto(titulo, MAX_CORTO) || !texto(asignatura, MAX_CORTO) || !Array.isArray(aps)) return null;
    const limpios: TemaResumen['apartados'] = [];
    for (const a of aps as unknown[]) {
      if (!a || typeof a !== 'object') return null;
      const { id: aid, titulo: atitulo, subrayados, nota } = a as Record<string, unknown>;
      if (!texto(aid, MAX_CORTO) || !texto(atitulo, MAX_CORTO) || !texto(nota, MAX_TEXTO_PDF) || !Array.isArray(subrayados) || !subrayados.every(s => texto(s, MAX_TEXTO_PDF))) return null;
      const subs = subrayados as string[];
      total += nota.length + subs.reduce((n, s) => n + s.length, 0);
      limpios.push({ id: aid, titulo: atitulo, subrayados: subs, nota });
    }
    apartados += limpios.length;
    total += titulo.length + asignatura.length;
    salida.push({ id, titulo, asignatura, apartados: limpios });
  }
  return total > MAX_TEXTO_PDF || apartados > MAX_APARTADOS ? null : salida;
}

const CSS = `@page{size:A4;margin:18mm 16mm;@bottom-center{content:"Brot · " counter(page);font-size:9pt;color:#666}}
*{box-sizing:border-box}
body{margin:0;font:11pt/1.5 -apple-system,"Helvetica Neue",Arial,"DejaVu Sans",sans-serif;color:#111;background:#fff}
.rs-portada{display:grid;align-content:center;gap:8mm;min-height:235mm;break-after:page;border-left:3mm solid #111;padding-left:10mm}
.rs-marca{margin:0;font-weight:700;font-size:11pt;letter-spacing:.25em;text-transform:uppercase;color:#444}
.rs-portada h1{margin:0;font-size:34pt;line-height:1.1;font-weight:800}
.rs-sub{margin:0;font-size:16pt;color:#222}
.rs-meta{margin:0;font-size:10pt;color:#555}
section+section{break-before:page}
.rs-tema{margin:0 0 6mm;font-size:18pt}
.rs-tema small{display:block;font-size:10pt;font-weight:400;color:#555}
.rs-ap{border:1px solid #bbb;border-radius:3mm;padding:4mm 5mm;margin:0 0 4mm;break-inside:avoid}
.rs-ap h3{margin:0 0 2mm;font-size:12pt}
.ap-subs{margin:0;padding-left:5mm}
.ap-subs li{margin:1mm 0}
mark{background:#ffe680;color:#111;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.rs-nota{margin:2mm 0 0;white-space:pre-wrap;color:#222}`;

/** Hoja del resumen con portada (la misma que imprime el escritorio), con todo el texto escapado. */
export function htmlResumen(resumen: TemaResumen[], fecha: string): string {
  const asignaturas = [...new Set(resumen.map(t => t.asignatura))];
  const una = asignaturas.length === 1;
  const titulo = una ? asignaturas[0]! : 'Mis apuntes';
  const sub = resumen.length === 1 ? resumen[0]!.titulo : una ? `${resumen.length} temas` : `${asignaturas.length} asignaturas`;
  const temas = resumen.map(t => `<section><h2 class="rs-tema">${esc(t.titulo)}<small>${esc(t.asignatura)}</small></h2>${t.apartados.map(a => `<article class="rs-ap"><h3>${esc(a.titulo)}</h3><ul class="ap-subs">${a.subrayados.map(s => `<li><mark>${esc(s)}</mark></li>`).join('')}</ul>${a.nota ? `<p class="rs-nota">${esc(a.nota)}</p>` : ''}</article>`).join('')}</section>`).join('');
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'"><title>${esc(titulo)}</title><style>${CSS}</style></head><body><header class="rs-portada"><p class="rs-marca">Brot</p><h1>${esc(titulo)}</h1><p class="rs-sub">${esc(sub)}</p><p class="rs-meta">Subrayados y notas · ${esc(fecha)}</p></header>${temas}</body></html>`;
}

/** Convierte HTML en PDF con Chromium sin interfaz: sin JavaScript, sin red y con tiempo máximo.
 * BROT_CHROMIUM: ruta del Chromium del servidor; sin ella, el que instala Playwright. */
export async function generarPdf(html: string): Promise<Buffer> {
  const { chromium } = await import('playwright-core');
  const navegador = await chromium.launch({ executablePath: process.env.BROT_CHROMIUM || undefined, timeout: TIEMPO_MS, chromiumSandbox: true });
  try {
    const contexto = await navegador.newContext({ javaScriptEnabled: false, offline: true, serviceWorkers: 'block' });
    await contexto.route('**/*', ruta => ruta.abort());
    const pagina = await contexto.newPage();
    pagina.setDefaultTimeout(TIEMPO_MS);
    await pagina.setContent(html, { waitUntil: 'load' });
    // Tope global: pdf() no respeta setDefaultTimeout y un resumen enorme ocuparía una de las 2 plazas sin fin.
    let reloj: ReturnType<typeof setTimeout> | undefined;
    const tope = new Promise<never>((_, mal) => { reloj = setTimeout(() => mal(new Error('PDF demasiado lento')), TIEMPO_MS); });
    try { return await Promise.race([pagina.pdf({ format: 'A4', preferCSSPageSize: true, printBackground: true }), tope]); }
    finally { clearTimeout(reloj); }
  } finally {
    await navegador.close();
  }
}
