# 70-mezcla · propuesta D = mezcla de A (hoja inferior) y C (selector de día), sobre el Inicio real (#70)

Toca SOLO (archivos NUEVOS): `propuestas/avisos/mezcla.html`, `propuestas/avisos/mezcla.css`
Lee como mucho: `propuestas/avisos/index.html` (hoja de la propuesta A, líneas 106-205, y propuesta C, 306-345, más su `<script>`) y `propuestas/avisos/prop.css` (clases `.hoja`, `.hoja-cab`, `.hoja-cuerpo`, `.hoja-pie`, `.pp-cerrar`, `.pp-dias`, `.pp-panel`, `.pp-footer`, `.overlay`).
Español de España. HTML + CSS + un `<script>` de menos de 50 líneas. Sin TypeScript. NO modifiques `index.html`, `prop.css`, `inicio.html` ni `mock-inicio.js` (ya existen).

## Objetivo
Enseñar cómo quedaría la hoja inferior (A) con el selector de día (C) dentro, encima de la pantalla Inicio real (que ya existe como `inicio.html`, la app con el aviso activado simulado).

## Ya decidido (no lo cambies)
`<head>`: `<meta charset>`, viewport, `<script src="/tema.js"></script>`, CSS en este orden: `/src/ui/tokens.css`, `/src/ui/base.css`, `/src/pantallas/avisos.css`, `prop.css`, `mezcla.css`.
`<body>`: cabecera `<header class="p-top">` igual que la de `index.html` (título «Horario de avisos · mezcla A + C», botón `#theme-toggle` «Claro/Oscuro», nota «Inicio real de fondo; toca «Abrir horario» para ver la hoja.»), y debajo un `<main class="mz">` centrado con una columna:
1. Fila de controles: un botón `.btn.soft#mz-toggle` «Abrir horario» / «Cerrar horario» (alterna `hidden` en `.overlay` y cambia su texto), alto 48.
2. Marco `.mz-marco`: `position:relative; width:390px; max-width:100%; height:844px; margin:0 auto; border:1px solid var(--line); border-radius:24px; overflow:hidden; background:var(--bg)`.
   - Dentro, `<iframe class="mz-inicio" src="inicio.html" title="Inicio de Brot">` con `position:absolute; inset:0; width:100%; height:100%; border:0`.
   - Encima, `<div class="overlay" id="mz-overlay">` (ya definido en prop.css: absolute inset 0, fondo atenuado) que contiene la hoja.
   - La hoja `.hoja` (de prop.css) con 3 zonas:
     - `.hoja-cab`: título «Horario de avisos» y botón `.pp-cerrar` «✕» aria-label «Cerrar» (cierra la hoja: pone `hidden` al overlay).
     - `.hoja-cuerpo` (overflow:auto, padding 0 16px, min-height:0): los 7 botones de día `.pp-dias` (Lun…Dom, `aria-pressed`, el martes pulsado por defecto, con el margen superior de la propuesta C), luego el panel `.pp-panel` con `<h3>` del día elegido, la lista `.av-horas` de chips `.av-hora` (con «×» como en C) y el `.av-nueva` (input time + `button.av-add` «Añadir») visible siempre (en esta propuesta `.av-nueva{display:flex}` dentro de `.pp-panel`; ponlo en mezcla.css). Si el día no tiene horas, un `<p class="note">Sin aviso este día.</p>`.
     - `.hoja-pie`: tres botones: `.btn.soft` «Copiar a todos los días», `.btn.soft` «Horario por defecto» y `.btn.primary` «Listo» (cierra la hoja). Con `flex-wrap:wrap` y cada botón `flex:1 1 140px`, alto 48.
   - Al cargar la página la hoja está ABIERTA.
Datos: igual que en C (`D`/`N` del `<script>` de index.html: el horario por defecto real). Al pulsar un día, cambia el título y los chips (copia esa lógica). Los chips y «Añadir» no tienen que guardar nada.
Script extra: al evento `load` del iframe, haz `iframe.contentWindow.document.querySelector('.av')?.scrollIntoView({block:'center'})`; y el botón `#theme-toggle` pone `dataset.theme` igual en el documento y en `iframe.contentDocument.documentElement` (mismo origen).
Medidas: la hoja ocupa `height:78%` del marco; en `mezcla.css` solo reglas nuevas con prefijo `.mz` o `.mz-marco`; todo en tokens (`var(--s2)`, `var(--s4)`…), sin colores a mano (`#fff`, `rgb(...)` de atenuado ya está en `.overlay`). Botones y chips ≥44 px de alto. Nada de `<button>` con clases `cerrar` ni `av-add` fuera de los ya dictados.

## Se comprobará
`ls propuestas/avisos` incluye `mezcla.html mezcla.css`; `grep -c "#[0-9a-fA-F]\{3,6\}\b" propuestas/avisos/mezcla.css` → 0; `grep -c "iframe" propuestas/avisos/mezcla.html` ≥ 1. `pantallas.mjs` lo pasa quien encarga.

## Si algo no encaja
Para y escribe qué has encontrado (archivo y línea). No improvises.
