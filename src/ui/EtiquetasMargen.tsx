import { useEffect, useRef, useState } from 'preact/hooks';
import type { RefObject } from 'preact';
import type { Diagrama as DatosDiagrama } from '../contenido/esquema.ts';
import { repartir } from '../estudio/etiquetas-margen.ts';
import './etiquetas-margen.css';

export function EtiquetasMargen(props: {
  partes: DatosDiagrama['partes'];
  ids?: readonly string[];
  vb: { w: number; h: number } | null;
  listo: boolean;
  svgRef: RefObject<HTMLDivElement | null>;
  lienzoRef: RefObject<HTMLDivElement | null>;
  sel: string | null;
  onSel: (id: string) => void;
}): preact.JSX.Element {
  const partes = props.ids ? props.partes.filter(p => props.ids!.includes(p.id)) : props.partes;
  const [pos, setPos] = useState<{ id: string; lado: 'i' | 'd'; top: number; x1: number; y1: number; x2: number; y2: number }[] | null>(null);
  const etq = useRef<Record<string, HTMLButtonElement | null>>({});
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

      const anclas = partes.map(p => ({
        id: p.id,
        x: ox + (p.x / props.vb!.w) * rs.width,
        y: oy + (p.y / props.vb!.h) * rs.height,
      }));

      const alto: Record<string, number> = {};
      for (const p of partes) {
        alto[p.id] = etq.current[p.id]?.offsetHeight ?? 0;
      }

      const puestas = repartir(anclas.map(a => ({ ...a, y: a.y - oy })), alto, rs.height, 6).map(q => ({ ...q, top: q.top + oy }));

      const resultado: { id: string; lado: 'i' | 'd'; top: number; x1: number; y1: number; x2: number; y2: number }[] = [];
      for (const q of puestas) {
        const el = etq.current[q.id];
        if (!el) continue;
        const x2 = q.lado === 'i' ? el.offsetLeft + el.offsetWidth : el.offsetLeft;
        const y2 = q.top + el.offsetHeight / 2;
        const ancla = anclas.find(a => a.id === q.id);
        if (!ancla) continue;
        resultado.push({ id: q.id, lado: q.lado, top: q.top, x1: ancla.x, y1: ancla.y, x2, y2 });
      }

      if (resultado.length > 0) {
        lienzo.style.minHeight = Math.ceil(Math.max(...resultado.map(r => r.top + (alto[r.id] ?? 0))) + 8) + 'px';
        props.svgRef.current!.style.minHeight = Math.ceil(Math.max(0, Math.max(...resultado.map(r => r.top + (alto[r.id] ?? 0))) + 8 - oy)) + 'px';
      }

      const json = JSON.stringify(resultado);
      if (json !== prevJson.current) {
        prevJson.current = json;
        setPos(resultado);
      }
    };

    medir();

    const lienzo = props.lienzoRef.current;
    const ro = new ResizeObserver(() => {
      if (lienzo) lienzo.style.minHeight = '';
      if (props.svgRef.current) props.svgRef.current.style.minHeight = '';
      medir();
    });
    if (lienzo) ro.observe(lienzo);

    return () => {
      ro.disconnect();
      if (lienzo) lienzo.style.minHeight = '';
      if (props.svgRef.current) props.svgRef.current.style.minHeight = '';
    };
  }, [props.listo, props.partes, props.ids?.join(',')]);

  return (
    <>
      <svg class="em-guias" aria-hidden="true">
        {(pos ?? []).map(q => (
          <line key={q.id} class={'em-lin' + (props.sel === q.id ? ' em-sel' : '') + (props.sel && props.sel !== q.id ? ' em-off' : '')}
            x1={q.x1} y1={q.y1} x2={q.x2} y2={q.y2} />
        ))}
      </svg>
      {partes.map(p => {
        const q = pos?.find(z => z.id === p.id);
        return (
          <button key={p.id} type="button"
            ref={el => { etq.current[p.id] = el; }}
            lang="ca"
            class={'em-et em-' + (q?.lado ?? 'i') + (props.sel === p.id ? ' em-sel' : '') + (props.sel && props.sel !== p.id ? ' em-off' : '') + (q ? '' : ' em-medir')}
            style={{ top: (q?.top ?? 0) + 'px' }}
            aria-pressed={props.sel === p.id}
            onClick={() => props.onSel(p.id)}
          >{p.nombre}</button>
        );
      })}
    </>
  );
}
