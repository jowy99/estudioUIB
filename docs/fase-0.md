# Fase 0 · Análisis y propuestas (30-11-2026)

Nombre de carpeta provisional (`estudio-uib`): se renombra cuando haya nombre.
Marcas: **[V]** comprobado en código o fuente · **[I]** inferido · **[R]** recomendación.

## 1. Lo que he entendido

Una PWA personal, que funcione sin conexión, para estudiar las asignaturas de 3.º del doble grado GEIP de la UIB. Su núcleo es reutilizable: el **contenido** es un paquete de datos validado (lo genera Claude fuera de la web y tú lo revisas) y los **motores** son genéricos: teoría, minijuegos, exámenes, motivación y planificación. `5Regnes` es la referencia visual y funcional, y la primera asignatura que se migra. Estudiar no consume IA ni tiene costes recurrentes. Se aloja en tu servidor detrás de Cloudflare.

## 2. 5Regnes: qué es [V]

- **Stack**: HTML, CSS y JS sin dependencias ni compilación. `build.mjs` convierte `manual.md` en `contingut.js`. Unas 5.000 líneas: `tema-08/app.js` tiene 1.975 y `assets/style.css`, 1.385.
- **Idioma del contenido**: catalán. Solo existe el tema 8 («Els cinc regnes»); los temas 1 a 7 son marcadores vacíos.
- **Encaje académico [I]**: corresponde a la asignatura 22123 *Ciències Experimentals i la seva Didàctica I (Biologia-Química)*, de 3.º, 1.er semestre (plan de estudios GEIP-P, uib.cat). La alternativa es 22022 *Coneixement del Medi Natural* (4.º). Hay que confirmarlo.
- **Vistas (11)**: Teoria, Repàs, Cèl·lula, Comparar, Targetes, Test, Classifica, Clau, Glossari, Notes, Progrés.
- **Juegos y modos**: test de 4 opciones, verdadero/falso (mitos), clasificar organismos, tres juegos sobre el dibujo de la célula (localizar la parte, cómo se llama, qué célula la tiene), simulacro de examen (20 preguntas, 20 min, nota sobre 10, desglose por capítulo), tarjetas con nivel 0-5, clave dicotómica, comparador de reinos y repaso diario.
- **Teoría**: subrayado con notas, glosario en ventana emergente dentro del texto, buscador, punto de control por apartado (marca «aprendido»), lectura en voz alta en catalán, modo repaso que oculta celdas de tablas, ideas clave y versión imprimible.
- **Motivación**: 100 puntos por acierto, hasta 50 por rapidez y bonus por aciertos seguidos (`app.js:28`); ranking local top 10; medallas al 50/70/90 %; racha diaria de repaso; mensajes de racha.
- **Persistencia**: 18 claves de `localStorage` con prefijo `bio:` (`assets/comu.js:3`). Exportar e importar en JSON desde la portada (`index.html:108`).
- **Diseño**: variables CSS en `style.css:9-62` (fondo `#fafafc`, acento lavanda `#5763b6`, 8 colores por capítulo y colores de estado). Modo claro, oscuro y automático. Figtree (texto) y Outfit (títulos), alojadas en local. Radio de 14 px, sombras suaves, barra de pestañas inferior en móvil, objetivos táctiles de 44 px, respeta `prefers-reduced-motion`, estilos de impresión.

### Reutilizable
- Variables de diseño, tipografías, tarjetas, chips, barra inferior, avisos breves, ventana emergente del glosario y barra de subrayado: como base del nuevo sistema de diseño.
- La lógica de cada juego como referencia para el motor genérico: Classifica pasa a «clasificar», los juegos de la célula a «identificar en imagen», Comparar a «comparar conceptos» y Clau a «árbol de decisión».
- Punto de control por apartado, lectura en voz alta, modo repaso de tablas, versión imprimible y exportar/importar.
- Contenido: `manual.md`, `dades.js` (63 preguntas, 31 mitos, organismos, partes de la célula), `termes.js` y `essencial.js`, para convertir al formato nuevo.

### Problemas [V]
1. **No es una plantilla**: para añadir un tema se copia la carpeta entera y se edita `app.js` (README). Los reinos, el SVG de la célula, los nombres de los juegos y la clave dicotómica están escritos en el código (`app.js:26, 641-696, 1427, 1634-1660`).
2. **Datos frágiles**: prefijo global `bio:` (colisiona entre asignaturas), `localStorage` (unos 5 MB, sin sincronización) y preguntas sin identificador estable («la primera opción es la correcta»).
3. **Contenido con HTML incrustado** (`<b>` en `dades.js`): importar contenido generado así permitiría inyectar código. El formato nuevo no debe admitir HTML libre.
4. **Motivación contraria a tus principios**: puntos por rapidez, ranking y bonus por rachas de aciertos premian ir deprisa, no comprender.
5. **Las tarjetas no espacian en el tiempo**: el nivel 0-5 solo ordena, no programa repasos.
6. **Service worker**: primero la red y la caché como reserva; versión subida a mano (`biologia-v37`); la lista de precarga omite `essencial.js` y `termes.js` (`sw.js:2-19` frente a `tema-08/index.html:236-237`). Si no se han abierto antes con conexión, esas partes fallan sin conexión.
7. No hay pruebas automáticas.
8. `5Regnes` tiene un cambio tuyo sin confirmar en `assets/style.css`. No lo toco; lo copiaré tal como esté cuando migremos.

