# Nakkash: tomas y cortes de referencia

Ideas de movimiento para recrear en HyperFrames. **Nakkash no está instalado** y estos archivos no se pueden renderizar aquí: se leen para copiar la idea, los tiempos y las curvas.

- Origen: https://github.com/lefinehq/nakkash, versión `72ce5ea` (copiado el 2026-12-31).
- Licencias: `tomas\` Apache 2.0, `cortes\` MIT. Cada carpeta conserva su `LICENSE.txt`; no borrarlo.
- Las guías originales, en inglés, son los archivos `*-original.md`.
- Windows: sus autores lo tienen planeado, sin fecha (https://github.com/lefinehq/nakkash/issues/585).

## Cómo usarlas
1. Elegir por **lo que se debe entender**, no por lo vistoso. Como máximo 2 o 3 tomas por video.
2. Abrir el JSON y leer `labels` (momentos clave) y `anim` (valores, tiempos y curvas). `44f` es el cuadro 44 a 60 cuadros por segundo: 44 / 60 = 0,73 s.
3. Recrear el movimiento en la escena del video, en función de `t`, con la voz como guía de los tiempos.
4. Recomponer para vertical: los originales son de 1920x1080.

**Mandan las reglas del `CLAUDE.md` del proyecto:** colores, tipografías, zonas libres de texto y moderación de efectos y sonidos. En CERO ANESTESIA el texto solo entra y sale con fundido, así que los movimientos de letras (`retype`, `word-slot`, `title-to-label`, `letter-window`, `read-along`) no van ahí salvo que el usuario lo pida. Los nombres y cifras de los JSON son inventados: nunca usarlos.

## Tomas (`tomas\`)

| Archivo | Lo que dice | Sirve para |
|---|---|---|
| `crane-rise` | esto es parte de algo grande | abrir en un detalle y subir hasta ver el conjunto |
| `snap-zoom` | mira aquí, ahora | destacar un dato entre muchos; una vez por video |
| `tilt-up` | el plan se pone de pie | calendario o documento que se levanta |
| `side-glide` | hay mucho, y está este | recorrer una colección o archivo |
| `layers-apart` | de esto está hecho | separar algo en capas; máximo cuatro |
| `cursor-tour` | tres pasos, un resultado | demostrar una página o app |
| `rows-land` | todo está en su lugar | listas y requisitos |
| `thumb-slide` | una decisión cambia el resultado | comparar dos opciones |
| `filter-to-one` | encuentra el único | búsqueda o descarte |
| `theme-sweep` | lo mismo, con otra luz | día y noche, dos versiones |
| `row-to-card` | la lista se vuelve plan | pasar de datos a acción |
| `before-after` | mira la diferencia | antes y después; alinear bien ambas imágenes |
| `word-slot` | sirve para todo esto | palabra que va cambiando en una frase |
| `retype` | una promesa vaga se vuelve exacta | corregir una frase |
| `title-to-label` | esto hay dentro | abrir un capítulo |
| `read-along` | escucha cada palabra | texto al ritmo de la voz |
| `letter-window` | el nombre contiene un mundo | entrar por una letra |
| `card-fan` | hay muchos, uno es el tuyo | abanico de fotos o casos |
| `tape-stop` | se detiene en tu número | una sola cifra importante |
| `strip-away` | todo era para esto | quitar lo demás y dejar lo esencial |
| `gather` | todo esto es una sola cosa | reunir elementos en una idea |
| `lockup` | quién lo hizo | cierre con logo (no en CERO ANESTESIA, que va sin logo) |

## Cortes (`cortes\`)

Antes de usar uno, probar un corte simple: muchas veces es lo mejor.

| Archivo | Cuándo | Cómo funciona | Movimiento |
|---|---|---|---|
| `resolution-cut` | dos vistas muestran lo mismo | se pixela, cambia la imagen en el punto más grueso y vuelve la nitidez | 0,70 a 1,03 s |
| `advancing-matte` | una acción crece hasta ser la escena | la imagen nueva avanza por bloques sobre la anterior | 0,57 a 1,00 s |
| `open-a-seam` | la frase habla de esto | las palabras se separan y entre ellas se abre la imagen | 0,53 a 1,27 s |
| `moving-bands` | cambiaron muchos valores a la vez | las filas salen y entran; la elegida sale primero | 0,60 a 1,13 s |
| `shape-transfer` | es la misma cosa, usada otra vez | una silueta se transforma en otra mientras viaja en curva | 0,70 a 1,23 s |
| `focus` | importa esta parte de la frase | leve corrimiento y desenfoque que se aclara | 0,67 a 0,85 s |
| `passing-pictures` | hay mucho para elegir | dos filas de imágenes pasan y el corte cae en la que se mira | 0 a 1,00 s |
| `light-on-contact` | un gesto pequeño tiene efecto | una luz se expande desde el punto de contacto | 0,57 a 1,13 s |

Los tiempos están medidos dentro de cada escena original, no del video.

## Ideas de ritmo que vale la pena recordar
- Cada corte entrega algo al siguiente: el lugar, la forma, el color o la dirección de lo que se mira.
- Recorrer casi toda la distancia en 0,07 a 0,13 s y asentarse en los 0,13 a 0,27 s siguientes. Es para golpes breves; nuestras cámaras suelen ser más suaves.
- Mientras se lee una línea, lo demás puede moverse, pero la línea no.
- Después de un movimiento grande, uno pequeño y exacto; después de una carrera, una pausa limpia.
- Al reunir elementos, primero aparece el contenedor vacío y luego entran uno a uno, sin cruzarse.
