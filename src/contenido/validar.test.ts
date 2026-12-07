import { describe, it, expect } from 'vitest';
import { validarPaquete } from './validar.ts';

// ── Paquete válido mínimo para las pruebas ──────────────────────

// Devuelve `any` a propósito: las pruebas modifican el paquete para romperlo.
function base(): any {
  return {
    formato: 1,
    generado: { por: 'prueba', fecha: '2026-11-30', fuentes: [] },
    asignatura: {
      id: 'ce1',
      codigo: '22123',
      nombre: 'Ciències Experimentals I',
      nombreCorto: 'Ciències Exp. I',
      grado: 'GEIP',
      curso: 3,
      semestre: 1,
      creditos: 6,
      idioma: 'ca',
      color: { claro: '#0b7a75', oscuro: '#5cc4bd' },
      icono: 'ce',
    },
    temas: [
      {
        id: 't8',
        numero: 8,
        titulo: 'Els cinc regnes',
        subtemas: [
          {
            id: 't8-1',
            numero: '1',
            titulo: 'Moneres',
            apartados: [
              {
                id: 't8-1-3',
                numero: '1.3',
                titulo: 'Bacteris',
                bloques: [
                  { tipo: 'texto', md: 'La paret conté [[peptidoglica|peptidoglicà]].' },
                ],
              },
            ],
          },
        ],
      },
    ],
    conceptos: [
      {
        id: 'peptidoglica',
        termino: 'Peptidoglicà',
        definicion: 'Polímer de la paret.',
        apartado: 't8-1-3',
      },
    ],
    actividades: [
      {
        tipo: 'test',
        id: 'q1',
        apartado: 't8-1-3',
        conceptos: ['peptidoglica'],
        pregunta: 'Què conté la paret?',
        correcta: 'Peptidoglicà',
        distractores: ['Cel·lulosa', 'Quitina'],
        explicacion: 'Molts bacteris tenen peptidoglicà.',
      },
    ],
  };
}

