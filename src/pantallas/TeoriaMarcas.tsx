// Subrayados y notas en Teoría: barra flotante al seleccionar texto y tarjeta «Tus notas» al final del apartado.
import { useEffect, useRef, useState } from 'preact/hooks';
import type { RefObject } from 'preact';
import type { Evento } from '../datos/eventos.ts';
import { registrar } from '../datos/db.ts';
import { limpiarSeleccion, nota, subrayados } from '../estudio/marcas.ts';
import { pintar, resaltadoDisponible } from '../ui/subrayar.ts';
import { alPulsarEnlace } from '../router.ts';
import { avisar } from '../ui/Toast.tsx';

interface Seleccion { texto: string; x: number; y: number }

/** Todo lo de marcar un apartado: subrayados pintados, selección actual y nota (con guardado diferido). */
export function useMarcas(raiz: RefObject<HTMLElement | null>, apartado: string, eventos: Evento[], repintar: unknown) {
  const subs = subrayados(eventos, apartado);
  const [sel, setSel] = useState<Seleccion | null>(null);
  const [texto, setTexto] = useState(() => nota(eventos, apartado));
  const guardado = useRef(texto);

  // Pintar los subrayados cuando cambian o cuando cambia el texto visible (p. ej. «Más sencillo»)
  const clave = subs.map(s => s.id).join();
  useEffect(() => { pintar(raiz.current, subs.map(s => s.texto)); }, [clave, apartado, repintar]);
  useEffect(() => () => pintar(null, []), []);

  // Selección dentro del texto del apartado → barra flotante bajo la selección
  useEffect(() => {
    let marco = 0;
    const leer = () => {
      cancelAnimationFrame(marco);
      marco = requestAnimationFrame(() => {
        const s = getSelection();
        if (!s || s.isCollapsed || !s.rangeCount || !raiz.current) { setSel(null); return; }
        const r = s.getRangeAt(0);
        if (!raiz.current.contains(r.commonAncestorContainer)) { setSel(null); return; }
        const t = limpiarSeleccion(s.toString());
        if (!t) { setSel(null); return; }
        const caja = r.getBoundingClientRect();
        setSel({ texto: t, x: Math.min(Math.max(caja.left + caja.width / 2, 120), innerWidth - 120), y: matchMedia('(pointer: coarse)').matches ? Math.min(caja.bottom + 10, innerHeight - 70) : Math.max(caja.top - 58, 8) });   // en táctil, debajo (encima sale el menú del sistema)
      });
    };
    document.addEventListener('selectionchange', leer);
    const ocultar = () => setSel(null);
    addEventListener('scroll', ocultar, { passive: true });
    return () => { document.removeEventListener('selectionchange', leer); removeEventListener('scroll', ocultar); cancelAnimationFrame(marco); };
  }, []);

  // Guardar la nota un segundo después de dejar de escribir
  useEffect(() => {
    if (texto === guardado.current) return;
    const t = setTimeout(() => { guardado.current = texto; void registrar('nota', { apartado, texto }); }, 1000);
    return () => clearTimeout(t);
  }, [texto]);

  const yaSubrayado = sel ? subs.find(s => s.texto.includes(sel.texto) || sel.texto.includes(s.texto)) : undefined;
  const limpiar = () => { getSelection()?.removeAllRanges(); setSel(null); };
  const acciones = {
    subrayar: () => { if (sel) void registrar('subrayado', { apartado, texto: sel.texto }); limpiar(); },
    quitar: (id: string) => {
      const quitado = subs.find(s => s.id === id);
      void registrar('subrayado', { quita: id });
      if (quitado) avisar('Subrayado quitado', 'ok', 6000, { texto: 'Deshacer', hacer: () => void registrar('subrayado', { apartado, texto: quitado.texto }) });
      limpiar();
    },
    aNotas: () => { if (sel) setTexto(t => `${t ? t.replace(/\s+$/, '') + '\n\n' : ''}«${sel.texto}»\n`); limpiar(); },
  };
  return { subs, sel, yaSubrayado, texto, setTexto, acciones };
}

type Marcas = ReturnType<typeof useMarcas>;

/** Barra que aparece bajo el texto seleccionado. */
export function BarraSeleccion({ m }: { m: Marcas }) {
  if (!m.sel) return null;
  const mantener = (e: PointerEvent) => e.preventDefault();   // que tocar la barra no pierda la selección
  return (
    <div class="sel-barra" role="toolbar" aria-label="Texto seleccionado" style={{ left: `${m.sel.x}px`, top: `${m.sel.y}px` }}>
      {m.yaSubrayado
        ? <button onPointerDown={mantener} onClick={() => m.acciones.quitar(m.yaSubrayado!.id)}>Quitar subrayado</button>
        : resaltadoDisponible() && <button onPointerDown={mantener} onClick={m.acciones.subrayar}>Subrayar</button>}
      <button onPointerDown={mantener} onClick={m.acciones.aNotas}>A mis notas</button>
    </div>
  );
}

/** Tarjeta al final del apartado con la nota y la lista de subrayados. */
export function TusNotas({ m }: { m: Marcas }) {
  const [abierta, setAbierta] = useState(false);
  if (!m.texto && !abierta && m.subs.length === 0) return <button class="btn soft notas-abrir" onClick={() => setAbierta(true)}>Añadir nota</button>;
  return (
    <section class="card mis-notas" aria-labelledby="h-notas">
      <h2 id="h-notas">Tus notas</h2>
      <textarea rows={m.texto ? 5 : 3} maxLength={20000} value={m.texto} placeholder="Escribe aquí lo que quieras recordar. También puedes seleccionar texto del apartado para subrayarlo o traerlo aquí."
        aria-label="Tus notas de este apartado" onInput={e => m.setTexto((e.target as HTMLTextAreaElement).value)} />
      {m.subs.length > 0 && <>
        <h3>Subrayado</h3>
        <ul class="subs">{m.subs.map(s => <li><span>{s.texto}</span><button class="iconbtn" aria-label={`Quitar el subrayado «${s.texto}»`} onClick={() => m.acciones.quitar(s.id)}>✕</button></li>)}</ul>
      </>}
      <a class="notas-donde" href="/apuntes#resumen" onClick={alPulsarEnlace}>Tus notas y subrayados están en Apuntes → Mi resumen</a>
    </section>
  );
}
