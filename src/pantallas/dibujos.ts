/** Dibujo de fondo de cada tarjeta de subtema (símbolos de Iconos.tsx). */
const EF: Record<string, string> = {
  'ef-t1-1': 'd-ef-formas', 'ef-t1-2': 'd-ef-equipo', 'ef-t1-3': 'd-ef-bombilla', 'ef-t1-4': 'd-ef-monte',
  'ef-t1-5': 'd-ef-mano', 'ef-t1-6': 'd-ef-diana', 'ef-t1-7': 'd-ef-capas',
  'ef-t6-1': 'd-ef-pulso', 'ef-t6-2': 'd-ef-pesa', 'ef-t6-3': 'd-ef-crono', 'ef-t6-4': 'd-ef-etapas',
};

export function dibujoDe(asignatura: string, subtema: string, indice: number): string | undefined {
  if (asignatura === 'ce1') return `d-${indice % 7}`;
  return asignatura === 'ef' ? EF[subtema] : undefined;
}
