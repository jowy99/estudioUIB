import { useEffect, useRef, useState } from 'preact/hooks';
import type { RefObject } from 'preact';
import type { Diagrama as DatosDiagrama } from '../contenido/esquema.ts';
import './etiquetas-bandas.css';

export function EtiquetasBandas(props: {
  partes: DatosDiagrama['partes'];
  banda: 'arriba' | 'abajo';
  ids: readonly string[];
  vb: { w: number; h: number } | null;
  listo: boolean;
  svgRef: RefObject<HTMLDivElement | null>;
  lienzoRef: RefObject<HTMLDivElement | null>;
  sel: string | null;
  onSel: (id: string) => void;
}): preact.JSX.Element {
  const [lineas, setLineas] = useState<{ id: string; x1: number; y1: number; x2: number; y2: number }[] | null>(null);
  const bandaRef = useRef<HTMLDivElement | null>(null);
  const prevJson = useRef<string>('');

  useEffect(() => {
    const medir = (): void => {
      if (!props.listo || !props.vb) return;
      const lienzo = props.lienzoRef.current;
      const svg = props.svgRef.current?.querySelector('svg');
      if (!lienzo || !svg || !props.vb) return;

      const rl = lienzo.getBoundingClientRect();
      const rs = svg.getBoundingClientRect();
      const ox = rs.left - rl.left;
      const oy = rs.top - rl.top;

      const anclas = props.partes.map(p => ({
        id: p.id,
        x: ox + (p.x / props.vb!.w) * rs.width,
        y: oy + (p.y / props.vb!.h) * rs.height,
      }));

      const resultado: { id: string; x1: number; y1: number; x2: number; y2: number }[] = [];

      for (const id of props.ids) {
        const p = props.partes.find(pp => pp.id === id);
        if (!p) continue;
        const ancla = anclas.find(a => a.id === id);
        if (!ancla) continue;
        const btn = bandaRef.current?.querySelector(`[data-id="${id}"]`) as HTMLButtonElement | null;
        if (!btn) continue;
        const rb = btn.getBoundingClientRect();
        const cx = rb.left - rl.left + rb.width / 2;
        const cy = props.banda === 'arriba' ? rb.bottom - rl.top : rb.top - rl.top;
        resultado.push({ id, x1: ancla.x, y1: ancla.y, x2: cx, y2: cy });
      }

      const json = JSON.stringify(resultado);
      if (json !== prevJson.current) {
        prevJson.current = json;
        setLineas(resultado);
      }
    };

    medir();

    const lienzo = props.lienzoRef.current;
    const ro = new ResizeObserver(() => {
      medir();
    });
    if (lienzo) ro.observe(lienzo);

    return () => {
      ro.disconnect();
    };
  }, [props.listo, props.partes, props.ids.join(',')]);

  return (
    <>
      <div class={'eb-banda eb-' + props.banda} ref={bandaRef}>
        {props.ids.map(id => {
          const p = props.partes.find(pp => pp.id === id);
          if (!p) return null;
          const sel = props.sel === p.id;
          const off = props.sel && props.sel !== p.id;
          return (
            <button key={p.id} type="button" data-id={p.id}
              lang="ca"
              class={'eb-et' + (sel ? ' eb-sel' : '') + (off ? ' eb-off' : '')}
              aria-pressed={sel}
              onClick={() => props.onSel(p.id)}
            >{p.nombre}</button>
          );
        })}
      </div>
      <svg class="eb-guias" aria-hidden="true">
        {(lineas ?? []).map(l => (
          <line key={l.id} class={'eb-lin' + (props.sel === l.id ? ' eb-sel' : '') + (props.sel && props.sel !== l.id ? ' eb-off' : '')}
            x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} />
        ))}
      </svg>
    </>
  );
}
