# brot

![Logo de brot](public/favicon.svg)

Aplicación web de estudio orientada al Grado de Educación Primaria de la Universitat de les Illes Balears (UIB). Reúne apuntes, práctica con juegos, repasos y simulacros, con el progreso guardado en el navegador y sincronización opcional con un servidor propio.

La interfaz está en castellano y conserva el idioma original del material de estudio.

## Funcionalidades

- **Estudio organizado:** asignaturas, temas, subtemas y apartados, con seguimiento de lectura, reanudación, esquemas y mapas conceptuales. El avance de lectura y el dominio de conceptos se muestran por separado.
- **Teoría en dos registros:** cada apartado puede leerse en **Coloquial** (más cercano, con ejemplos) o **Técnico** (texto original). El interruptor está bajo el título del apartado y en la barra de lectura, y se recuerda. Si un apartado no tiene versión coloquial se muestra la técnica con un aviso. En «¿Por qué?» el coloquial avisa y ofrece «Verlo en técnico». Hoy el coloquial cubre el T4 completo.
- **Apuntes personales:** notas y subrayados por apartado, glosario contextual, tarjetas y recopilación en «Mi resumen», que puede imprimirse o guardarse como PDF desde el navegador.
- **Búsqueda global:** encuentra conceptos, texto de teoría y preguntas. Se abre desde el buscador, con `Ctrl/Cmd + K` o con `/`.
- **Práctica:** test, verdadero/falso, contrarreloj de 60 segundos, completar huecos, relacionar conceptos, clasificar, explicar con autoevaluación, dibujo mudo y reconocimiento de partes en diagramas. La disponibilidad depende del contenido cargado.
- **Repaso espaciado:** utiliza FSRS para priorizar preguntas pendientes y combinar repasos con preguntas nuevas. Las sesiones de 5, 10 o 15 minutos son estimaciones de duración basadas en el número de preguntas.
- **Preparación de exámenes:** práctica y simulacros con selección de temas, corrección al finalizar, nota sobre 10, penalización y revisión de errores. Incluye fechas de examen, planificación de lectura y sugerencias de simulacros.
- **Seguimiento semanal:** tiempo de estudio, días de actividad, apartados leídos, preguntas, aciertos y conceptos dominados, con objetivo semanal y días de descanso configurables.
- **Uso en distintos dispositivos:** interfaz adaptable, tema claro y oscuro, PWA instalable y funcionamiento sin conexión tras cargar la versión compilada. La API permite compartir progreso entre dispositivos mediante una clave.
- **Preguntas para Claude:** prepara texto con el contexto de la teoría o de una respuesta para copiarlo y pegarlo manualmente en Claude. Esta función no llama a una API de IA ni necesita una clave de Claude.

## Contenido incluido

El paquete disponible corresponde a **Ciències Experimentals i la seva Didàctica I (Biologia-Química)**, código `22123`, identificador `ce1`, de tercero de Educación Primaria.

| Elemento | Contenido |
| --- | --- |
| Idioma | Catalán |
| Tema | T4 · Els grans grups d'organismes |
| Organización | 8 subtemas y 46 apartados |
| Glosario | 144 conceptos |
| Actividades | 95 en el paquete: 91 con estado `aprobado` y 4 en borrador |
| Actividades aprobadas | 61 test, 29 verdadero/falso y 1 clasificación |
| Diagramas | 6: células animal, vegetal y procariota, flor, transporte de savia y fotosíntesis, y seta |

La fuente Markdown está en [fuentes/22123/T4_Els_grans_grups_d_organismes_CA.md](fuentes/22123/T4_Els_grans_grups_d_organismes_CA.md) y el paquete en [contenido/22123-ciencies-experimentals-1/paquete.json](contenido/22123-ciencies-experimentals-1/paquete.json).

El catálogo enumera otras cinco asignaturas, todavía sin apuntes incluidos. El material actual cubre ese tema de la asignatura. El juego «Ordena» está implementado, pero este paquete no contiene actividades de ordenación.

## Tecnología

| Parte | Tecnologías |
| --- | --- |
| Interfaz y compilación | Preact, TypeScript y Vite |
| Datos locales | IndexedDB mediante Dexie |
| Repaso espaciado | `ts-fsrs` |
| Validación de contenido | Zod y comprobaciones de referencias propias |
| PWA y caché | `vite-plugin-pwa` y Workbox |
| API de sincronización | Node.js con `node:http` y SQLite mediante `node:sqlite` |
| Pruebas | Vitest, `fake-indexeddb` y Playwright |

Las dependencias y los comandos están definidos en [package.json](package.json), con resolución fijada en [pnpm-lock.yaml](pnpm-lock.yaml).

## Requisitos e instalación

- Git para clonar el repositorio.
- **Node.js 24 o superior**, según `engines.node`.
- **pnpm 10.33.0**, según `packageManager`.
- Un navegador con IndexedDB; para la PWA, soporte de service workers.

Ejecuta desde la raíz del proyecto:

