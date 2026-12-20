/** Dibujo de fondo de cada tarjeta de subtema (símbolos de Iconos.tsx). */
const EF: Record<string, string> = {
  'ef-t1-1': 'd-ef-formas', 'ef-t1-2': 'd-ef-equipo', 'ef-t1-3': 'd-ef-bombilla', 'ef-t1-4': 'd-ef-monte',
  'ef-t1-5': 'd-ef-mano', 'ef-t1-6': 'd-ef-aros', 'ef-t1-7': 'd-ef-capas',
  'ef-t2-1': 'd-ef-libro', 'ef-t2-2': 'd-ef-escuela', 'ef-t2-3': 'd-ef-programa', 'ef-t2-4': 'd-ef-subida',
  'ef-t3-1': 'd-ef-manzana', 'ef-t3-2': 'd-ef-medidor', 'ef-t3-3': 'd-ef-balanza', 'ef-t3-4': 'd-ef-huellas', 'ef-t3-5': 'd-ef-documento',
  'ef-t4-1': 'd-ef-red', 'ef-t4-2': 'd-ef-balon', 'ef-t4-3': 'd-ef-bici', 'ef-t4-4': 'd-ef-tienda', 'ef-t4-5': 'd-ef-medalla',
  'ef-t5-1': 'd-ef-brujula', 'ef-t5-2': 'd-ef-lupa', 'ef-t5-3': 'd-ef-megafono', 'ef-t5-4': 'd-ef-rubrica', 'ef-t5-5': 'd-ef-revision',
  'ef-t6-1': 'd-ef-pulso', 'ef-t6-2': 'd-ef-pesa', 'ef-t6-3': 'd-ef-crono', 'ef-t6-4': 'd-ef-etapas',
};

const BIO: Record<string, string> = { 't1-1': 'd-bio-tierra', 't1-2': 'd-bio-ammonites', 't1-3': 'd-bio-reloj' };

export function dibujoDe(asignatura: string, subtema: string, indice: number): string | undefined {
  if (asignatura === 'ce1') return BIO[subtema] ?? `d-${indice % 7}`;
  return asignatura === 'ef' ? EF[subtema] : undefined;
}
