// ── Tipos ──────────────────────────────────────────────────────────

export type TipoEvento =
  | 'apartado-leido'
  | 'respuesta'
  | 'subrayado'
  | 'nota'
  | 'marca'
  | 'sesion';

export interface Evento {
  id: string;
  tipo: TipoEvento;
  fecha: string;
  dispositivo: string;
  datos: Record<string, unknown>;
}

export interface DatosRespuesta {
  actividad: string;
  conceptos: string[];
  acierto: boolean;
}

export interface Marcador {
  aciertos: number;
  fallos: number;
  ultima: string;
}

// ── Helpers internos ───────────────────────────────────────────────

function ordenar(eventos: Evento[]): Evento[] {
  return [...eventos].sort((a, b) => {
    if (a.fecha < b.fecha) return -1;
    if (a.fecha > b.fecha) return 1;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
}

// ── Funciones exportadas ───────────────────────────────────────────

export function crearEvento(
  tipo: TipoEvento,
  datos: Record<string, unknown>,
  dispositivo: string,
  ahora: Date = new Date(),
  id: string = crypto.randomUUID(),
): Evento {
  return { id, tipo, fecha: ahora.toISOString(), dispositivo, datos };
}

export function apartadosLeidos(eventos: Evento[]): Set<string> {
  const resultados = new Set<string>();
  for (const evento of eventos) {
    if (evento.tipo === 'apartado-leido') {
      const apartado = evento.datos.apartado;
      if (typeof apartado === 'string') {
        resultados.add(apartado);
      }
    }
  }
  return resultados;
}

export function marcadorPorConcepto(
  eventos: Evento[],
): Map<string, Marcador> {
  const marcadores = new Map<string, Marcador>();

  for (const evento of ordenar(eventos)) {
    if (evento.tipo !== 'respuesta') continue;

    const datos = evento.datos as Record<string, unknown>;
    const conceptos = datos.conceptos;
    const acierto = datos.acierto;
    const fecha = evento.fecha;

    if (!Array.isArray(conceptos)) continue;

    for (const concepto of conceptos) {
      const existente = marcadores.get(concepto);
      if (existente) {
        existente.aciertos += acierto ? 1 : 0;
        existente.fallos += acierto ? 0 : 1;
        existente.ultima = fecha;
      } else {
        marcadores.set(concepto, {
          aciertos: acierto ? 1 : 0,
          fallos: acierto ? 0 : 1,
          ultima: fecha,
        });
      }
    }
  }

  return marcadores;
}

export function dominioConcepto(
  eventos: Evento[],
  concepto: string,
): number {
  const respuestas = ordenar(eventos).filter(
    (e) =>
      e.tipo === 'respuesta' &&
      Array.isArray(e.datos.conceptos) &&
      (e.datos.conceptos as string[]).includes(concepto),
  );

  if (respuestas.length === 0) return 0;

  const ultimas5 = respuestas.slice(-5);
  const aciertos = ultimas5.filter(
    (r) => (r.datos.acierto as boolean) === true,
  ).length;

  return Math.round((aciertos / ultimas5.length) * 100);
}

export function dominio(
  eventos: Evento[],
  conceptos: string[],
): number {
  if (conceptos.length === 0) return 0;

  const total = conceptos.reduce(
    (suma, c) => suma + dominioConcepto(eventos, c),
    0,
  );

  return Math.round(total / conceptos.length);
}

export function fusionar(a: Evento[], b: Evento[]): Evento[] {
  const mapa = new Map<string, Evento>();

  for (const evento of a) {
    mapa.set(evento.id, evento);
  }
  for (const evento of b) {
    mapa.set(evento.id, evento);
  }

  return ordenar([...mapa.values()]);
}