## 3. Contradicciones y tensiones

| # | Tensión | Propuesta [R] |
|---|---|---|
| C1 | «Experiencia y recompensas» en los resultados frente a gamificación mínima y simbólica | Sin números de experiencia. Los resultados muestran conceptos que suben de dominio, el avance de la misión y un reconocimiento simbólico. |
| C2 | Puntos, ranking y rapidez de 5Regnes frente a «sin estrés y sin experiencia ilimitada» | Retirarlos. El contrarreloj sigue siendo opcional y solo compara con tu mejor marca. |
| C3 | Rachas diarias frente a descanso sin estrés | Racha semanal: un objetivo de N días por semana, con tus días de descanso y una protección. |
| C4 | «v1 con todo» frente a fases pequeñas | Compatible: v1 = suma de fases, cada una usable. Hay que ser realista: es un trabajo de semanas o meses, y el semestre 1 ya está en curso. |
| C5 | Más frecuencia para lo poco dominado y memoria a largo plazo, frente a «consultar antes la repetición espaciada compleja» | Hay que decidirlo (ver preguntas): FSRS (`ts-fsrs`, licencia MIT) o Leitner. |
| C6 | «Explicar, responder dudas y corregir con Claude» frente a una web sin IA ni costes | Explicaciones y ejemplos generados de antemano para cada concepto; una **cola de dudas** que se exporta a Claude Code (tu suscripción) y cuya respuesta se reimporta; corrección con rúbrica y autoevaluación. |
| C7 | Importar PDF, Word e imágenes «desde la web» frente a que la transformación la haga Claude fuera | La web guarda los originales y genera un «paquete de encargo». Claude Code lo procesa y la web importa y valida el resultado. Hacer reconocimiento de texto en el navegador es pesado y no lo propongo. |
| C8 | Modo invitado y sin cuenta frente a datos privados, apuntes con derechos y edición protegida | Si la web es accesible en Internet, cualquiera es «invitado». Propuesta: Cloudflare Access (gratis) delante de la edición, la sincronización o toda la web. |
| C9 | Contenido en catalán (5Regnes, UIB) frente al documento y la conversación en castellano | Decidir el idioma de la interfaz y el del contenido. |
| C10 | La skill de seguridad de Cloudflare es obligatoria, pero **no existe** en `~/.claude/skills` ni en los agentes (búsqueda hecha) | Usar `arquitecto-seguridad`, el agente `web-security-auditor` y la documentación oficial de Cloudflare, o me indicas dónde está. |

## 4. Propuestas pedagógicas y funcionales (pendientes de aprobación)

Con evidencia alta (Dunlosky 2013): **práctica de recuperación** y **práctica espaciada**. Moderada: intercalado, elaboración y autoexplicación.
- La teoría alterna lectura y recuperación: cada apartado termina con 1-2 preguntas (amplía el punto de control de 5Regnes).
- **Dominio por concepto** = aciertos recientes ponderados por dificultad y tiempo transcurrido. Leer no suma dominio; solo suma progreso.
- Sesiones intercaladas opcionales (mezclan temas o asignaturas).
- Minijuegos nuevos propuestos (no se implementan sin tu visto bueno): **seguridad antes de responder** (alimenta la detección de puntos débiles), **pregunta de dos niveles** (respuesta y porqué), **completar huecos**, **«explícalo a un niño de 8 años»** con rúbrica (muy adecuado para Magisterio), **ordenar los pasos de una secuencia didáctica** y **predice-observa-explica** (ciencias).
- Todo minijuego con temporizador pasa a ser opcional; sin límite de tiempo por defecto.

## 5. Arquitectura propuesta [R]

**Una SPA estática (PWA) + una API de sincronización pequeña.** Sin microservicios.

