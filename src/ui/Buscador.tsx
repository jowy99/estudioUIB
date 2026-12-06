// Buscador superpuesto: reemplaza la pantalla /buscar con un diálogo flotante.
import './buscador.css';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Datos } from '../datos/useDatos.ts';
import { buscar, normalizar, type Resultado } from '../estudio/buscar.ts';
import { paraRepasar } from '../estudio/actividad.ts';
import { ultimoApartado } from '../estudio/resumen.ts';
import { navegar } from '../router.ts';
import { Icono } from './Iconos.tsx';

/** Guarda la consulta en búsquedas recientes (localStorage, máx. 6). */
function guardarReciente(q: string): void {
  try {
    const clave = 'brot-busquedas';
    const texto = localStorage.getItem(clave);
    const listas: string[] = texto ? JSON.parse(texto) : [];
    const sinVacia = listas.filter((s: string) => s.trim());
    const limpia: string[] = [q, ...sinVacia.filter((s: string) => s !== q)];
    localStorage.setItem(clave, JSON.stringify(limpia.slice(0, 6)));
  } catch {
    // Ignorar errores de localStorage.
  }
}

/** Obtiene las búsquedas recientes del localStorage. */
function obtenerRecientes(): string[] {
  try {
    const texto = localStorage.getItem('brot-busquedas');
    return texto ? JSON.parse(texto) : [];
  } catch {
    return [];
  }
}

/** Extrae el número de apartado de un título como «4.1. Títol» → «4.1». */
function numeroApartado(titulo: string): string {
  const m = titulo.match(/^([0-9]+(?:\.[0-9]+)*)\.\s/);
  return m ? m[1]! : '';
}

