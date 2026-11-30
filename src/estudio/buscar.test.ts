// Pruebas de la lógica del buscador.
import { describe, it, expect } from 'vitest';
import { normalizar, buscar, type Resultado } from './buscar.ts';
import type { Paquete } from '../contenido/esquema.ts';

// ── Ayuda para pruebas ────────────────────────────────────────────────

/** Crea un paquete mínimo válido para pruebas de búsqueda. */
function crearPaquete(): Paquete {
  return {
    formato: 1,
    generado: { por: 'test', fecha: '2026-01-01' },
    asignatura: {
      id: 'biologia',
      codigo: '20101',
      nombre: 'Biologia',
      nombreCorto: 'Biología',
      grado: 'Grau',
      curso: 1,
      semestre: 1,
      creditos: 6,
      idioma: 'ca' as const,
      color: { claro: '#ffffff', oscuro: '#000000' },
      icono: '🧬',
    },
    temas: [
      {
        id: 'tema1',
        numero: 1,
        titulo: 'Biomolècules',
        subtemas: [
          {
            id: 'sub1',
            numero: '1',
            titulo: 'Estructura cel·lular',
            apartados: [
              {
                id: 'ap1',
                numero: '1.1',
                titulo: 'La cèl·lula',
                bloques: [
                  { tipo: 'texto' as const, md: 'La cèl·lula és la unitat bàsica dels éssers vius i conté orgànuls.' },
                ],
              },
              {
                id: 'ap2',
                numero: '1.2',
                titulo: 'Paret cel·lular fúngica',
                bloques: [
                  { tipo: 'texto' as const, md: 'La paret cel·lular dels fongs conté quitina com a component principal.' },
                ],
              },
            ],
          },
        ],
      },
    ],
    conceptos: [],
    actividades: [],
  } as unknown as Paquete;
}

// ── normalizar ────────────────────────────────────────────────────────

describe('normalizar', () => {
  it('Cèl·lula **Quitina** [[a|Àtom]] → cellula quitina atom', () => {
    expect(normalizar('Cèl·lula **Quitina** [[a|Àtom]]')).toBe('cellula quitina atom');
  });
});

// ── buscar ────────────────────────────────────────────────────────────

describe('buscar', () => {
  it('consulta de 1 lletra retorna []', () => {
    const paquete = crearPaquete();
    expect(buscar([paquete], 'x')).toEqual([]);
  });

  it('quitina troba el terme, un apartat i una pregunta en ordre', () => {
    const paquete = crearPaquete();
    paquete.conceptos = [
      {
        id: 'quitina',
        termino: 'Quitina',
        definicion: 'Polisacàrid estructural que forma la paret cel·lular dels fongs.',
        ejemplos: [],
      },
    ] as unknown as Paquete['conceptos'];
    paquete.actividades = [
      {
        id: 'vf1',
        tipo: 'vf' as const,
        apartado: 'ap2',
        afirmacion: 'La quitina és un component de la paret cel·lular dels fongs.',
        verdadera: true,
        explicacion: 'Correcte, la quitina és el polímer estructural.',
      },
    ] as unknown as Paquete['actividades'];

    const resultats = buscar([paquete], 'quitina');

    expect(resultats.length).toBe(3);
    expect(resultats[0]!.tipo).toBe('termino');
    expect(resultats[0]!.id).toBe('quitina');
    expect(resultats[1]!.tipo).toBe('apartado');
    expect(resultats[1]!.id).toBe('ap2');
    expect(resultats[2]!.tipo).toBe('pregunta');
    expect(resultats[2]!.id).toBe('vf1');
  });

  it('el terme que comença per la consulta va abans', () => {
    const paquete = crearPaquete();
    paquete.conceptos = [
      {
        id: 'quitina',
        termino: 'Quitina',
        definicion: 'Polisacàrid estructural.',
        ejemplos: [],
      },
      {
        id: 'amortidor',
        termino: 'Amortidor de quitina',
        definicion: 'Estructura que absorbeix impactes.',
        ejemplos: [],
      },
    ] as unknown as Paquete['conceptos'];

    const resultats = buscar([paquete], 'quit');

    expect(resultats[0]!.id).toBe('quitina');
    expect(resultats[1]!.id).toBe('amortidor');
  });

  it('l\'extracte d\'apartat porta «…» i conté la paraula', () => {
    const paquete = crearPaquete();
    paquete.conceptos = [
      {
        id: 'quitina',
        termino: 'Quitina',
        definicion: 'Polisacàrid estructural.',
        ejemplos: [],
      },
    ] as unknown as Paquete['conceptos'];

    const resultats = buscar([paquete], 'quitina');

    const apartado = resultats.find(r => r.tipo === 'apartado');
    expect(apartado).toBeDefined();
    expect(apartado?.extracto).toContain('…');
    expect(apartado?.extracto.toLowerCase()).toContain('quitina');
  });

  it('no surten activitats en borrador', () => {
    const paquete = crearPaquete();
    paquete.conceptos = [
      {
        id: 'quitina',
        termino: 'Quitina',
        definicion: 'Polisacàrid estructural.',
        ejemplos: [],
      },
    ] as unknown as Paquete['conceptos'];
    paquete.actividades = [
      {
        id: 'vf-borrador',
        tipo: 'vf' as const,
        apartado: 'ap2',
        afirmacion: 'La quitina és un component de la paret cel·lular.',
        verdadera: true,
        explicacion: 'Explicació.',
        estado: 'borrador' as const,
      },
    ] as unknown as Paquete['actividades'];

    const resultats = buscar([paquete], 'quitina');

    const preguntas = resultats.filter(r => r.tipo === 'pregunta');
    expect(preguntas).toHaveLength(0);
  });
});
