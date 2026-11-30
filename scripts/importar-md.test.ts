import { describe, expect, it } from 'vitest';
import { importarMarkdown, slug } from './importar-md.ts';

const MD = `# T-4. Prova

Texto de cabecera que se ignora.

## Índex

1. [Intro](#1-intro)

## 1. Intro

Párrafo previo.

### 1.1. Primero

| **Grup** | Nutrició |
|---|---|
| **Bacteris** | Diversa |

**Idea central:** x

### 1.2. Segundo

#### 1.2.1. Detalle

- uno
- dos

\`\`\`text
A
  ▼
B
\`\`\`

## 8. Precisió

Solo un párrafo.

---

## 9. Vocabulari essencial

**Cèl·lula:** unitat bàsica.

**Àtom:** partícula.

## 10. Fonts de contrast

1. **Font A:** llibre. <https://a.example>
2. Font B
`;

describe('importarMarkdown', () => {
  const r = importarMarkdown(MD, 't4');
  const [s1, s8] = r.tema.subtemas;

  it('tema y subtemas, sin el índice', () => {
    expect(r.tema).toMatchObject({ id: 't4', numero: 4, titulo: 'Prova' });
    expect(r.tema.subtemas.map(s => s.id)).toEqual(['t4-1', 't4-8']);
  });

  it('ideas previas y apartados', () => {
    expect(s1!.ideas).toEqual(['Párrafo previo.']);
    expect(s1!.apartados.map(a => a.id)).toEqual(['t4-1-1', 't4-1-2']);
  });

  it('tabla con esquina e idea central', () => {
    expect(s1!.apartados[0]!.bloques).toEqual([
      { tipo: 'tabla', titulo: 'Primero', esquina: 'Grup', columnas: ['Nutrició'], filas: [{ cabecera: 'Bacteris', celdas: ['Diversa'] }] },
      { tipo: 'idea', md: 'x' },
    ]);
  });

  it('#### en negrita y lista sin ordenar', () => {
    expect(s1!.apartados[1]!.bloques).toEqual([
      { tipo: 'texto', md: '**1.2.1. Detalle**' },
      { tipo: 'lista', ordenada: false, items: ['uno', 'dos'] },
      { tipo: 'esquema', texto: 'A\n  ▼\nB' },
    ]);
  });

  it('subtema sin ### = un solo apartado', () => {
    expect(s8!.ideas).toEqual([]);
    expect(s8!.apartados).toEqual([{ id: 't4-8-1', numero: '8', titulo: 'Precisió', bloques: [{ tipo: 'texto', md: 'Solo un párrafo.' }], esencial: [] }]);
  });

  it('vocabulario y fuentes', () => {
    expect(r.conceptos).toEqual([
      { id: 'cellula', termino: 'Cèl·lula', definicion: 'unitat bàsica.' },
      { id: 'atom', termino: 'Àtom', definicion: 'partícula.' },
    ]);
    expect(r.fuentes).toEqual(['Font A: llibre. https://a.example', 'Font B']);
  });

  it('slug', () => { expect(slug('Paret cel·lular (fongs)')).toBe('paret-cellular-fongs'); });
});
