// Formato de los paquetes de contenido (uno por asignatura).
// Es el contrato entre el flujo de generación con Claude y la web: los datos se validan aquí antes de entrar.
// Texto enriquecido: subconjunto de Markdown (**negrita**, *cursiva*, [[id-concepto|texto]]). Nunca HTML.
import { z } from 'zod';

export const VERSION_FORMATO = 1;

const id = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'id en minúsculas, números y guiones');
const sinHtml = (s: string) => !/<\/?[a-z][\s\S]*?>/i.test(s);
/** Texto con el Markdown permitido; se rechaza cualquier etiqueta HTML. */
export const md = z.string().min(1).refine(sinHtml, 'no se admite HTML: usa el Markdown permitido');
const color = z.string().regex(/^#[0-9a-f]{6}$/i, 'color en hexadecimal #rrggbb');

/** De dónde sale el contenido: de los apuntes originales, una ampliación propuesta o una edición propia. */
export const Origen = z.enum(['original', 'ampliacion', 'editado']);
/** Estado de revisión: solo lo aprobado se usa para estudiar. */
export const Estado = z.enum(['borrador', 'aprobado']);
const meta = { origen: Origen.default('original'), estado: Estado.default('aprobado') };

// ── Bloques de teoría ────────────────────────────────────
const Texto = z.object({ tipo: z.literal('texto'), md, sencillo: md.optional() });
const Idea = z.object({ tipo: z.literal('idea'), md });
const ErrorFrecuente = z.object({ tipo: z.literal('error'), md });
const Aula = z.object({ tipo: z.literal('aula'), md, alternativas: z.array(md).default([]), origen: Origen.default('ampliacion') });
const Tabla = z.object({
  tipo: z.literal('tabla'),
  titulo: z.string().min(1),
  plano: z.boolean().optional(), // sin cabecera con título ni botón «Ocultar respuestas»
  esquina: z.string().optional(), // encabezado de la columna de las filas
  columnas: z.array(z.string()).min(1),
  filas: z.array(z.object({ cabecera: z.string().min(1), celdas: z.array(md) })).min(1),
}).refine(t => t.filas.every(f => f.celdas.length === t.columnas.length), 'cada fila necesita una celda por columna');
const Desplegable = z.object({ tipo: z.literal('desplegable'), titulo: z.string().min(1), md });
const Contraste = z.object({
  tipo: z.literal('contraste'),
  titulo: z.string().min(1),
  a: z.object({ titulo: z.string().min(1), md }),
  b: z.object({ titulo: z.string().min(1), md }),
});
const Lista = z.object({ tipo: z.literal('lista'), ordenada: z.boolean().default(false), items: z.array(md).min(1) });
const Imagen = z.object({ tipo: z.literal('imagen'), src: z.string().min(1), alt: z.string().min(1), pie: md.optional() });

// Esquema de texto con forma (flechas, líneas): se muestra tal cual, en monoespaciada
const Esquema = z.object({ tipo: z.literal('esquema'), texto: z.string().min(1) });
// Dibujo interactivo: referencia a un diagrama del paquete
const BloqueDiagrama = z.object({ tipo: z.literal('diagrama'), diagrama: id });
export const Bloque = z.discriminatedUnion('tipo', [Texto, Idea, ErrorFrecuente, Aula, Tabla, Desplegable, Contraste, Lista, Imagen, Esquema, BloqueDiagrama]);

// ── Estructura académica ─────────────────────────────────
/** `esencial`: frases clave del apartado (formato «Lo esencial» y repaso rápido antes del examen). */
export const Apartado = z.object({ id, numero: z.string().min(1), titulo: z.string().min(1), bloques: z.array(Bloque).min(1), esencial: z.array(md).default([]), ...meta });
/** `ideas`: ideas clave del subtema entero (resumen). */
export const Subtema = z.object({ id, numero: z.string().min(1), titulo: z.string().min(1), ideas: z.array(md).default([]), apartados: z.array(Apartado).min(1) });
export const Tema = z.object({ id, numero: z.number().int().positive(), titulo: z.string().min(1), subtemas: z.array(Subtema).default([]) });

export const Concepto = z.object({
  id,
  termino: z.string().min(1),
  definicion: md,
  sencilla: md.optional(),
  ejemplos: z.array(md).default([]),
  apartado: id.optional(),
  ...meta,
});

// ── Actividades (las consumen los minijuegos y los exámenes) ──
const comun = {
  id,
  apartado: id,
  conceptos: z.array(id).default([]),
  pasaje: z.string().optional(),
  dificultad: z.union([z.literal(1), z.literal(2), z.literal(3)]).default(2),
  ...meta,
};
const Test = z.object({ tipo: z.literal('test'), ...comun, pregunta: md, correcta: md, distractores: z.array(md).min(2).max(5), explicacion: md, pista: md.optional() })
  .refine(a => !a.distractores.includes(a.correcta), 'la respuesta correcta no puede repetirse entre los distractores')
  .refine(a => new Set(a.distractores).size === a.distractores.length, 'distractores repetidos');
const VerdaderoFalso = z.object({ tipo: z.literal('vf'), ...comun, afirmacion: md, verdadera: z.boolean(), explicacion: md, rebuscada: z.boolean().optional() });
const Clasificar = z.object({
  tipo: z.literal('clasificar'), ...comun, enunciado: md,
  categorias: z.array(z.object({ id, nombre: z.string().min(1) })).min(2),
  elementos: z.array(z.object({ texto: md, categoria: id, explicacion: md.optional() })).min(2),
}).refine(a => a.elementos.every(e => a.categorias.some(c => c.id === e.categoria)), 'un elemento apunta a una categoría que no existe');
const Ordenar = z.object({ tipo: z.literal('ordenar'), ...comun, enunciado: md, pasos: z.array(md).min(3), explicacion: md });
const Abierta = z.object({
  tipo: z.literal('abierta'), ...comun, pregunta: md, respuestaModelo: md,
  rubrica: z.array(z.string().min(1)).min(1), palabrasClave: z.array(z.string().min(1)).default([]),
});
const Caso = z.object({
  tipo: z.literal('caso'), ...comun, situacion: md, pregunta: md, respuestaModelo: md, rubrica: z.array(z.string().min(1)).min(1),
});

export const Actividad = z.discriminatedUnion('tipo', [Test, VerdaderoFalso, Clasificar, Ordenar, Abierta, Caso]);

// ── Paquete ──────────────────────────────────────────────
export const Asignatura = z.object({
  id,
  codigo: z.string().regex(/^\d{5}$/, 'código UIB de 5 cifras'),
  nombre: z.string().min(1),
  nombreCorto: z.string().min(1).max(32),
  grado: z.string().min(1),
  curso: z.number().int().min(1).max(6),
  semestre: z.union([z.literal(1), z.literal(2)]),
  creditos: z.number().positive(),
  idioma: z.enum(['ca', 'es', 'en']),
  color: z.object({ claro: color, oscuro: color }),
  icono: z.string().min(1),
  /** Reglas de los exámenes de práctica (fase 0 §9): aprobado con 5 y penalización 1/(opciones-1) si no se indica otra cosa. */
  examen: z.object({ aprobado: z.number().min(0).max(10).default(5), penaliza: z.boolean().default(true) }).optional(),
});

// Diagrama interactivo: un SVG propio (contenido/<asignatura>/diagramas/<archivo>) cuyas partes son
// grupos <g data-parte="id">. x, y: dónde va la etiqueta, en unidades del viewBox.
// chapa (opcional): dónde prefieres la chapa del Mudo, en unidades del viewBox.
export const Diagrama = z.object({
  id, titulo: z.string().min(1), archivo: z.string().regex(/^[a-z0-9-]+\.svg$/),
  partes: z.array(z.object({ id, nombre: z.string().min(1), info: md, x: z.number(), y: z.number(), chapa: z.object({ x: z.number(), y: z.number() }).optional() })).min(2),
});

export const Paquete = z.object({
  formato: z.literal(VERSION_FORMATO),
  generado: z.object({ por: z.string().min(1), fecha: z.iso.date(), fuentes: z.array(z.string()).default([]) }),
  asignatura: Asignatura,
  temas: z.array(Tema),
  conceptos: z.array(Concepto).default([]),
  actividades: z.array(Actividad).default([]),
  diagramas: z.array(Diagrama).default([]),
});

export type Paquete = z.infer<typeof Paquete>;
export type Bloque = z.infer<typeof Bloque>;
export type Actividad = z.infer<typeof Actividad>;
export type Concepto = z.infer<typeof Concepto>;
export type Tema = z.infer<typeof Tema>;
export type Apartado = z.infer<typeof Apartado>;
export type Diagrama = z.infer<typeof Diagrama>;
export type Subtema = z.infer<typeof Subtema>;