| Pieza | Recomendación | Alternativas |
|---|---|---|
| Interfaz | Preact + TypeScript + Vite (unos 4 kB; el ecosistema de React a mano, y el modelo local lo domina) | Svelte 5 (muy bueno con animaciones, pero su sintaxis nueva confunde al modelo local) · TS sin framework con web components (como 5Regnes, mucho más código propio) |
| Estilos | CSS con variables, heredando los tokens de 5Regnes | Tailwind (añade dependencia y no aporta mucho aquí) |
| Datos locales | IndexedDB con Dexie | `idb` (más bajo nivel) |
| Validación de contenido | Zod con un esquema versionado del paquete | JSON Schema y Ajv |
| Teoría | Markdown con bloques propios (`:::concepto`, `:::error-frecuente`, `:::ejemplo-aula`, `:::desplegable`), sin HTML libre y saneado | — |
| PWA | `vite-plugin-pwa` (Workbox): precarga generada y aviso de actualización | Service worker escrito a mano (como 5Regnes) |
| Sincronización | Registro de eventos de solo añadir: cada evento lleva un UUID, de modo que repetirlo no duplica. El estado se calcula a partir de los eventos. Notas y ediciones: gana la última escritura por campo, con historial. | CRDT (Yjs/Automerge): innecesario para un usuario |
| Servidor | Hono (TS) + SQLite en tu servidor, expuesto con **Cloudflare Tunnel** (sin abrir puertos) | Cloudflare Workers + D1: capa gratuita de 100 000 peticiones/día; desde el 1-9-2026 se aplican los límites de D1 |
| Identidad sin cuenta | El primer dispositivo crea un «espacio» con un secreto largo; los demás se vinculan con QR o código. Cifrado en el cliente opcional. | Cuenta con correo (Cloudflare Access o código por correo) |
| Copias | Copia diaria de SQLite en el servidor con rotación + exportación local JSON + restauración probada | — |
| Pruebas | Vitest (lógica de motores y validador) + Playwright (recorridos, sin conexión, 320/390/1280/1920) | — |

Módulos lógicos: `contenido` (esquema, validador, importador) · `teoria` · `juegos` (motor + un archivo por tipo) · `examenes` · `estudio` (modos, dominio, cola) · `motivacion` · `plan` · `datos` (Dexie, eventos, sincronización) · `ui` (sistema de diseño).

**Modelo de contenido**: grado → curso → semestre → asignatura → bloque → tema → subtema → **concepto**. Las actividades son elementos tipados que apuntan a conceptos; un mismo elemento alimenta varios juegos (una definición sirve para tarjeta, relacionar, test y pistas). Cada elemento indica su procedencia: original, ampliación o editado por ti, y su estado: borrador o aprobado.

**Flujo con Claude**: en el proyecto habrá una orden de Claude Code que toma los originales y genera un paquete JSON y un informe de dudas. El validador lo comprueba (estructura, identificadores, coherencia respuesta-teoría, duplicados). La web lo importa, enseña las diferencias y tú apruebas por elementos.

## 6. Diseño (Fase 1, solo direcciones)

1. **Continuidad 5Regnes**: lavanda, Outfit + Figtree y tarjetas suaves; se añade el color de cada asignatura.
2. **Cuaderno académico**: neutros cálidos de papel, títulos con serifa (Newsreader o Fraunces) y texto sin serifa; editorial.
3. **Estilo sistema Apple**: Inter o la fuente del sistema, títulos grandes, mucho aire, materiales translúcidos y color de asignatura muy sutil.

Nombres para explorar: *Brot*, *Llavor*, *Sàvia*, *Repassa*, *Aula Viva*, *Lumen*. Se comprobará que no choquen con marcas.

## 7. Plan por fases (reordenado)

| Fase | Contenido | Se muestra |
|---|---|---|
| 1 | Nombre, identidad, 3 propuestas visuales, paletas, tipografías, prototipos de inicio, asignatura, teoría, juego y resultados; contraste comprobado | Prototipos navegables |
| 2 | Cimientos: repositorio, stack, esquema de contenido y validador, Dexie y eventos, PWA básica, pruebas, CI y base de seguridad | Validador y paquete de ejemplo |
| 3 | **Corte vertical con 5Regnes**: inicio, navegación, asignatura y teoría interactiva con su contenido migrado | 5Regnes usable en la plataforma |
| 4 | Motor de juegos: los 6 de 5Regnes y después los aprobados, uno a uno con su prueba | Cada juego |
| 5 | Modos de estudio, dominio, repaso de errores y repetición espaciada (si se aprueba) | |
| 6 | Exámenes y corrección | |
| 7 | Motivación, planificación y estadísticas | |
| 8 | Gestión académica, documentos, importación y flujo con Claude | Primer paquete de otra asignatura |
| 9 | Sincronización, vinculación de dispositivos y copias | Prueba de 2 dispositivos sin conexión |
| 10 | Seguridad, accesibilidad y rendimiento integrales; staging y **primer despliegue con tu aprobación** | |
| 11 | Resto de asignaturas según llegue el material · documentación final | |

La seguridad, las pruebas y la documentación se trabajan en cada fase.

