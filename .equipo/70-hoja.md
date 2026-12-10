# 70-hoja · el horario de la tarjeta «Avisos» pasa a una hoja inferior con selector de día (#70)

Toca SOLO: `src/pantallas/TarjetaAvisos.tsx`, `src/pantallas/avisos.css`
Referencia visual ya aprobada (solo lectura): `propuestas/avisos/mezcla.html` y `mezcla.css`. NO la copies tal cual: sigue las medidas de este encargo.
Español de España. Preact (`class`, no `className`; `onClick`). Ya existe `copiarADias(h, dia)` en `src/estudio/avisos.ts`.

## Objetivo
Hoy el horario va en un `<details class="av-hor">` de ~1365 px a 320 px. Pasa a: un botón en la tarjeta que abre una hoja inferior (`<dialog>`) con los 7 días como selector y solo las horas del día elegido.

## TarjetaAvisos.tsx (cambios exactos)
1. Imports: `useEffect, useRef, useState` de `preact/hooks`; añade `copiarADias` al import de `../estudio/avisos.ts`.
2. Estado nuevo (junto a los otros `useState`): `const [diaSel, setDiaSel] = useState(() => (new Date().getDay() + 6) % 7);` y `const dialogo = useRef<HTMLDialogElement>(null);`. Funciones: `abrir = () => { const d = dialogo.current; if (d && !d.open) d.showModal(); }` y `cerrar = () => dialogo.current?.close();`.
3. Nueva función `copiarATodos`, igual que `restablecer` pero con `const nuevo = copiarADias(horario, diaSel); setHorario(nuevo); guardarHorarioPush(nuevo).then(...)` con el mismo mensaje de error.
4. Cambia `quitarHora`/`anadirHora`/`restablecer` solo si hace falta: NO los cambies; siguen valiendo (reciben el índice de día).
5. Sustituye TODO el bloque `{estado === 'activado' && ( <details class="av-hor"> … </details> )}` por:

```tsx
      {estado === 'activado' && (
        <>
          <button type="button" class="av-abrir" onClick={abrir}>
            Cambiar horario<span aria-hidden="true">›</span>
          </button>
          <dialog
            class="av-hoja"
            ref={dialogo}
            aria-labelledby="h-av-hoja"
            onClick={(e: Event) => { if (e.target === e.currentTarget) cerrar(); }}
          >
            <div class="av-hoja-cab">
              <h3 id="h-av-hoja">Horario de avisos</h3>
              <button type="button" class="av-cerrar" aria-label="Cerrar" onClick={cerrar}>✕</button>
            </div>
            <div class="av-hoja-cuerpo">
              <div class="av-selector" role="group" aria-label="Día de la semana">
                {DIAS.map((dia, i) => (
                  <button
                    type="button"
                    class="av-dsel"
                    key={dia}
                    aria-pressed={i === diaSel}
                    onClick={() => setDiaSel(i)}
                  >
                    {dia.slice(0, 3)}
                  </button>
                ))}
              </div>
              <div class="av-panel">
                <h3>{DIAS[diaSel]}</h3>
                {(horario[diaSel] ?? []).length === 0
                  ? <p class="av-vacio">Sin aviso este día.</p>
                  : <ul class="av-horas">
                      {(horario[diaSel] ?? []).map(hora => (
                        <li key={hora}>
                          <button
                            type="button"
                            class="av-hora"
                            aria-label={`Quitar las ${hora} del ${DIAS[diaSel]!.toLowerCase()}`}
                            onClick={() => quitarHora(diaSel, hora)}
                          >
                            {hora}
                            <span aria-hidden="true">×</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                }
                <div class="av-nueva">
                  <input
                    type="time"
                    class="av-input"
                    aria-label={`Hora nueva del ${DIAS[diaSel]!.toLowerCase()}`}
                    value={horaEdicion[diaSel] ?? ''}
                    onChange={(e) => setHoraEdicion(prev => ({ ...prev, [diaSel]: (e.target as HTMLInputElement).value }))}
                    onKeyDown={(e) => { if (e.key === 'Enter') anadirHora(diaSel); }}
                  />
                  <button
                    type="button"
                    class="av-add"
                    disabled={(horaEdicion[diaSel] ?? '') === '' || (horario[diaSel] ?? []).length >= 6}
                    onClick={() => anadirHora(diaSel)}
                  >
                    Añadir
                  </button>
                </div>
              </div>
            </div>
            <div class="av-hoja-pie">
              <button type="button" onClick={copiarATodos}>Copiar a todos los días</button>
              <button type="button" onClick={restablecer}>Horario por defecto</button>
              <button type="button" class="av-listo" onClick={cerrar}>Listo</button>
            </div>
          </dialog>
        </>
      )}
```
Quita el `import` o variables que queden sin usar (p. ej. nada de `av-reset`).

