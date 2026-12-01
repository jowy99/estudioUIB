// «Copiar pregunta lista» para claude.ai (fase 0 §9): Brot no llama a ninguna IA; prepara el texto
// con el contexto de lo que estudias para que lo pegues tú en claude.ai.
import type { Actividad, Bloque } from '../contenido/esquema.ts';
import { textoPlano } from '../contenido/util.ts';
import { enunciado } from './juego.ts';

const IDIOMA: Record<string, string> = { ca: 'en catalán', es: 'en castellano', en: 'en inglés' };

/** Duda sobre una pregunta de juego o examen, con la respuesta correcta y la que diste. */
export function preguntaActividad(a: Actividad, asignatura: string, apartado: string, idioma: string, tuRespuesta?: string): string {
  const correcta = a.tipo === 'test' ? a.correcta : a.tipo === 'vf' ? (a.verdadera ? 'Verdadero' : 'Falso') : '';
  return [
    `Estudio «${asignatura}» (Educación Primaria, UIB). Apartado: «${apartado}».`,
    `Pregunta: ${textoPlano(enunciado(a))}`,
    correcta && `Respuesta correcta: ${textoPlano(correcta)}`,
    tuRespuesta && `Yo respondí: ${textoPlano(tuRespuesta)}`,
    `Explícame por qué de forma sencilla, con un ejemplo de la vida diaria y sin salirte de lo que dicen mis apuntes. Los términos, ${IDIOMA[idioma] ?? 'en el idioma de los apuntes'}.`,
  ].filter(Boolean).join('\n');
}

/** Duda sobre un apartado de teoría: título y un extracto del texto, y espacio para escribir la duda. */
export function preguntaApartado(asignatura: string, apartado: string, bloques: Bloque[], idioma: string): string {
  const texto = bloques.flatMap(b => b.tipo === 'texto' || b.tipo === 'idea' ? [textoPlano(b.md)] : []).join(' ').slice(0, 1500);
  return [
    `Estudio «${asignatura}» (Educación Primaria, UIB). Apartado: «${apartado}».`,
    `Esto dicen mis apuntes:\n"""${texto}${texto.length >= 1500 ? '…' : ''}"""`,
    `Mi duda es: `,
    `Respóndeme de forma sencilla, con un ejemplo, sin salirte de mis apuntes. Los términos, ${IDIOMA[idioma] ?? 'en el idioma de los apuntes'}.`,
  ].join('\n\n');
}

/** Copia al portapapeles; devuelve false si el navegador no lo permite. */
export async function copiar(texto: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(texto); return true; } catch { return false; }
}
