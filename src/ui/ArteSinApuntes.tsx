// Dibujos de fondo de las cabeceras de las asignaturas que aún no tienen apuntes (elegidos el 17-12-2026).
import type { ComponentChildren } from 'preact';

const C = 'var(--cx)';
const DIBUJOS: Record<string, ComponentChildren> = {
  od: <>
    <circle cx="150" cy="88" r="58" stroke-width="21" />
    <path stroke-width="30" d="M108 130L56 190" />
    <path stroke-width="7" d="M124 74h52M124 102h34" />
  </>,
  ap: <>
    <path stroke-width="12" d="M148 22c56 0 96 34 96 82 0 34-28 40-52 38-22-2-30 12-20 28 8 16-4 30-30 28-50-4-88-40-88-88 0-50 40-88 94-88Z" />
    <g fill={C} stroke="none"><circle cx="110" cy="80" r="12" /><circle cx="150" cy="58" r="12" /><circle cx="196" cy="76" r="12" /><circle cx="102" cy="128" r="12" /></g>
  </>,
  mu: <>
    <path stroke-width="12" d="M112 162V52l100-22v110" />
    <path stroke-width="21" d="M112 76l100-22" />
    <g fill={C} stroke="none"><circle cx="90" cy="162" r="24" /><circle cx="190" cy="140" r="24" /></g>
  </>,
  ti: <>
    <rect x="98" y="54" width="104" height="104" rx="16" stroke-width="21" />
    <rect x="130" y="86" width="40" height="40" rx="6" fill={C} stroke="none" />
    <path stroke-width="12" d="M122 54V24M150 54V24M178 54V24M122 158v30M150 158v30M178 158v30M98 82H68M98 106H68M98 130H68M202 82h30M202 106h30M202 130h30" />
  </>,
};

export function ArteSinApuntes({ id }: { id: string }) {
  const d = DIBUJOS[id];
  if (!d) return null;
  return (
    <svg class="art" viewBox="0 0 258 212" preserveAspectRatio="xMaxYMid meet" aria-hidden="true">
      <g fill="none" stroke={C} stroke-linecap="round" stroke-linejoin="round">{d}</g>
    </svg>
  );
}
