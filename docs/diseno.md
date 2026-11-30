# Dirección visual aprobada (fase 1, 30-11-2026)

Referencia viva: `prototipos/fase1/inicio-v2.html`. La carpeta `prototipos/` no se versiona: cuando exista el código real, estos tokens pasarán a su hoja de estilos y este documento enlazará allí.

## Concepto
Mezcla de las tres direcciones exploradas:
- la letra y el acento lavanda de 5Regnes;
- tarjetas blancas sobre fondo gris, sin bordes y con esquinas muy redondeadas, al estilo de las apps de Apple;
- asignaturas teñidas con su color.

El estudio va en primer plano y lo urgente se lee de un vistazo. No es infantil.

## Tokens (claro / oscuro)
| Token | Claro | Oscuro |
|---|---|---|
| `--bg` | #f2f2f6 | #0e1117 |
| `--surface` | #ffffff | #171b23 |
| `--surface-2` | #ebebf1 | #222833 |
| `--fg` | #1d1e29 | #ecf0f6 |
| `--muted` | #5f6175 | #9ea7b7 |
| `--line` | #dcdce4 | #2a313e |
| `--accent` | #5763b6 | #a9b3ff |
| `--accent-soft` | #e6e9fb | #283058 |
| `--on-accent` | #ffffff | #0e1117 |
| `--ok` | #2f7a3a | #86cc90 |
| `--tint` | 10 % | 14 % |

- **Color de asignatura**: `--c` (claro) y `--cd` (oscuro); `--cx` es el activo. El fondo teñido es `color-mix(in srgb, var(--cx) var(--tint), var(--surface))`. Para cumplir 4,5:1, cada color nuevo debe comprobarse sobre blanco, sobre su tinte y sobre `--surface` en oscuro.
- **Radios**: 22 px en tarjetas, 14 px en piezas medianas, 10 px en pequeñas y 999 px en botones y chips.
- **Espaciado**: 4, 8, 12, 16, 24, 32 y 48 px.
- **Sombra**: en claro, `0 1px 2px` + `0 8px 24px`, muy suave. En oscuro, luz superior de 1 px (blanco al 4,5 %) y una sombra negra al 28 %; las tarjetas de color, con un tinte plano.
- **Iconos**: duotono (trazo + relleno al 22 % y 40 %) en la interfaz, las asignaturas y los temas.
- **PENDIENTE (usuario, 30-11)**: el modo oscuro y el estilo de los iconos no le convencen del todo; se revisan más adelante.
- **Decoración de temas**: dibujo lineal representativo del tema en la esquina superior derecha (104 px, opacidad del 11-26 %), que gira un poco al pasar el ratón.
- **Letra**: Outfit 700 para títulos y cifras grandes; Figtree 400, 600 y 700 para el texto. Tamaño base de 16 px y nada por debajo de 12 px.
- **Movimiento**: 160 ms `cubic-bezier(.2,.7,.3,1)`. Las tarjetas suben 2 px al pasar el ratón. Con `prefers-reduced-motion`, sin transiciones.

## Navegación
- **Desde 1000 px**: barra superior fija y translúcida. Logotipo a la izquierda, píldora centrada con 6 apartados (icono + nombre; Errores con su contador) y botón de tema a la derecha.
- **Por debajo de 1000 px**: cabecera con logotipo y tema, y barra inferior translúcida con 5 pestañas (Inicio, Estudiar, Juegos, Exámenes, Apuntes). «Errores» aparece destacado en Inicio.

## Componentes base
- **Botón principal**: píldora de 48 px de alto con el acento.
- **Chip**: 44 px, sobre `--surface-2`.
- **Botón de icono**: círculo de 44 px.
- **Tarjeta**: `--surface`, radio de 22 px y 16-24 px de relleno.
- **Medidor**: 6-8 px de alto, relleno con el color de la asignatura y `role="progressbar"`.
- **Monograma o icono de asignatura**: cuadrado redondeado de 44 px con el color de la asignatura.
- **Estado vacío**: siempre con una acción («Sin apuntes todavía · Añadir»).
- **Foco**: contorno de 2 px con el acento y 3 px de separación.

## Reglas de experiencia de uso
- Un solo punto principal desde el que ponerse a estudiar en cada pantalla.
- Los botones dicen lo que consiguen («Continuar el tema», «Repasarlas»).
- Progreso (lo recorrido) y dominio (lo que sabes) siempre por separado.
- Los nombres de las asignaturas y temas van en su idioma original; la interfaz, en castellano.
