import './atajos.css';
import { useEffect, useRef } from 'preact/hooks';

/** Diálogo de atajos de teclado: se abre con `?` cuando no hay otro diálogo abierto. */
export function Atajos() {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    function abrir(e: KeyboardEvent) {
      if (e.key !== '?') return;
      const t = e.target as Node;
      if (
        t instanceof HTMLInputElement ||
        t instanceof HTMLTextAreaElement ||
        t instanceof HTMLSelectElement ||
        (t as HTMLElement).isContentEditable
      ) return;
      if (document.querySelector('dialog[open]')) return;
      e.preventDefault();
      ref.current?.showModal();
    }
    window.addEventListener('keydown', abrir);
    return () => window.removeEventListener('keydown', abrir);
  }, []);

  return (
    <dialog class="atajos" aria-labelledby="atajos-t" ref={ref} onClick={(e: Event) => { if (e.target === e.currentTarget) ref.current?.close(); }}>
      <h2 id="atajos-t" class="atajos-titulo">Atajos de teclado</h2>
      <dl class="atajos-lista">
        <div class="atajos-fila"><dt><kbd>Ctrl</kbd> <kbd>K</kbd></dt><dd>Buscar</dd></div>
        <div class="atajos-fila"><dt><kbd>/</kbd></dt><dd>Buscar</dd></div>
        <div class="atajos-fila"><dt><kbd>?</kbd></dt><dd>Esta ayuda</dd></div>
        <div class="atajos-fila"><dt><kbd>Esc</kbd></dt><dd>Cerrar</dd></div>
      </dl>
      <form method="dialog">
        <button class="btn soft">Cerrar</button>
      </form>
    </dialog>
  );
}
