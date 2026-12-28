# B2B Rental · Leasing operativo (29,6 s, 1080x1920, 60 fps)
Página con reloj único (`window.studio.seek(t)`): 3D en `lib/mundo.js`, vehículos en `lib/vehiculos.js`, textos y subtítulos en `index.html`. Marca: `sistema-de-diseno-b2b-rental.md`.

1. Voz: `python scripts/voz.py <modelos Kokoro> voz.wav` y luego a `assets/voz-cruda.wav` (48 kHz). Los tiempos de los cortes están en `CUT` (`mundo.js`) y los de cada palabra en `L` (`index.html`).
2. Mezcla: `bash scripts/mezcla.sh`.
3. Cuadros: `node scripts/render.cjs <carpeta> <parte> <partes>` (tres procesos en paralelo; se puede cortar y retomar).
4. MP4: `bash scripts/unir.sh <carpeta> salida.mp4`.

| Recurso | Para qué | Licencia |
|---|---|---|
| Poly Haven (cielo `industrial_sunset_puresky`, `studio_small_09`, asfalto, concreto, cajas, carro de carga, barreras) | luz, reflejos, materiales y utilería | CC0 |
| Kimodo, NVIDIA (`scripts/kimodo-caminata.py`, `operario.py`) | caminata del operario, generada solo con trayectoria, en CPU | código Apache 2.0, modelo NVIDIA Open Model |
| Mesh2Motion (`persona.glb`, `sitting-writing.glb`) | ejecutivo sentado con la tablet | CC0 |
| Motion Studio, Cinetic Studio | método de revisión y dirección de textos (no se instalaron) | MIT |
| Kokoro (voz `em_alex`) | locución | Apache 2.0 |
| Poppins | tipografía de marca | OFL |

El logo está redibujado como vector a partir del PNG de la web (132 px): reemplazarlo por el oficial si está disponible.