```bash
git clone https://github.com/jowy99/estudioUIB.git
cd estudioUIB
pnpm install --frozen-lockfile
pnpm dev
```

Abre la dirección que indique Vite en la terminal. La aplicación puede utilizarse con almacenamiento local; la API se configura por separado para sincronizar.

Para generar y consultar la versión compilada:

```bash
pnpm build
pnpm preview
```

`pnpm build` valida el contenido, comprueba los tipos y genera `dist/`. El service worker se registra en la versión compilada. Para probar instalación y uso sin conexión, sirve esa versión en un contexto seguro, como HTTPS o `localhost`, y ábrela primero con conexión.

## Primer uso

1. En **Estudiar**, abre la asignatura con contenido y el tema T4. Lee sus apartados o consulta el esquema y el mapa conceptual.
2. Usa **Juegos** para practicar y **Errores** para volver a las preguntas falladas. Los repasos también están disponibles en las rutas `/repaso/5`, `/repaso/10` y `/repaso/15`.
3. En **Exámenes**, configura fechas y prepara prácticas o simulacros. Consulta **Tu semana** para revisar la actividad y ajustar el objetivo de estudio y los descansos.
4. En **Apuntes**, consulta el glosario, las tarjetas y el resumen de notas y subrayados. En **Ajustes**, gestiona la clave de sincronización, las copias y las sugerencias de simulacros.

## Sincronización y configuración

### API local opcional

En una segunda terminal, desde la raíz del proyecto, define una clave propia de al menos 16 caracteres:

```bash
BROT_CLAVE='<clave-propia-de-al-menos-16-caracteres>' node server/api.ts
```

El servidor escucha por defecto en `127.0.0.1:8787`. En desarrollo, Vite redirige `/api` a esa dirección, según [vite.config.ts](vite.config.ts). Si cambias `PORT`, actualiza también ese destino.

Abre **Ajustes → Sincronización**, introduce la misma clave y pulsa **Guardar clave**. Repite la configuración en los dispositivos que deban compartir ese espacio de progreso. La clave se guarda en el almacenamiento local de cada navegador.

El servidor lee variables del entorno del proceso. No carga automáticamente un archivo `.env`.

### Variables del servidor

| Variable | Configuración |
| --- | --- |
| `PORT` | Puerto de escucha. Predeterminado: `8787`; la dirección de escucha es `127.0.0.1`. |
| `BROT_CLAVE` | Clave de al menos 16 caracteres para un único espacio. Obligatoria si no se utiliza `BROT_CLAVES`. |
| `BROT_DB` | Archivo SQLite del modo individual. Predeterminado: `brot.sqlite`, relativo al directorio de ejecución. |
| `BROT_COPIAS` | Carpeta de copias SQLite del modo individual. Opcional; sin ella no se programan estas copias. |
| `BROT_CLAVES` | Varios espacios separados, con formato `nombre:clave,nombre:clave`. Tiene prioridad sobre el modo individual. |
| `BROT_DATOS` | Carpeta del modo de varios espacios. Predeterminado: `datos`. Cada persona tiene `<nombre>/brot.sqlite` y `<nombre>/copias/`. |
| `TURNSTILE_SECRET` | Activa la verificación Turnstile en las escrituras. La integración del cliente está pendiente: dejar sin definir con el cliente actual. |

Para varios espacios, los nombres deben ser únicos, tener entre 1 y 32 caracteres y contener solo minúsculas, números o guiones. Las claves también deben ser únicas y tener al menos 16 caracteres. Por ejemplo, sustituyendo ambos marcadores por claves propias:

```bash
BROT_CLAVES='persona1:<clave-1-de-al-menos-16-caracteres>,persona2:<clave-2-de-al-menos-16-caracteres>' \
BROT_DATOS='./datos' \
node server/api.ts
```

La implementación está en [server/api.ts](server/api.ts). Los archivos de datos que genera no están excluidos por el `.gitignore` actual; mantenlos fuera de los commits.

### Datos compartidos y copias

La sincronización envía los eventos de lectura, respuestas, notas, subrayados, marcas y sesiones; también admite los ajustes de fechas de examen, objetivo semanal y días de descanso. Los eventos se identifican para evitar duplicados y, para los ajustes admitidos, prevalece la modificación más reciente.

Se intenta sincronizar al iniciar, después de los cambios, cada cinco minutos, al recuperar la conexión y al volver a la pestaña. **Ver el progreso de otra persona** utiliza una base local separada y omite las subidas desde esa sesión del cliente.

Desde **Ajustes** puedes descargar una copia JSON de eventos y ajustes y restaurarla fusionando los registros con los existentes. Esta copia no incluye los paquetes de contenido ni las claves guardadas en el navegador.

En el servidor, las copias SQLite se comprueban al arrancar y cada seis horas cuando están configuradas: se crea como máximo una por fecha y se conservan hasta 30 archivos.

### Limitaciones actuales

