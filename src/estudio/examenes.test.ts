import { describe, expect, it } from 'vitest';
import { diasHasta, proximo, type FechaExamen } from './examenes.ts';

const hoy = new Date(2026, 10, 30, 18, 0);   // 30-11-2026 por la tarde
const e = (id: string, fecha: string): FechaExamen => ({ id, asignatura: 'ce1', titulo: 'Parcial', fecha });

describe('fechas de examen', () => {
  it('cuenta los días sin importar la hora', () => {
    expect(diasHasta('2026-11-30', hoy)).toBe(0);
    expect(diasHasta('2026-12-01', hoy)).toBe(1);
    expect(diasHasta('2027-01-12', hoy)).toBe(43);
    expect(diasHasta('2026-11-29', hoy)).toBe(-1);
  });
  it('el próximo es el más cercano que no ha pasado', () => {
    expect(proximo([e('a', '2027-01-20'), e('b', '2026-11-20'), e('c', '2027-01-12')], hoy)?.id).toBe('c');
    expect(proximo([e('b', '2026-11-20')], hoy)).toBeNull();
  });
});
