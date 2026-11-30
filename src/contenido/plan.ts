// Plan de estudios mostrado en Inicio mientras no haya gestión académica desde la web.
// Fuente: estudis.uib.cat, GEIP-P (Palma), 3.º curso, 2026-27 (comprobado el 30-11-2026).
// Las asignaturas sin paquete de contenido aparecen como «Sin apuntes todavía».

export interface AsignaturaPlan {
  id: string;
  codigo: string;
  nombre: string;
  nombreCorto: string;
  semestre: 1 | 2;
  color: { claro: string; oscuro: string };
  icono: string;
}

export const PLAN_3: AsignaturaPlan[] = [
  { id: 'ce1', codigo: '22123', nombre: 'Ciències Experimentals i la seva Didàctica I (Biologia-Química)', nombreCorto: 'Ciències Exp. I', semestre: 1, color: { claro: '#0b7a75', oscuro: '#5cc4bd' }, icono: 's-ce' },
  { id: 'ef', codigo: '22121', nombre: 'Educació Física i Hàbits Saludables', nombreCorto: 'Educació Física', semestre: 1, color: { claro: '#2f7a3a', oscuro: '#7cc487' }, icono: 's-ef' },
  { id: 'od', codigo: '22012', nombre: 'Observació i Documentació', nombreCorto: 'Observació', semestre: 1, color: { claro: '#9a5b00', oscuro: '#e0a14a' }, icono: 's-od' },
  { id: 'ap', codigo: '22013', nombre: "Educació Artística i Estètica. Fonaments de l'Art Plàstic i Visual", nombreCorto: "Art Plàstic", semestre: 1, color: { claro: '#a3367a', oscuro: '#e58cc0' }, icono: 's-ap' },
  { id: 'mu', codigo: '22120', nombre: "Educació Artística: Música. Didàctica a l'Escola Primària", nombreCorto: 'Música', semestre: 1, color: { claro: '#6a4fc2', oscuro: '#ab9bf0' }, icono: 's-mu' },
  { id: 'ti', codigo: '22122', nombre: "Mitjans i Recursos Tecnològics en el Procés d'Ensenyament-Aprenentatge en l'Educació Primària", nombreCorto: 'Recursos Tech.', semestre: 1, color: { claro: '#1f6aa5', oscuro: '#79b3e6' }, icono: 's-ti' },
];