- **Ajustes de simulacros:** el cliente pone `simulacros` en la cola de sincronización, pero la API actual rechaza ese ajuste. Modificarlo puede dejar pendiente el lote de ajustes e impedir la descarga de cambios en esa sincronización, aunque los eventos anteriores hayan podido subir.
- **Restauración de copias:** la importación JSON incorpora datos locales, pero no los añade a la cola de subida. La restauración no garantiza su envío automático a otros dispositivos.
- **Turnstile:** definir `TURNSTILE_SECRET` bloquea las escrituras del cliente actual, que todavía no envía el token requerido.

## Contenido y desarrollo

El formato de los paquetes se define en [src/contenido/esquema.ts](src/contenido/esquema.ts). Las comprobaciones de [src/contenido/validar.ts](src/contenido/validar.ts) revisan estructura, identificadores, referencias y enlaces entre conceptos.

Para validar todos los paquetes o uno concreto:

```bash
pnpm validar
pnpm validar contenido/22123-ciencies-experimentals-1/paquete.json
```

Para incorporar otra asignatura, prepara su `paquete.json` conforme al esquema y añade su importación a `INCLUIDOS` en [src/datos/useDatos.ts](src/datos/useDatos.ts). Los SVG se descubren en `contenido/*/diagramas/*.svg` mediante [src/ui/svgs.ts](src/ui/svgs.ts). Comprueba que los archivos referenciados existan: validar el paquete no comprueba su presencia física.

El importador [scripts/importar-md.ts](scripts/importar-md.ts) transforma Markdown siguiendo las convenciones de la fuente incluida e imprime una estructura parcial con `tema`, `conceptos` y `fuentes`. El script [scripts/construir-22123.ts](scripts/construir-22123.ts) reconstruye y sobrescribe el paquete específico de 22123 usando esa fuente, las actividades existentes y los diagramas. Estos procesos son herramientas de edición de contenido y no forman parte de la instalación normal.

### Comandos disponibles

Todos se ejecutan desde la raíz:

| Comando | Función |
| --- | --- |
| `pnpm dev` | Servidor de desarrollo Vite. |
| `pnpm validar` | Validación de los paquetes de contenido. |
| `pnpm typecheck` | Comprobación estática de TypeScript. |
| `pnpm test` | Pruebas con Vitest. |
| `pnpm build` | Validación, comprobación de tipos y compilación a `dist/`. |
| `pnpm preview` | Consulta local de la compilación. |
| `pnpm e2e` | Pruebas de interfaz y recorridos con Playwright. |

Las pruebas unitarias cubren lógica de estudio, contenido, datos y API. Playwright necesita sus navegadores disponibles en el entorno y arranca su propia compilación y vista previa en `127.0.0.1:4180`. Su configuración comprueba siete anchos de pantalla y temas claro y oscuro; bloquea los service workers, por lo que estos E2E no verifican el funcionamiento sin conexión.

## Estructura

```text
contenido/          Paquetes JSON y diagramas SVG
fuentes/            Material Markdown de origen
src/
  contenido/        Esquema, validación y utilidades de contenido
  datos/            IndexedDB, eventos, copias, sesiones y sincronización
  estudio/          Juegos, repaso, planificación y seguimiento
  pantallas/        Pantallas de la aplicación
  ui/               Componentes y estilos compartidos
  app.tsx           Composición de la aplicación
  router.ts         Rutas y navegación
server/             API SQLite y sus pruebas
scripts/            Importación, construcción y validación de contenido
e2e/                Pruebas de interfaz con Playwright
public/             Iconos, fuentes y recursos estáticos
docs/               Diseño, definición inicial y despliegue
.github/workflows/  Comprobación y despliegue automatizados
```

## Despliegue

La web compilada se publica desde `dist/`. El alojamiento debe resolver las rutas de la aplicación hacia `index.html` y, si se utiliza sincronización, enviar `/api/` al proceso Node de [server/api.ts](server/api.ts).

El despliegue del servidor existente se documenta en [docs/despliegue.md](docs/despliegue.md): utiliza nginx, systemd y un runner propio con la etiqueta `brot`. Depende del script externo `/usr/local/bin/deploy-web`, que no está incluido en este repositorio.

Los flujos versionados funcionan así:

- [Comprobar](.github/workflows/comprobar.yml): tipos, pruebas, compilación y pruebas de interfaz (Playwright, Chromium) en subidas a `desarrollo` y `main`, y en pull requests dirigidas a `desarrollo` o `main`.
- [Desplegar](.github/workflows/desplegar.yml): despliegue con subidas a `main` o ejecución manual, mediante el runner propio.

La rama predeterminada es `main`, que es la que despliega. El trabajo se integra en `desarrollo` y de ahí pasa a `main` mediante pull request.

## Licencia

El código se distribuye bajo licencia MIT (ver [LICENSE](LICENSE)). La licencia **no cubre** los materiales de estudio de `contenido/` y `fuentes/`, que proceden de la UIB y conservan los derechos de sus autores.
