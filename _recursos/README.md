# Recursos compartidos para los videos

Piezas reutilizables para cualquier video del proyecto. Se copian a la carpeta `lib/` del video que las use (cada video debe funcionar solo, sin depender de esta carpeta).

Para ver todo junto, abre `demo.html` en el navegador (animado) o `demo.html?t=2.5` (un instante exacto).

## Tabler Icons (`tabler-icons/`)
6.545 íconos de línea de [Tabler Icons](https://tabler.io/icons) 3.52.0, licencia MIT (`LICENSE`): 5.491 de contorno y 1.054 rellenos.

- `tabler-icons.js`: los trazos de todos los íconos (1,5 MB).
- `tabler.js`: ayudantes para dibujarlos.
- `buscar.cjs`: buscador por nombre o etiqueta (en inglés): `node _recursos/tabler-icons/buscar.cjs money`.
- `indice.json`: datos del buscador (categorías y etiquetas). No va en los videos.
- `build.cjs`: regenera los datos desde el paquete npm `@tabler/icons`.

Uso en `world.html`:
```html
<script src="../lib/tabler-icons.js"></script>
<script src="../lib/tabler.js"></script>
```
```js
// En un canvas 2D (centro x, y):
TABLER.draw(ctx, "truck", 540, 900, { size: 160, color: "#fff" });
TABLER.draw(ctx, "heart", 540, 900, { style: "filled", color: "#CA3390", glow: 18 });
// Ícono que se dibuja trazo a trazo (0 a 1), por ejemplo en 0,8 s desde t0:
TABLER.draw(ctx, "chart-bar", 540, 900, { size: 160, draw: (t - t0) / 0.8 });
// Como textura para Three.js:
const tex = new THREE.CanvasTexture(TABLER.canvas("plane", { px: 256, color: "#fff" }));
// En HTML (tarjetas):
el.innerHTML = TABLER.svg("coin", { size: 56, color: "#CA3390" });
```
Grosor del trazo por defecto: 1,75 (de 24). Para íconos chicos en pantalla, súbelo a 2 o 2,25 con `stroke`.

## Magic FX (`magic-ui/magic-fx.js`)
Efectos inspirados en [Magic UI](https://magicui.design) (licencia MIT, `LICENSE-magicui.md`), **rehechos en canvas 2D**. El original es para páginas web en React y anima "en vivo"; aquí cada función dibuja un cuadro y depende solo de `t`, así el render sale exacto y el motion blur funciona. Lo aleatorio sale de una semilla (`seed`).

| Función | Qué hace | Cuándo usarlo |
|---|---|---|
| `borderBeam` | Destello que recorre el borde de una tarjeta | Tarjeta de la cifra principal |
| `shineBorder` | Borde con un brillo que gira | Tarjeta destacada, sin abusar |
| `animatedBeam` | Pulso de luz por una curva entre dos puntos; devuelve el avance 0 a 1 | Flujos: dinero, datos, rutas entre nodos |
| `meteors` | Estrellas fugaces en diagonal | Fondos de apertura |
| `lightRays` | Haces de luz suaves desde arriba | Fondos, escenas solemnes |
| `ripple` | Anillos concéntricos que laten | Alertas, señal, radar, un punto en un mapa |
| `shinyText` | Reflejo que cruza un texto ya visible | Una cifra o titular clave (una vez por video) |
| `marquee` | Cinta en bucle | Titulares, logos, cifras que pasan |
| `sparkles` | Destellos de cuatro puntas | Remate cómico, premio, "brillante" |
| `flickeringGrid` | Grilla de puntos que titilan | Fondo tecnológico tenue |
| `retroGrid` | Suelo de grilla en perspectiva que avanza | Apertura o cierre semifuturista |

Ejemplo:
```js
MFX.borderBeam(ctx, { t, x: 140, y: 600, w: 800, h: 320, r: 12, duration: 4 });
const k = MFX.animatedBeam(ctx, { t, x1: 200, y1: 900, x2: 880, y2: 900, curvature: 120, start: 12.4, duration: 1.8, repeat: false });
MFX.ripple(ctx, { t, x: 540, y: 900, base: 80, step: 40, alpha: MFX.life(t, 20.1, 24.0) });
```
`MFX.life(t, inicio, fin)` da la opacidad con Fade In de 0,35 s y Fade Out de 0,28 s, como pide el estilo. Todos aceptan `alpha`. Los colores por defecto son los de CERO ANESTESIA; para ORBE o el canal de YouTube, pasa `color`, `colorFrom` y `colorTo`.

Con Three.js, dibuja estos efectos en un canvas 2D encima del 3D (o úsalos como `CanvasTexture`).

**Moderación:** como los sonidos, estos efectos se usan pocas veces por video y solo si refuerzan el contenido.
