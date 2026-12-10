# Sistema de diseño de Finti

Fuente única: `fuente/estilos/00-tokens.css`. Este documento explica cuándo usar cada token. Las pruebas (`npm test`)
corren `herramientas/diseno.py --revisar`, que falla si aparece un `font-size` o un `border-radius` en px sin token.

## Identidad

- **Noche:** base negra, superficies apenas más claras con un filo de luz arriba, y el azul fuerte de Finti para lo que
  se toca. El modo claro existe y usa los mismos tokens.
- **Una sola letra:** Plus Jakarta Sans (`--font-body` y `--font-display`). Las cifras usan números tabulares.
- **El sello:** la marca vive en el ícono, la pantalla de carga, los logros y la tarjeta "Hoy puedes gastar". No se
  repite como decoración en cada tarjeta.

## Color

Los pone el tema en tiempo de ejecución (`fuente/logica/10-tema.js`), así que nunca se escriben a mano en una pantalla nueva:

| Token | Uso |
|---|---|
| `--bg`, `--surface` | Fondo de la app y de las tarjetas |
| `--ink`, `--muted` | Texto principal y secundario (contraste AA sobre `--surface`) |
| `--line` | Bordes y divisiones |
| `--accent`, `--accent-soft`, `--on-accent` | Acción principal, su fondo suave y el texto encima |
| `--fuerte` | Azul de marca con contraste 4,6 a 1 con blanco (botones rellenos, banda de Inicio) |
| `--good`, `--warn`, `--bad` (y `-soft`) | Bien, ojo, te pasaste. Siempre con palabra o ícono, nunca solo color |
| `--c` | Color de la categoría, puesto en cada fila o tarjeta |

## Letra

| Token | px | Uso |
|---|---|---|
| `--t-3xs` | 10 | Etiquetas de gráficos y de la barra de abajo |
| `--t-2xs` | 11 | Insignias, fechas en mayúscula |
| `--t-xs` | 12 | Notas, ayudas, etiquetas de campos |
| `--t-sm` | 13 | Texto secundario de tarjetas y listas |
| `--t-md` | 14 | Controles y tablas |
| `--t-base` | 15 | Cuerpo |
| `--t-lg` | 16 | Campos de formulario (en iPhone, 16 evita el acercamiento) |
| `--t-xl` | 18 | Títulos de tarjeta |
| `--t-2xl` | 20 | Títulos de sección |
| `--t-3xl` | 24 | Títulos de pantalla |
| `--t-4xl` – `--t-6xl` | 28 – 40 | Cifras |

## Espacios, radios y elevación

- **Espacios:** `--e-1` (4) a `--e-12` (48), múltiplos de 4. Dentro de una tarjeta, `--e-3` o `--e-4`; entre
  tarjetas, `--e-4` o `--e-5`; entre secciones, `--e-8`.
- **Radios:** `--r-2xs` 4, `--r-xs` 6, `--r-sm` 10 (campos), `--r-md` 14 (botones, filas), `--r-lg` 18 (tarjetas),
  `--r-xl` 22 (paneles y ventanas), `--r-2xl` 28 (hojas que suben), `--r-3xl` 32 (islas flotantes, como la barra de abajo), `--r-full` (píldoras).
- **Elevación:** `--elev-1` paneles, `--elev-2` tarjeta que se levanta al pasar el mouse, `--elev-3` avisos y
  barras flotantes, `--elev-4` ventanas y `--elev-hoja` hojas que suben desde abajo (sombra hacia arriba). En el modo
  claro son sombras; en la noche, un filo de luz arriba y una sombra larga y suave. El foco del teclado usa
  `--anillo-foco`. Una sombra nueva usa uno de estos tokens, no un valor suelto.
- **Colores de estado:** Lo que va bien usa `--good`, lo que se pasó `--bad` y lo que pide atención `--warn`, así
  cambian con el tema. Los fondos suaves se arman con `color-mix(in srgb, var(--warn) 14%, transparent)`.

## Movimiento

`--mov-rapido` (140 ms, al tocar), `--mov-medio` (260 ms, cambios de estado), `--mov-lento` (520 ms, entradas) y las
curvas `--curva-salida`, `--curva-resorte` y `--curva-suave` (en `121-todo-se-siente-vivo.css`). Con "reducir
movimiento" todo queda quieto. Nada que se mueva tapa una cifra ni retrasa un registro.

## Reglas de composición

- **Una cifra protagonista por pantalla.** En Inicio es "Hoy puedes gastar" y debe verse sin bajar en un celular de
  390 × 844.
- **Un aviso a la vez** arriba (`unAviso` en `logica/31-…`): los demás esperan su turno.
- **Listas que se deslizan** (Próximos pagos): se detienen en cada tarjeta y el borde se desvanece para avisar que hay más.
- **Estados:** vacío (la F flotando con una frase amable), cargando (esqueleto con brillo), error (frase con salida),
  éxito (aviso corto o confeti solo en logros).

## Para revisar un cambio visual

```
node pruebas/navegador/servidor.mjs 8890 &
node herramientas/capturas-diseno.cjs http://localhost:8890 /tmp/antes
# … cambios …
node herramientas/capturas-diseno.cjs http://localhost:8890 /tmp/despues
```

Toma cada pestaña y las ventanas principales en celular oscuro, celular claro y computador, con fecha fija.
