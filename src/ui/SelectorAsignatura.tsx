import { useState, useRef, useEffect } from 'preact/hooks';
import { PLAN_3 } from '../contenido/plan.ts';
import './selector-asig.css';

export interface OpcionAsig { id: string; nombreCorto: string; meta: string; tiene: boolean }
export interface SelectorAsig { actual: string; elegir: (id: string) => void; opciones: OpcionAsig[] }

export function SelectorAsignatura({ selector }: { selector: SelectorAsig }): preact.JSX.Element {
  const INI: Record<string, string> = { ef: 'EF', ce1: 'CE', od: 'OB', ap: 'AP', mu: 'MU', ti: 'RT' };
  const opcionActual: OpcionAsig | undefined = selector.opciones.find(o => o.id === selector.actual);
  const a = PLAN_3.find(p => p.id === selector.actual)!;
  const [abierto, setAbierto] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!abierto) return;
    const cerrar = (e: PointerEvent) => { if (raiz.current && !raiz.current.contains(e.target as Node)) setAbierto(false); };
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') { setAbierto(false); raiz.current?.querySelector<HTMLButtonElement>('.asb')?.focus(); } };
    document.addEventListener('pointerdown', cerrar);
    document.addEventListener('keydown', tecla);
    return () => { document.removeEventListener('pointerdown', cerrar); document.removeEventListener('keydown', tecla); };
  }, [abierto]);
  return (
    <div class="asb-w" ref={raiz}>
      <button type="button" class="asb" style={{ '--c': a.color.claro, '--cd': a.color.oscuro }} aria-expanded={abierto} aria-controls="asb-menu" onClick={() => setAbierto(!abierto)}>
        <span class="asb-t"><small>ASIGNATURA</small><b>{a.nombreCorto}</b><em>{opcionActual?.meta ?? ''}</em></span>
        <span class="asb-c"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg></span>
      </button>
      {abierto && (
        <div class="asb-m" id="asb-menu">
          {selector.opciones.map(o => { const p = PLAN_3.find(x => x.id === o.id)!; const on = o.id === selector.actual;
            return (
              <button type="button" class={`opc${on ? ' on' : ''}`} style={{ '--c': p.color.claro, '--cd': p.color.oscuro }} disabled={!o.tiene} aria-current={on ? 'true' : undefined} onClick={() => { setAbierto(false); if (!on) selector.elegir(o.id); }}>
                <span class="ini" aria-hidden="true">{INI[o.id] ?? o.nombreCorto.slice(0, 2).toUpperCase()}</span>
                <span class="nm"><b>{o.nombreCorto}</b><small>{o.meta}</small></span>
                <em class="ck" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg></em>
              </button>
            ); })}
        </div>
      )}
    </div>
  );
}
