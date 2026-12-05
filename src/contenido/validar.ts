// Validación completa de un paquete: forma (Zod) + coherencia entre piezas (identificadores y referencias).
import { Paquete } from './esquema.ts';

export interface Problema { ruta: string; mensaje: string }
export type Resultado = { ok: true; paquete: Paquete; avisos: Problema[] } | { ok: false; errores: Problema[]; avisos: Problema[] };

const ENLACE = /\[\[([a-z0-9-]+)(?:\|[^\]]*)?\]\]/g;

export function validarPaquete(datos: unknown): Resultado {
  const r = Paquete.safeParse(datos);
  if (!r.success) {
    return { ok: false, avisos: [], errores: r.error.issues.map(i => ({ ruta: i.path.join('.') || '(raíz)', mensaje: i.message })) };
  }
  const p = r.data;
  const errores: Problema[] = [];
  const avisos: Problema[] = [];

  // Identificadores únicos en todo el paquete
  const vistos = new Map<string, string>();
  const registrar = (id: string, ruta: string) => {
    const antes = vistos.get(id);
    if (antes) errores.push({ ruta, mensaje: `id «${id}» repetido (ya usado en ${antes})` });
    else vistos.set(id, ruta);
  };
  const apartados = new Set<string>();
  p.temas.forEach((t, ti) => {
    registrar(t.id, `temas.${ti}`);
    t.subtemas.forEach((s, si) => {
      registrar(s.id, `temas.${ti}.subtemas.${si}`);
      s.apartados.forEach((a, ai) => { registrar(a.id, `temas.${ti}.subtemas.${si}.apartados.${ai}`); apartados.add(a.id); });
    });
  });
  const conceptos = new Set<string>();
  p.conceptos.forEach((c, ci) => { registrar(c.id, `conceptos.${ci}`); conceptos.add(c.id); });
  p.actividades.forEach((a, ai) => registrar(a.id, `actividades.${ai}`));

  // Mapa apartado→texto normalizado para validación de pasaje
  const textoApartado = new Map<string, string>();
  p.temas.forEach(t => t.subtemas.forEach(s => s.apartados.forEach(a => {
    const textos = textoDe(a.bloques);
    if (textos.length) textoApartado.set(a.id, normalizar(textos.join(' ')));
  })));

  // Referencias
  p.conceptos.forEach((c, ci) => {
    if (c.apartado && !apartados.has(c.apartado)) errores.push({ ruta: `conceptos.${ci}.apartado`, mensaje: `apartado «${c.apartado}» inexistente` });
  });
  p.actividades.forEach((a, ai) => {
    if (!apartados.has(a.apartado)) errores.push({ ruta: `actividades.${ai}.apartado`, mensaje: `apartado «${a.apartado}» inexistente` });
    a.conceptos.forEach(c => { if (!conceptos.has(c)) errores.push({ ruta: `actividades.${ai}.conceptos`, mensaje: `concepto «${c}» inexistente` }); });
    if (a.conceptos.length === 0) avisos.push({ ruta: `actividades.${ai}`, mensaje: 'sin conceptos vinculados: no contará para el dominio' });
    if (a.pasaje !== undefined) {
      const trimmed = a.pasaje.trim();
      if (trimmed.length < 12) {
        errores.push({ ruta: `actividades.${ai}.pasaje`, mensaje: 'pasaje demasiado corto (mínimo 12 caracteres)' });
      } else {
        const apartadoTexto = textoApartado.get(a.apartado);
        if (apartadoTexto === undefined || !apartadoTexto.includes(normalizar(a.pasaje))) {
          const corto = trimmed.slice(0, 40);
          errores.push({ ruta: `actividades.${ai}.pasaje`, mensaje: `pasaje «${corto}${trimmed.length > 40 ? '…' : ''}» no aparece en el apartado «${a.apartado}»` });
        }
      }
    }
  });

  // Diagramas: ids únicos y bloques que apuntan a uno existente
  const diagramas = new Set<string>();
  p.diagramas.forEach((d, di) => { registrar(d.id, `diagramas.${di}`); diagramas.add(d.id); });
  p.temas.forEach((t, ti) => t.subtemas.forEach((s, si) => s.apartados.forEach((a, ai) => a.bloques.forEach((b, bi) => {
    if (b.tipo === 'diagrama' && !diagramas.has(b.diagrama)) errores.push({ ruta: `temas.${ti}.subtemas.${si}.apartados.${ai}.bloques.${bi}`, mensaje: `diagrama «${b.diagrama}» inexistente` });
  }))));

  // Enlaces de glosario dentro del texto: [[id-concepto|texto]]
  const revisarEnlaces = (texto: string, ruta: string) => {
    for (const m of texto.matchAll(ENLACE)) if (!conceptos.has(m[1]!)) errores.push({ ruta, mensaje: `enlace a concepto «${m[1]}» inexistente` });
  };
  recorrerTextos(p, (texto, ruta) => revisarEnlaces(texto, ruta));

  // Avisos de calidad
  p.temas.forEach((t, ti) => { if (t.subtemas.length === 0) avisos.push({ ruta: `temas.${ti}`, mensaje: `tema «${t.titulo}» sin contenido todavía` }); });
  const borradores = [...p.actividades, ...p.conceptos].filter(x => x.estado === 'borrador').length;
  if (borradores) avisos.push({ ruta: '(paquete)', mensaje: `${borradores} elementos en borrador: no se usarán hasta aprobarlos` });

  return errores.length ? { ok: false, errores, avisos } : { ok: true, paquete: p, avisos };
}

function recorrerTextos(valor: unknown, visitar: (texto: string, ruta: string) => void, ruta = ''): void {
  if (typeof valor === 'string') { if (valor.includes('[[')) visitar(valor, ruta); return; }
  if (Array.isArray(valor)) { valor.forEach((v, i) => recorrerTextos(v, visitar, ruta ? `${ruta}.${i}` : `${i}`)); return; }
  if (valor && typeof valor === 'object') for (const [k, v] of Object.entries(valor)) recorrerTextos(v, visitar, ruta ? `${ruta}.${k}` : k);
}

function textoDe(valor: unknown): string[] {
  if (typeof valor === 'string') return [valor];
  if (Array.isArray(valor)) return valor.flatMap(v => textoDe(v));
  if (valor && typeof valor === 'object') {
    const entradas = Object.entries(valor as Record<string, unknown>);
    return entradas.flatMap(([k, v]) => k !== 'sencillo' ? textoDe(v) : []);
  }
  return [];
}

function normalizar(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\*\*/g, '')
    .replace(/\[\[[^\]|]+\|([^\]]+)\]\]/g, '$1')
    .replace(/\[\[([a-z0-9-]+)\]\]/gi, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}
