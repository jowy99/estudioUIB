import { describe, it, expect } from 'vitest';
import { trocear, partirTabla } from './markdown.ts';

describe('trocear', () => {
  it('texto plano', () => {
    expect(trocear('hola')).toEqual([{ texto: 'hola' }]);
  });

  it('negrita simple', () => {
    expect(trocear('a **b** c')).toEqual([
      { texto: 'a ' },
      { texto: 'b', negrita: true },
      { texto: ' c' },
    ]);
  });

  it('cursiva múltiple', () => {
    expect(trocear('*Bacillus* i *Clostridium*')).toEqual([
      { texto: 'Bacillus', cursiva: true },
      { texto: ' i ' },
      { texto: 'Clostridium', cursiva: true },
    ]);
  });

  it('cursiva dentro de negrita', () => {
    expect(trocear('**a *b* c**')).toEqual([
      { texto: 'a ', negrita: true },
      { texto: 'b', negrita: true, cursiva: true },
      { texto: ' c', negrita: true },
    ]);
  });

  it('enlace con barra', () => {
    expect(trocear('La [[peptidoglica|paret]] és')).toEqual([
      { texto: 'La ' },
      { texto: 'paret', concepto: 'peptidoglica' },
      { texto: ' és' },
    ]);
  });

  it('enlace dentro de negrita', () => {
    expect(trocear('**[[adn]]**')).toEqual([
      { texto: 'adn', negrita: true, concepto: 'adn' },
    ]);
  });

  it('asterisco suelto', () => {
    expect(trocear('2 * 3 = 6')).toEqual([{ texto: '2 * 3 = 6' }]);
  });

  it('negrita sin cerrar', () => {
    expect(trocear('**sin cerrar')).toEqual([{ texto: '**sin cerrar' }]);
  });

  it('cadena vacía', () => {
    expect(trocear('')).toEqual([]);
  });

  it('etiquetas HTML literales', () => {
    expect(trocear('<b>x</b>')).toEqual([{ texto: '<b>x</b>' }]);
  });
});

describe('partirTabla', () => {
  it('sin tabla → null', () => {
    expect(partirTabla('hola | mundo')).toBeNull();
  });

  it('tabla aplastada en una línea', () => {
    expect(partirTabla('Intro. | Regne | Cèl·lules | |---|---| | Moneres | Procariotes | | Fongs | Eucariotes |')).toEqual({
      antes: 'Intro.',
      cabecera: ['Regne', 'Cèl·lules'],
      filas: [['Moneres', 'Procariotes'], ['Fongs', 'Eucariotes']],
      despues: '',
    });
  });

  it('tabla en líneas y texto posterior', () => {
    expect(partirTabla('| A | B |\n|---|---|\n| 1 | 2 |\n| 3 | 4 |\nFin')).toEqual({
      antes: '',
      cabecera: ['A', 'B'],
      filas: [['1', '2'], ['3', '4']],
      despues: 'Fin',
    });
  });
});

describe('trocear: URLs', () => {
  it('convierte una URL en un trozo con el dominio como texto, sin la puntuación final', () => {
    expect(trocear('Mira https://www.youtube.com/watch?v=1YXv&feature=emb_logo.')).toEqual([
      { texto: 'Mira ' }, { texto: 'youtube.com', url: 'https://www.youtube.com/watch?v=1YXv&feature=emb_logo' }, { texto: '.' },
    ]);
  });
  it('conserva el formato de la negrita que la envuelve', () => {
    expect(trocear('**http://www.caib.es/sites/educasalut/ca/**')).toEqual([{ texto: 'caib.es', url: 'http://www.caib.es/sites/educasalut/ca/', negrita: true }]);
  });
});
