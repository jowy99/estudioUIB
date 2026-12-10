import { describe, expect, it } from 'vitest';

import {
  conHora,
  copiarADias,
  horaValida,
  horarioValido,
  HORARIO_DEFECTO,
  leerHorario,
  MAX_HORAS,
  sinHora,
  totalSemanal,
} from './avisos.ts';

describe('avisos', () => {
  describe('HORARIO_DEFECTO', () => {
    it('es horarioValido', () => {
      expect(horarioValido(HORARIO_DEFECTO)).toBe(true);
    });

    it('totalSemanal = 15 (1+2+3+3+2+2+2)', () => {
      expect(totalSemanal(HORARIO_DEFECTO)).toBe(15);
    });
  });

  describe('horaValida', () => {
    it('acepta "19:15"', () => {
      expect(horaValida('19:15')).toBe(true);
    });

    it('rechaza "24:00"', () => {
      expect(horaValida('24:00')).toBe(false);
    });

    it('rechaza "9:00"', () => {
      expect(horaValida('9:00')).toBe(false);
    });

    it('rechaza "19:60"', () => {
      expect(horaValida('19:60')).toBe(false);
    });
  });

  describe('horarioValido', () => {
    it('rechaza 6 días', () => {
      expect(horarioValido([[], [], [], [], [], []])).toBe(false);
    });

    it('rechaza 8 días', () => {
      expect(horarioValido([[], [], [], [], [], [], [], []])).toBe(false);
    });

    it('rechaza horas repetidas en un día', () => {
      const h: string[][] = [[], [], [], [], [], [], ['10:00', '10:00']];
      expect(horarioValido(h)).toBe(false);
    });

    it('rechaza 7 horas en un día', () => {
      const h: string[][] = [
        [], [], [], [], [], [],
        ['00:00', '01:00', '02:00', '03:00', '04:00', '05:00', '06:00'],
      ];
      expect(horarioValido(h)).toBe(false);
    });

    it('rechaza una hora mal escrita', () => {
      const h: string[][] = [[], [], [], [], [], [], ['abc']];
      expect(horarioValido(h)).toBe(false);
    });

    it('rechaza null', () => {
      expect(horarioValido(null)).toBe(false);
    });

    it('rechaza un string', () => {
      expect(horarioValido('hola')).toBe(false);
    });
  });

  describe('conHora', () => {
    it('añade hora ordenada', () => {
      const resultado = conHora(HORARIO_DEFECTO, 0, '08:00');
      expect(resultado[0]).toEqual(['08:00', '19:15']);
    });

    it('no muta el original', () => {
      conHora(HORARIO_DEFECTO, 0, '08:00');
      expect(HORARIO_DEFECTO[0]).toEqual(['19:15']);
    });

    it('devuelve la misma referencia si la hora ya existe', () => {
      const resultado = conHora(HORARIO_DEFECTO, 0, '19:15');
      expect(resultado).toBe(HORARIO_DEFECTO);
    });

    it('devuelve la misma referencia si se añade tras llegar a MAX_HORAS', () => {
      const lleno: string[][] = Array.from({ length: 7 }, () => []);
      let h = lleno;
      for (let i = 0; i < MAX_HORAS; i++) {
        h = conHora(h, 0, `${String(i).padStart(2, '0')}:00`);
      }
      expect(h[0]!.length).toBe(MAX_HORAS);
      const resultado = conHora(h, 0, '06:00');
      expect(resultado).toBe(h);
    });

    it('devuelve la misma referencia si el día no existe (7)', () => {
      const resultado = conHora(HORARIO_DEFECTO, 7, '10:00');
      expect(resultado).toBe(HORARIO_DEFECTO);
    });

    it('devuelve la misma referencia si la hora es inválida', () => {
      const resultado = conHora(HORARIO_DEFECTO, 0, '25:00');
      expect(resultado).toBe(HORARIO_DEFECTO);
    });
  });

  describe('sinHora', () => {
    it('quita la hora', () => {
      const resultado = sinHora(HORARIO_DEFECTO, 2, '14:00');
      expect(resultado[2]).toEqual(['10:00', '19:15']);
    });

    it('no muta el original', () => {
      sinHora(HORARIO_DEFECTO, 2, '14:00');
      expect(HORARIO_DEFECTO[2]).toEqual(['10:00', '14:00', '19:15']);
    });

    it('devuelve la misma referencia si la hora no estaba', () => {
      const resultado = sinHora(HORARIO_DEFECTO, 0, '08:00');
      expect(resultado).toBe(HORARIO_DEFECTO);
    });
  });

  describe('copiarADias', () => {
    it('repite las horas del día elegido en los 7 días', () => {
      const h = copiarADias(HORARIO_DEFECTO, 2);
      expect(h).toHaveLength(7);
      for (const d of h) expect(d).toEqual(['10:00', '14:00', '19:15']);
    });

    it('devuelve copias independientes y no modifica el original', () => {
      const h = copiarADias(HORARIO_DEFECTO, 1);
      expect(h[0]).not.toBe(h[1]);
      expect(HORARIO_DEFECTO[0]).toEqual(['19:15']);
    });

    it('un día sin horas vacía todos los días', () => {
      const vacio: string[][] = [[], [], [], [], [], [], []];
      expect(copiarADias(vacio, 0)).toEqual(vacio);
    });

    it('día fuera de rango: devuelve el mismo horario', () => {
      expect(copiarADias(HORARIO_DEFECTO, 7)).toBe(HORARIO_DEFECTO);
      expect(copiarADias(HORARIO_DEFECTO, -1)).toBe(HORARIO_DEFECTO);
    });
  });

  describe('leerHorario', () => {
    it('null → copia de HORARIO_DEFECTO', () => {
      const h = leerHorario(null);
      expect(h).not.toBe(HORARIO_DEFECTO);
      expect(h[0]).not.toBe(HORARIO_DEFECTO[0]);
      expect(h).toEqual(HORARIO_DEFECTO);
    });

    it('basura → copia de HORARIO_DEFECTO', () => {
      const h = leerHorario('basura');
      expect(h).not.toBe(HORARIO_DEFECTO);
      expect(h[0]).not.toBe(HORARIO_DEFECTO[0]);
      expect(h).toEqual(HORARIO_DEFECTO);
    });

    it('[[]] → copia de HORARIO_DEFECTO', () => {
      const h = leerHorario('[[]]');
      expect(h).not.toBe(HORARIO_DEFECTO);
      expect(h[0]).not.toBe(HORARIO_DEFECTO[0]);
      expect(h).toEqual(HORARIO_DEFECTO);
    });

    it('JSON.stringify(HORARIO_DEFECTO) → horario igual', () => {
      const h = leerHorario(JSON.stringify(HORARIO_DEFECTO));
      expect(h).toEqual(HORARIO_DEFECTO);
    });
  });
});
