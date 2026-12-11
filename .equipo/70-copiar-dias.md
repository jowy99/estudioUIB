# 70-copiar-dias · función pura `copiarADias` (#70)

Toca SOLO: `src/estudio/avisos.ts`, `src/estudio/avisos.test.ts`
Español de España en comentarios. TypeScript estricto (el proyecto usa `noUncheckedIndexedAccess`: `h[i]` puede ser undefined).

## Qué
Añade a `src/estudio/avisos.ts`, justo después de `sinHora` (antes de `totalSemanal`), exactamente:

```ts
/** Devuelve una copia de `h` con las horas del día `dia` repetidas en los 7 días. Si `dia` no es 0-6, devuelve `h` sin cambios. */
export function copiarADias(h: Horario, dia: number): Horario {
  if (!Number.isInteger(dia) || dia < 0 || dia > 6) return h;
  const horas = h[dia] ?? [];
  return h.map(() => [...horas]);
}
```

En `src/estudio/avisos.test.ts` añade, después del `describe('sinHora', …)` y antes del `describe('leerHorario', …)`, y añade `copiarADias` al `import` de `./avisos.ts` que ya existe arriba:

```ts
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
```

## Se comprobará
`pnpm vitest run src/estudio/avisos.test.ts` en verde (los 4 tests nuevos fallan sin la función) y `pnpm typecheck` con 0 errores.

## Si algo no encaja
Para y escribe qué has encontrado (archivo y línea). No improvises.