describe('validarPaquete', () => {
  // 1. El paquete base es válido
  it('el paquete base es válido y sin errores', () => {
    const r = validarPaquete(base());
    expect(r.ok).toBe(true);
    if (!r.ok) throw new Error('debía ser válido');
    expect(r.avisos).toEqual([]);
  });

  // 2. Aplica valores por defecto
  it('aplica valores por defecto a la actividad', () => {
    const r = validarPaquete(base());
    if (!r.ok) throw new Error('debía ser válido');
    const act = r.paquete.actividades[0]!;
    expect(act.dificultad).toBe(2);
    expect(act.origen).toBe('original');
    expect(act.estado).toBe('aprobado');
  });

  // 3. Rechaza HTML en md
  it('rechaza HTML en el bloque de texto', () => {
    const paquete = base();
    const bloque = paquete.temas[0].subtemas[0].apartados[0].bloques[0] as { tipo: string; md: string };
    bloque.md = 'Hola <b>món</b>';
    const r = validarPaquete(paquete);
    if (r.ok) throw new Error('debía fallar');
    expect(r.errores.some(e => e.mensaje.includes('HTML'))).toBe(true);
  });

  // 4. Rechaza un id repetido
  it('rechaza una actividad con id repetido', () => {
    const paquete = base();
    paquete.actividades.push({
      tipo: 'test',
      id: 't8',
      apartado: 't8-1-3',
      conceptos: [],
      pregunta: 'Pregunta?',
      correcta: 'Respuesta',
      distractores: ['A', 'B'],
      explicacion: 'Explicación.',
    });
    const r = validarPaquete(paquete);
    if (r.ok) throw new Error('debía fallar');
    expect(r.errores.some(e => e.mensaje.includes('repetido'))).toBe(true);
  });

  // 5. Rechaza actividad que apunta a un apartado inexistente
  it('rechaza actividad con apartado inexistente', () => {
    const paquete = base();
    const actividad = paquete.actividades[0] as any;
    actividad.apartado = 'zzz';
    const r = validarPaquete(paquete);
    if (r.ok) throw new Error('debía fallar');
    expect(r.errores.some(e => e.mensaje.includes('zzz'))).toBe(true);
  });

  // 6. Rechaza un concepto inexistente en la actividad
  it('rechaza concepto inexistente referenciado por la actividad', () => {
    const paquete = base();
    const actividad = paquete.actividades[0] as any;
    actividad.conceptos = ['zzz'];
    const r = validarPaquete(paquete);
    if (r.ok) throw new Error('debía fallar');
    expect(r.errores.some(e => e.mensaje.includes('zzz'))).toBe(true);
  });

  // 7. Rechaza enlace de glosario roto
  it('rechaza enlace a concepto inexistente en el texto', () => {
    const paquete = base();
    const bloque = paquete.temas[0].subtemas[0].apartados[0].bloques[0] as { tipo: string; md: string };
    bloque.md = 'Mira [[zzz|això]].';
    const r = validarPaquete(paquete);
    if (r.ok) throw new Error('debía fallar');
    expect(r.errores.some(e => e.mensaje.includes('zzz'))).toBe(true);
  });

  // 8. Rechaza la correcta entre los distractores
  it('rechaza la respuesta correcta entre los distractores', () => {
    const paquete = base();
    const actividad = paquete.actividades[0] as any;
    actividad.distractores = ['Peptidoglicà', 'Quitina'];
    const r = validarPaquete(paquete);
    if (r.ok) throw new Error('debía fallar');
    expect(r.errores.length).toBeGreaterThan(0);
  });

  // 9. Rechaza tabla con filas de distinto número de celdas
  it('rechaza tabla con filas de distinto número de celdas', () => {
    const paquete = base();
    const apartado = paquete.temas[0].subtemas[0].apartados[0];
    apartado.bloques.push({
      tipo: 'tabla',
      titulo: 'T',
      columnas: ['A', 'B'],
      filas: [{ cabecera: 'x', celdas: ['1'] }],
    } as any);
    const r = validarPaquete(paquete);
    if (r.ok) throw new Error('debía fallar');
    expect(r.errores.length).toBeGreaterThan(0);
  });

  // 10. Rechaza código de asignatura sin 5 cifras
  it('rechaza código de asignatura que no tiene 5 cifras', () => {
    const paquete = base();
    paquete.asignatura.codigo = '2212';
    const r = validarPaquete(paquete);
    if (r.ok) throw new Error('debía fallar');
    expect(r.errores.length).toBeGreaterThan(0);
  });

  // 11. Aviso: tema extra sin subtemas
  it('avisa de tema sin contenido sin rechazar el paquete', () => {
    const paquete = base();
    paquete.temas.push({ id: 't1', numero: 1, titulo: 'Tema 1' });
    const r = validarPaquete(paquete);
    if (!r.ok) throw new Error('debía ser válido');
    expect(r.avisos.some(a => a.mensaje.includes('sin contenido'))).toBe(true);
  });

  // 12. Aviso: actividad en borrador
  it('avisa de actividad en borrador sin rechazar el paquete', () => {
    const paquete = base();
    const actividad = paquete.actividades[0] as any;
    actividad.estado = 'borrador';
    const r = validarPaquete(paquete);
    if (!r.ok) throw new Error('debía ser válido');
    expect(r.avisos.some(a => a.mensaje.includes('borrador'))).toBe(true);
  });

  // 13. Acepta pasaje que aparece en el apartado
  it('acepta pasaje válido que aparece en el apartado', () => {
    const paquete = base();
    const actividad = paquete.actividades[0] as any;
    actividad.pasaje = 'La paret conté peptidoglicà.';
    const r = validarPaquete(paquete);
    if (!r.ok) throw new Error('debía ser válido');
    expect(r.ok).toBe(true);
  });

  // 14. Rechaza pasaje inventado
  it('rechaza pasaje inventado que no aparece en el apartado', () => {
    const paquete = base();
    const actividad = paquete.actividades[0] as any;
    actividad.pasaje = 'El texto inventado que no existe en ningún lado.';
    const r = validarPaquete(paquete);
    if (r.ok) throw new Error('debía fallar');
    expect(r.errores.some(e => e.mensaje.includes('no aparece en el apartado'))).toBe(true);
  });

  // 15. Rechaza pasaje demasiado corto
  it('rechaza pasaje demasiado corto', () => {
    const paquete = base();
    const actividad = paquete.actividades[0] as any;
    actividad.pasaje = 'corto';
    const r = validarPaquete(paquete);
    if (r.ok) throw new Error('debía fallar');
    expect(r.errores.some(e => e.mensaje.includes('demasiado corto'))).toBe(true);
  });

  // 16. Acepta pasaje con [[id|texto]] → usa el texto del enlace
  it('acepta pasaje con enlace de glosario [[id|texto]]', () => {
    const paquete = base();
    const apartado = paquete.temas[0].subtemas[0].apartados[0];
    const bloque = apartado.bloques[0] as { tipo: string; md: string };
    bloque.md = 'El **metabolismo** es [[peptidoglica|el conjunto de reacciones]] del cuerpo.';
    const actividad = paquete.actividades[0] as any;
    actividad.pasaje = 'es el conjunto de reacciones del cuerpo';
    const r = validarPaquete(paquete);
    if (!r.ok) throw new Error('debía ser válido');
    expect(r.ok).toBe(true);
  });
});
