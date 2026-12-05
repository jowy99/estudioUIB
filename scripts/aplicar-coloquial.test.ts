import { describe, expect, it } from 'vitest';
import { aplicar, reponerEnlaces, secciones } from './aplicar-coloquial.ts';

describe('secciones', () => {
  it('devuelve los párrafos filtrados y descarta lista, tabla y ---', () => {
    const md = `### 1.1. Título

Primer párrafo.

---

Segundo párrafo.

- ítem uno
- ítem dos

| a | b |
|---|---|
| 1 | 2 |

Tercer párrafo.

1. número uno
2. número dos

## Cierra la sección
`;
    const resultado = secciones(md);
    expect(resultado.size).toBe(1);
    const parrafos = resultado.get('t4-1-1');
    expect(parrafos).toEqual([
      'Primer párrafo.',
      'Segundo párrafo.',
      'Tercer párrafo.',
    ]);
  });
});

describe('aplicar', () => {
  it('rellena sencillo en orden cuando cuadra', () => {
    const md = `### 1.1. Título

Párrafo uno.

Párrafo dos.
`;

    type Ap = { id: string; bloques: { tipo: string; md: string; sencillo?: string }[] };
    type Paq = { temas: { id?: string; apartados: Ap[] }[] };

    const paquete: Paq = {
      temas: [
        {
          id: 't4',
          apartados: [
            {
              id: 't4-1-1',
              bloques: [
                { tipo: 'texto', md: 'md uno' },
                { tipo: 'texto', md: 'md dos' },
              ],
            },
          ],
        },
      ],
    };

    const resultado = aplicar(paquete, md, ['t4-1-1']);

    expect(resultado.aplicados).toEqual(['t4-1-1']);
    expect(resultado.errores).toEqual([]);

    const apartado = paquete.temas[0]!.apartados[0]!;
    const bloques = apartado.bloques;
    expect(bloques[0]!.sencillo).toBe('Párrafo uno.');
    expect(bloques[1]!.sencillo).toBe('Párrafo dos.');
  });

  it('devuelve NO CUADRA y no toca el apartado cuando no cuadra', () => {
    const md = `### 1.1. Título

Párrafo uno.

Párrafo dos.
`;

    type Ap = { id: string; bloques: { tipo: string; md: string; sencillo?: string }[] };
    type Paq = { temas: { id?: string; apartados: Ap[] }[] };

    const paquete: Paq = {
      temas: [
        {
          id: 't4',
          apartados: [
            {
              id: 't4-1-1',
              bloques: [
                { tipo: 'texto', md: 'md uno' },
                { tipo: 'texto', md: 'md dos' },
                { tipo: 'texto', md: 'md tres' },
              ],
            },
          ],
        },
      ],
    };

    const resultado = aplicar(paquete, md, ['t4-1-1']);

    expect(resultado.aplicados).toEqual([]);
    expect(resultado.errores).toEqual([
      'NO CUADRA t4-1-1: bloques 3, párrafos 2',
    ]);

    const apartado = paquete.temas[0]!.apartados[0]!;
    const bloques = apartado.bloques;
    expect(bloques[0]!.sencillo).toBeUndefined();
    expect(bloques[1]!.sencillo).toBeUndefined();
    expect(bloques[2]!.sencillo).toBeUndefined();
  });

  it('devuelve SIN SECCIÓN para un id sin sección', () => {
    const md = `### 1.1. Título

Párrafo uno.
`;

    type Ap = { id: string; bloques: { tipo: string; md: string; sencillo?: string }[] };
    type Paq = { temas: { id?: string; apartados: Ap[] }[] };

    const paquete: Paq = {
      temas: [
        {
          id: 't4',
          apartados: [
            {
              id: 't4-1-1',
              bloques: [
                { tipo: 'texto', md: 'md uno' },
              ],
            },
          ],
        },
      ],
    };

    const resultado = aplicar(paquete, md, ['t4-9-9']);

    expect(resultado.aplicados).toEqual([]);
    expect(resultado.errores).toEqual(['SIN SECCIÓN t4-9-9']);
  });
});

describe('bloques que no son texto y subapartados', () => {
  const md = [
    '## 5. Regne',
    '### 5.4. Espermatòfits',
    '',
    'Intro del apartado.',
    '',
    '#### 5.4.1. Gimnospermes',
    '',
    'Texto de gimnospermes.',
    '',
    '```text',
    'ARRELS',
    '',
    'FULLES',
    '```',
    '',
    '#### 5.4.2. Angiospermes',
    '',
    'Texto de angiospermes.',
    '',
    '**Idea central:** resumen que es otro tipo de bloque.',
  ].join('\n');

  it('descarta el código y «Idea central» y suma los subapartados al apartado padre', () => {
    const s = secciones(md);
    expect([...s.keys()]).toEqual(['t4-5-4']);
    expect(s.get('t4-5-4')).toEqual(['Intro del apartado.', '**5.4.1. Gimnospermes**', 'Texto de gimnospermes.', '**5.4.2. Angiospermes**', 'Texto de angiospermes.']);
  });
});

describe('tema sin subapartados', () => {
  it('un encabezado de tema sin apartados debajo es el apartado N-1 (t4-8-1)', () => {
    const md = ['## 7. Comparació', '### 7.1. Relacions', '', 'Texto 7.1.', '', '## 8. Precisió', '', 'Texto del 8.', ''].join('\n');
    const s = secciones(md);
    expect(s.get('t4-7-1')).toEqual(['Texto 7.1.']);
    expect(s.get('t4-8-1')).toEqual(['Texto del 8.']);
    expect(s.has('t4-7-1-1')).toBe(false);
  });
});

describe('enlaces del glosario', () => {
  it('repone en el coloquial la primera aparición literal de cada término enlazado en el técnico', () => {
    const tecnico = 'La **[[procariota|célula procariota]]** carece de [[nucleoide|nucleoide]].';
    const coloquial = 'Una célula procariota es simple. La célula procariota no tiene núcleo.';
    const r = reponerEnlaces(tecnico, coloquial);
    expect(r.texto).toBe('Una [[procariota|célula procariota]] es simple. La célula procariota no tiene núcleo.');
    expect(r.sinHallar).toEqual(['nucleoide']);
  });
});
