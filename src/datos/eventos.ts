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

/** Por concepto, los aciertos de sus últimas 5 respuestas (de la más antigua a la más reciente).
 *  Se calcula una vez por lista de eventos: la lista cambia de identidad al registrar algo nuevo. */
const indiceDominio = new WeakMap<Evento[], Map<string, boolean[]>>();
function ultimasRespuestas(eventos: Evento[]): Map<string, boolean[]> {
  let m = indiceDominio.get(eventos);
  if (m) return m;
  m = new Map();
  for (const e of ordenar(eventos)) {
    if (e.tipo !== 'respuesta' || !Array.isArray(e.datos.conceptos)) continue;
    for (const c of e.datos.conceptos as string[]) {
      const l = m.get(c) ?? [];
      l.push(e.datos.acierto === true);
      if (l.length > 5) l.shift();
      m.set(c, l);
    }
  }
  indiceDominio.set(eventos, m);
  return m;
}

export function dominioConcepto(
  eventos: Evento[],
  concepto: string,
): number {
  const ultimas5 = ultimasRespuestas(eventos).get(concepto);
  if (!ultimas5 || ultimas5.length === 0) return 0;
  return Math.round((ultimas5.filter(Boolean).length / ultimas5.length) * 100);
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

/** Preguntas marcadas como dudosas: manda la última marca de cada actividad. */
export function dudosas(eventos: Evento[]): string[] {
  const estado = new Map<string, boolean>();
  for (const e of ordenar(eventos)) {
    if (e.tipo === 'marca' && typeof e.datos.actividad === 'string' && typeof e.datos.dudosa === 'boolean') estado.set(e.datos.actividad, e.datos.dudosa);
  }
  const fuera = malas(eventos);
  return [...estado].filter(([id, d]) => d && !fuera.has(id)).map(([id]) => id);
}

/** Preguntas marcadas como mal (`mala`: el motivo; `null` la recupera): manda la última marca de cada actividad. */
export function malas(eventos: Evento[]): Set<string> {
  const estado = new Map<string, boolean>();
  for (const e of ordenar(eventos)) {
    if (e.tipo === 'marca' && typeof e.datos.actividad === 'string' && 'mala' in e.datos) estado.set(e.datos.actividad, typeof e.datos.mala === 'string');
  }
  return new Set([...estado].filter(([, m]) => m).map(([id]) => id));
}
