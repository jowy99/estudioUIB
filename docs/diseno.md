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
| `--bg` | #f2f2f6 | #111219 (con un halo suave del acento arriba) |
| `--surface` | #ffffff | #1c1d26 |
| `--surface-2` | #ebebf1 | #282a36 |
| `--fg` | #1d1e29 | #eeeef5 |
| `--muted` | #5f6175 | #a9abbd |
| `--line` | #dcdce4 | #323444 |
| `--accent` | #5763b6 | #a4aef7 |
| `--accent-soft` | #e6e9fb | #2c3160 |
| `--on-accent` | #ffffff | #111219 |
| `--ok` | #2f7a3a | #86cc90 |
| `--tint` | 10 % | 18 % |

- **Color de asignatura**: `--c` (claro) y `--cd` (oscuro); `--cx` es el activo. El fondo teñido es `color-mix(in srgb, var(--cx) var(--tint), var(--surface))`. Para cumplir 4,5:1, cada color nuevo debe comprobarse sobre blanco, sobre su tinte y sobre `--surface` en oscuro.
- **Radios**: 22 px en tarjetas, 14 px en piezas medianas, 10 px en pequeñas y 999 px en botones y chips.
- **Espaciado**: 4, 8, 12, 16, 24, 32 y 48 px.
- **Sombra**: en claro, `0 1px 2px` + `0 8px 24px`, muy suave. En oscuro, luz superior de 1 px, un borde blanco al 4 % y una sombra negra al 35 %. Las tarjetas de color usan un degradado diagonal del 24 % al 7 % del color de la asignatura.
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