## avisos.css (cambios exactos)
Borra las reglas `.av-hor`, `.av-hor summary`, `.av-dias`, `.av-dia`, `.av-dia:first-child`, `.av-dia-n`, `.av-reset`. Mantén todo lo demás. Añade al final:

```css
.av-abrir{width:100%;min-height:48px;margin-top:var(--s3);padding:var(--s2) var(--s4);border-radius:var(--r-lg);background:var(--accent-soft);color:var(--accent);font-weight:700;font-size:15px;display:flex;align-items:center;justify-content:space-between}
.av-hoja{margin:auto auto 0;width:100%;max-width:520px;height:78dvh;max-height:78dvh;padding:0;border:0;border-radius:22px 22px 0 0;background:var(--surface);color:var(--fg);overflow:hidden}
.av-hoja[open]{display:grid;grid-template-rows:auto minmax(0,1fr) auto}
.av-hoja::backdrop{background:rgb(0 0 0/.4)}
[data-theme="dark"] .av-hoja::backdrop{background:rgb(0 0 0/.6)}
.av-hoja-cab{display:flex;align-items:center;justify-content:space-between;gap:var(--s4);padding:var(--s4);border-bottom:1px solid var(--line)}
.av-hoja-cab h3{font:700 17px/1.25 var(--display)}
.av-cerrar{width:44px;height:44px;border-radius:50%;background:var(--accent-soft);color:var(--accent);font-size:14px;font-weight:700;display:grid;place-items:center;padding:0}
.av-hoja-cuerpo{overflow:auto;min-height:0;padding:0 var(--s4) var(--s4)}
.av-selector{display:grid;grid-template-columns:repeat(auto-fit,minmax(76px,1fr));gap:var(--s2);margin-top:var(--s3)}
.av-dsel{min-height:44px;border-radius:999px;font-weight:700;font-size:15px;background:var(--accent-soft);color:var(--accent)}
.av-dsel[aria-pressed="true"]{background:var(--accent);color:var(--on-accent)}
.av-panel{margin-top:var(--s3);border-top:1px solid var(--line);padding-top:var(--s3);display:grid;gap:var(--s2)}
.av-panel h3{font:700 17px/1.25 var(--display)}
.av-panel .av-add{background:var(--accent);color:var(--on-accent)}
.av-hoja-pie{display:flex;flex-wrap:wrap;gap:var(--s2);padding:var(--s4);padding-bottom:calc(var(--s4) + env(safe-area-inset-bottom));border-top:1px solid var(--line)}
.av-hoja-pie button{flex:1 1 140px;min-height:48px;padding:var(--s2) var(--s4);border-radius:var(--r-lg);font-weight:700;font-size:15px;background:var(--accent-soft);color:var(--accent)}
.av-hoja-pie .av-listo{background:var(--accent);color:var(--on-accent)}
```

## Se comprobará
`pnpm typecheck` 0 errores; `grep -c "av-hor\b\|av-reset\|<details" src/pantallas/TarjetaAvisos.tsx src/pantallas/avisos.css` → 0; `grep -c "#[0-9a-fA-F]\{3,6\}\b" src/pantallas/avisos.css` → 0. La sonda visual la pasa quien encarga.

## Si algo no encaja
Para y escribe qué has encontrado (archivo y línea). No improvises.
