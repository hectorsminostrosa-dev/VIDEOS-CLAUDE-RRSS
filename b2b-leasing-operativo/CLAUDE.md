# B2B Rental: leasing operativo (LinkedIn, 1080x1920, 60 fps, 25,6 s)
3D realista en Three.js. Código en `src/`, se arma con `npm install && npm run armar` y queda en `lib/mundo.js`.
- `src/vehiculos.js`: furgón y camioneta (pintura con desgaste `uso`, gráfica B2B, focos, haces). `src/mundo.js`: escenas E1 a E6, suelo mojado con espejo, ciudad, cortes con barras de luz (`CORTES`, `TOMAS`) y posproceso. `src/texto.js`: textos por palabra (`BLOQUES`, en tiempo de la voz). `src/logo.js`: logo vectorial.
- La voz entra a los 0,35 s (`V`). Todo depende solo de `t` (`window.pinta(t)`).
- Revisar: `node scripts/render.cjs fotos <carpeta> 1 5.5 8`. Render por tramos: `node scripts/render.cjs tramo t0.mp4 0 384 60`. Audio: `bash scripts/audio.sh mezcla.wav`.
- Licencias en `CREDITOS.md` (los dos vehículos exigen crédito).