## 8. Agentes y tokens

- Claude principal: decide, dicta los encargos, revisa los diffs y ejecuta las comprobaciones.
- `claude-local` (qwen3.6-35b, 110k de contexto, sin consola, mediante `delegar.py`): bloques cerrados de 3 archivos como máximo, con el cambio dictado.
- Agentes Sonnet: investigación y búsqueda amplia. `tests-y-logs`: ejecutar pruebas.
- `claude-pc`: 32k de contexto. Solo para tareas de un archivo; aún no sé qué aporta frente al local (pregunta abajo).

Aprendido hoy (pendiente de tu permiso para tocar la skill):
- `delegar.py --solo-leer` añade «resume en 5 líneas»: el informe del modelo se pierde. Arreglo aplicado en esta ocasión: el informe se escribe en un archivo y se autoriza con `--tocar`.
- El modelo local contestó en catalán a pesar de la instrucción.

## 9. Decisiones aprobadas (30-11-2026, usuario)
- Interfaz en castellano; cada asignatura en el idioma de sus apuntes (5Regnes en catalán).
- 5Regnes se ubica en 22123 *Ciències Experimentals i la seva Didàctica I (Biologia-Química)*, 3.º, 1.er semestre.
- Un único usuario, **sin registro ni paso de entrada** (ni correo, ni QR, ni contraseña): se abre y se usa.
- Un único espacio de datos: todo dispositivo se sincroniza solo con el servidor. Riesgo aceptado: quien tenga el enlace ve el contenido y podría alterar datos. Mitigaciones: noindex, Turnstile invisible y límite de peticiones en escrituras, registro de eventos sin borrado real, copias diarias con restauración.
- Interfaz: Preact + TypeScript + Vite. Servidor: API pequeña con SQLite en el servidor propio, expuesta con Cloudflare Tunnel.
- Repaso: FSRS (`ts-fsrs`). Resultados de los juegos sin experiencia: dominio, misiones y reconocimiento simbólico.
- Racha semanal: objetivo de N días por semana, con días de descanso y 1 protección al mes.
- Exámenes por defecto: aprobado con 5; en el test cada error resta 1/(opciones-1); configurable por asignatura.
- Respuestas abiertas: rúbrica con autoevaluación + pistas por palabras clave (nunca ponen nota).
- Navegación: en móvil, 5 pestañas (Inicio, Estudiar, Juegos, Exámenes, Apuntes), con Repaso de errores destacado en Inicio y Estudiar; en tablet y ordenador, los 6 en barra lateral.
- Minijuego nuevo aprobado: «Explícalo a un niño». Rechazados por ahora: seguridad previa, completar huecos, dos niveles.
- IA: explicaciones sencillas y ejemplos generados de antemano + botón «copiar pregunta lista» para claude.ai. Sin cola de dudas.
- Seguridad: arquitecto-seguridad + web-security-auditor + documentación de Cloudflare (no existe una skill de Cloudflare).
- Ritmo: plan por fases sin prisas.

## 10. Pendiente
- Papel de `claude-pc`.
- Fase 1: nombre, logotipo, paleta, tipografías y prototipos.

## 11. Servidor (comprobado por SSH en modo lectura, 30-11-2026)
- Contenedor Debian 12 en TrueNAS: x86_64, 4 núcleos, 6 GB de RAM, 240 GB libres. Acceso con `ssh -p 2223 jowy@192.168.86.150` y llave (sin contraseña). `sudo` pide contraseña.
- nginx + túnel de Cloudflare «casa» (servicio `cloudflared`, gestionado desde Zero Trust) → `localhost:80`. Dominio `joelarnaud.com` en Cloudflare.
- Convenciones (`/srv/README.md`): web en `/srv/web/<nombre>` (clon git compilado allí), `/etc/nginx/conf.d/<nombre>.conf`, `web-<nombre>.service` para servidores Node, secretos en `/etc/apps/<nombre>.env`, despliegue con `sudo deploy-web <nombre>`.
- Node 26 LTS disponible (incluye `node:sqlite`). No hay docker ni la orden `sqlite3`.
- Encaje [R]: PWA estática servida por nginx + API Hono con `node:sqlite` como `web-<nombre>.service`. Producción en un subdominio y pruebas en otro. Copias: archivo SQLite rotado; queda por ver si hay instantáneas de TrueNAS.
- (30-11) Tema de 5Regnes = **Tema 4 «Els grans grups d'organismes»** de 22123 (no el 8). Fuente de la teoría: **solo el T4** (`fuentes/22123/T4_…_CA.md`, ceñido a los apuntes). Lo que 5Regnes añadía fuera del T4 se descarta; sus actividades se recolocan en los apartados del T4 y las que no encajan quedan en borrador (no se usan).
