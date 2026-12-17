/** ¿La pulsación va a otra cosa (atajo del navegador, un campo o un diálogo abierto) y no para la pregunta? */
export function teclaAjena(e: KeyboardEvent): boolean {
  if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return true;
  const t = e.target;
  if (t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t instanceof HTMLSelectElement) return true;
  return document.querySelector('dialog[open]') !== null;
}
