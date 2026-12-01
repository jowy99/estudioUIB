// Dibujos de los paquetes (SVG propios), cargados bajo demanda por nombre de archivo.
const SVGS = import.meta.glob('../../contenido/*/diagramas/*.svg', { query: '?raw', import: 'default' }) as Record<string, () => Promise<string>>;

/** Texto del SVG o '' si no existe. */
export async function cargarSvg(archivo: string): Promise<string> {
  const clave = Object.keys(SVGS).find(k => k.endsWith('/' + archivo));
  return clave ? (await SVGS[clave]!()) ?? '' : '';
}