export function Buscador({ datos }: { datos: Datos }): preact.JSX.Element {
  const [q, setQ] = useState('');
  const [activo, setActivo] = useState(0);
  const activoRef = useRef(0);
  activoRef.current = activo;
  const [abrir, setAbrir] = useState(false);
  const [peticion, setPeticion] = useState(0);
  const dialogo = useRef<HTMLDialogElement>(null);
  const campo = useRef<HTMLInputElement>(null);

  // Abrir por evento de ventana
  useEffect(() => {
    function onAbrir(): void {
      setQ('');
      setActivo(0);
      setAbrir(true);
      setPeticion(n => n + 1);
    }
    window.addEventListener('abrir-buscador', onAbrir);
    return () => window.removeEventListener('abrir-buscador', onAbrir);
  }, []);

  // Abrir por teclado
  useEffect(() => {
    function onTecla(e: KeyboardEvent): void {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setQ('');
        setActivo(0);
        setAbrir(true);
        setPeticion(n => n + 1);
        return;
      }
      if (e.key === '/' && !(e.metaKey || e.ctrlKey)) {
        const target = e.target;
        if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement) return;
        e.preventDefault();
        setQ('');
        setActivo(0);
        setAbrir(true);
        setPeticion(n => n + 1);
      }
    }
    window.addEventListener('keydown', onTecla);
    return () => window.removeEventListener('keydown', onTecla);
  }, []);

  // Foco y mostrar diálogo al abrir
  useEffect(() => {
    if (!abrir) return;
    const el = dialogo.current;
    if (!el) return;
    if (!el.open) el.showModal();
    campo.current?.focus();
  }, [abrir, peticion]);

  // Cerrar el diálogo
  function cerrar(): void {
    const el = dialogo.current;
    if (el) el.close();
    setAbrir(false);
  }

  // Un `close` atrasado (Escape justo antes de reabrir) no debe cerrar un diálogo ya abierto de nuevo.
  function alCerrar(): void {
    if (!dialogo.current?.open) setAbrir(false);
  }

  // Ir a un resultado
  function elegir(r: Resultado): void {
    guardarReciente(q);
    if (r.apartado) navegar('/teoria/' + r.apartado);
    cerrar();
  }

  // Ir a acción de jugar
  function elegirAccion(id: string): void {
    guardarReciente(q);
    navegar('/jugar?tipo=test&concepto=' + id + '&n=10');
    cerrar();
  }

  // Teclado en la lista
  function onTeclaLista(e: KeyboardEvent): void {
    if (!abrir) return;
    const filas = obtenerFilas();
    if (filas.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActivo(a => (activoRef.current = (a + 1) % filas.length));
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActivo(a => (activoRef.current = (a - 1 + filas.length) % filas.length));
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      const k = activoRef.current;   // el valor más reciente, aunque aún no se haya repintado
      if (k >= 0 && k < filas.length) filas[k]!();
    }
  }

  useEffect(() => {
    if (!abrir) return;
    window.addEventListener('keydown', onTeclaLista);
    return () => window.removeEventListener('keydown', onTeclaLista);
  }, [abrir, q, activo]);

  // Reset activo cuando cambia la consulta
  useEffect(() => {
    setActivo(0);
  }, [q]);

  // Resultados
  const res = useMemo(() => buscar(datos.paquetes, q, 12), [datos.paquetes, q]);
  const terminos = res.filter((r: Resultado) => r.tipo === 'termino');
  const apartados = res.filter((r: Resultado) => r.tipo === 'apartado');
  const preguntas = res.filter((r: Resultado) => r.tipo === 'pregunta');

  // Sugerencias
  const sugerencias = useMemo(() => {
    const repaso = paraRepasar(datos.paquetes, datos.eventos, 1);
    const primero = repaso[0] ?? null;
    const ultAp = ultimoApartado(datos.eventos);
    let ultApTitulo = '';
    if (ultAp) {
      for (const p of datos.paquetes) {
        for (const t of p.temas) for (const s of t.subtemas) for (const a of s.apartados) {
          if (a.id === ultAp) { ultApTitulo = a.titulo; }
        }
      }
    }
    return { primero, ultAp, ultApTitulo };
  }, [datos.paquetes, datos.eventos]);

  // Búsquedas recientes
  const recientes = obtenerRecientes();

  // Construir filas planas para navegación por teclado
  function obtenerFilas(): Array<() => void> {
    const filas: Array<() => void> = [];
    for (const r of res) {
      filas.push(() => elegir(r));
    }
    if (terminos.length > 0) {
      const primerTermino = terminos[0]!;
      filas.push(() => elegirAccion(primerTermino.id));
    }
    return filas;
  }

  // Renderizar fila de resultado
  function filaResultado(r: Resultado, k: number): preact.JSX.Element {
    const on = k === activo;
    const color = r.tipo === 'termino' ? '#6a58dc' : r.tipo === 'apartado' ? '#0b7a75' : '#1d5fa6';
    const etiqueta = r.tipo === 'termino' ? 'T' : r.tipo === 'apartado' ? numeroApartado(r.titulo) : '?';
    return (
      <button class={`bx-fila${on ? ' on' : ''}`} role="option" id={`bx-${k}`} aria-selected={on ? 'true' : undefined} onClick={() => elegir(r)} onMouseMove={() => setActivo(k)}>
        <span class="bx-ic" style={{ background: color }}>{etiqueta}</span>
        <span class="bx-t"><b>{r.titulo}</b><em>{r.extracto}</em></span>
        {on && <span class="bx-ent">↵</span>}
      </button>
    );
  }

  // Renderizar sugerencias como filas
  function sugerenciasFilas(): preact.JSX.Element[] {
    const filas: preact.JSX.Element[] = [];
    let idx = 0;

    if (sugerencias.primero) {
      const on = idx === activo;
      filas.push(
        <button class={`bx-fila${on ? ' on' : ''}`} role="option" id={`bx-${idx}`} aria-selected={on ? 'true' : undefined} onClick={() => { guardarReciente('sugerencia'); irAJugar(sugerencias.primero!.id); }} onMouseMove={() => setActivo(idx)}>
          <span class="bx-ic" style={{ background: '#6a58dc' }}>T</span>
          <span class="bx-t"><b>{sugerencias.primero!.termino}</b><em>Lo fallaste hace poco</em></span>
          {on && <span class="bx-ent">↵</span>}
        </button>
      );
      idx++;
    }

    if (sugerencias.ultAp) {
      const on = idx === activo;
      filas.push(
        <button class={`bx-fila${on ? ' on' : ''}`} role="option" id={`bx-${idx}`} aria-selected={on ? 'true' : undefined} onClick={() => { guardarReciente('sugerencia'); navegar('/teoria/' + sugerencias.ultAp!); }} onMouseMove={() => setActivo(idx)}>
          <span class="bx-ic" style={{ background: '#0b7a75' }}>{numeroApartado(sugerencias.ultApTitulo || '')}</span>
          <span class="bx-t"><b>{sugerencias.ultApTitulo}</b><em>Lo último que leíste</em></span>
          {on && <span class="bx-ent">↵</span>}
        </button>
      );
      idx++;
    }

    return filas;
  }

  // Ir a jugar (referencia para sugerencias)
  function irAJugar(id: string): void {
    navegar('/jugar?tipo=test&concepto=' + id + '&n=10');
    cerrar();
  }

  // Si no hay consulta: mostrar recientes y sugerencias
  if (q.length < 2) {
    const sugerenciasRender = sugerenciasFilas();
    const tieneSugerencias = sugerencias.primero || sugerencias.ultAp;
    const tieneRecientes = recientes.length > 0;

    if (!tieneSugerencias && !tieneRecientes) {
      return (
        <dialog class="bx-dialogo" ref={dialogo} aria-label="Buscar" onClose={alCerrar} onClick={(e: Event) => { if (e.target === e.currentTarget) cerrar(); }}>
          <div class="bx-campo">
            <Icono id="i-search" />
            <input ref={campo} type="search" placeholder="Busca en tus apuntes" value={q} onInput={(e: Event) => setQ((e.target as HTMLInputElement).value)} aria-label="Buscar" />
            <button class="bx-cancelar" type="button" onClick={cerrar}>Cancelar</button>
          </div>
          <div class="bx-cuerpo" role="listbox" aria-label="Resultados">
            <p class="bx-vacio">Busca términos, apartados y preguntas de todas tus asignaturas.</p>
          </div>
          <div class="bx-pie">↑↓ moverse · ↵ abrir · Esc cerrar</div>
        </dialog>
      );
    }

    return (
      <dialog class="bx-dialogo" ref={dialogo} aria-label="Buscar" onClose={alCerrar} onClick={(e: Event) => { if (e.target === e.currentTarget) cerrar(); }}>
        <div class="bx-campo">
          <Icono id="i-search" />
          <input ref={campo} type="search" placeholder="Busca en tus apuntes" value={q} onInput={(e: Event) => setQ((e.target as HTMLInputElement).value)} aria-label="Buscar" aria-activedescendant={activo >= 0 && activo < sugerenciasRender.length ? `bx-${activo}` : undefined} />
          <button class="bx-cancelar" type="button" onClick={cerrar}>Cancelar</button>
        </div>
        <div class="bx-cuerpo" role="listbox" aria-label="Resultados">
          {tieneRecientes && (
            <div class="bx-grupo">
              <small>BÚSQUEDAS RECIENTES</small>
              <div class="bx-chips">
                {recientes.map((r: string) => (
                  <button key={r} type="button" onClick={() => { setQ(r); campo.current?.focus(); }}>{r}</button>
                ))}
              </div>
            </div>
          )}
          {sugerenciasRender}
        </div>
        <div class="bx-pie">↑↓ moverse · ↵ abrir · Esc cerrar</div>
      </dialog>
    );
  }

  // Si no hay resultados
  const raiz = normalizar(q).slice(0, 3);
  const parecidos = raiz.length < 3 ? [] : [...new Set(datos.paquetes.flatMap(p => p.conceptos.map(c => c.termino)))].filter(t => normalizar(t).includes(raiz)).slice(0, 5);
  if (res.length === 0) {
    return (
      <dialog class="bx-dialogo" ref={dialogo} aria-label="Buscar" onClose={alCerrar} onClick={(e: Event) => { if (e.target === e.currentTarget) cerrar(); }}>
        <div class="bx-campo">
          <Icono id="i-search" />
          <input ref={campo} type="search" placeholder="Busca en tus apuntes" value={q} onInput={(e: Event) => setQ((e.target as HTMLInputElement).value)} aria-label="Buscar" />
          <button class="bx-cancelar" type="button" onClick={cerrar}>Cancelar</button>
        </div>
        <div class="bx-cuerpo" role="listbox" aria-label="Resultados">
          <p class="bx-vacio">Nada con «{q}».{parecidos.length ? ' ¿Quizá buscabas…?' : ' Prueba con otra palabra.'}</p>
          {parecidos.length > 0 && <div class="bx-parecidos">{parecidos.map(t => <button type="button" class="bx-chip" onClick={() => setQ(t)}>{t}</button>)}</div>}
        </div>
        <div class="bx-pie">↑↓ moverse · ↵ abrir · Esc cerrar</div>
      </dialog>
    );
  }

  // Resultados con grupos
  let idx = 0;
  const grupos: preact.JSX.Element[] = [];

  if (terminos.length > 0) {
    grupos.push(
      <div class="bx-grupo">
        <small>TÉRMINOS</small>
        {terminos.map((r: Resultado) => filaResultado(r, idx++))}
      </div>
    );
  }

  if (apartados.length > 0) {
    grupos.push(
      <div class="bx-grupo">
        <small>APARTADOS</small>
        {apartados.map((r: Resultado) => filaResultado(r, idx++))}
      </div>
    );
  }

  if (preguntas.length > 0) {
    grupos.push(
      <div class="bx-grupo">
        <small>PREGUNTAS</small>
        {preguntas.map((r: Resultado) => filaResultado(r, idx++))}
      </div>
    );
  }

  if (terminos.length > 0) {
    const primerTermino = terminos[0]!;
    const on = idx === activo;
    grupos.push(
      <div class="bx-grupo">
        <small>ACCIONES</small>
        <button class={`bx-fila${on ? ' on' : ''}`} role="option" id={`bx-${idx}`} aria-selected={on ? 'true' : undefined} onClick={() => elegirAccion(primerTermino.id)} onMouseMove={() => setActivo(idx)}>
          <span class="bx-ic" style={{ background: '#c2571b' }}>▶</span>
          <span class="bx-t"><b>Jugar con «{primerTermino.titulo}»</b><em>Test de 10 preguntas</em></span>
          {on && <span class="bx-ent">↵</span>}
        </button>
      </div>
    );
  }

  return (
    <dialog class="bx-dialogo" ref={dialogo} aria-label="Buscar" onClose={alCerrar} onClick={(e: Event) => { if (e.target === e.currentTarget) cerrar(); }}>
      <div class="bx-campo">
        <Icono id="i-search" />
        <input ref={campo} type="search" placeholder="Busca en tus apuntes" value={q} onInput={(e: Event) => setQ((e.target as HTMLInputElement).value)} aria-label="Buscar" aria-activedescendant={activo >= 0 && activo < idx ? `bx-${activo}` : undefined} />
        <button class="bx-cancelar" type="button" onClick={cerrar}>Cancelar</button>
      </div>
      <div class="bx-cuerpo" role="listbox" aria-label="Resultados">
        {grupos}
      </div>
      <div class="bx-pie">↑↓ moverse · ↵ abrir · Esc cerrar</div>
    </dialog>
  );
}
