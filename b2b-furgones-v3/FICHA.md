# B2B Rental · Reel "Furgones disponibles" v3 (LinkedIn)

**v3:** igual que la v2 ("lo demás está perfecto"), salvo la toma de 25,3 a 26,4 s: `IMG_9084` mostraba la sombra de quien graba y se cambió por `IMG_9074` (asientos delanteros desde la puerta del conductor).

**v2:** igual que la v1 pero con la canción "pretty please" (alisiabeats, 116 BPM, compás de 2,0687 s), a pedido: la primera "era horrible". Se usa desde 16,04 s para que su pausa suave (52,74 s) caiga en el cierre. Con compases más cortos hay 24 tomas (se suman la rueda delantera, el costado, el piso de carga, el cuadro de instrumentos y el asiento abatible). Música a −5 dB (−14,7 LUFS en total, igual que la v1).

- **Cliente:** B2B Rental (Grupo O2). No es CERO ANESTESIA. Tono corporativo y sobrio, para LinkedIn.
- **Formato:** 1080x1920, 60 fps, H.264 + AAC, 45,0 s. Sin voz, solo música.
- **Clips:** 29 videos del iPhone (HEVC HDR HLG, verticales, 60 fps) de un Peugeot Partner con patente B2B, en Drive:
  https://drive.google.com/drive/folders/14avZoHQjg43aNYs44jDEQ2zqmSeB7mM3 . No están en el repositorio. Se usan 17.
- **Música:** `assets/musica.mp3` (pista entregada por el usuario, "solarflex car cars music", 159 s). Se usa desde 9,0 s:
  la intro suave abre el video, el primer golpe cae en 2,925 s, y el cierre coincide con el tramo más suave de la pista (36,7 s).
  Se apaga en los últimos 2,7 s. Cortes a 85,3 BPM, cada compás (2,8145 s) o medio compás.
- **Sistema de diseño:** el MD del usuario (grafito `#262626`, naranja `#DD471E`, naranja profundo `#C15521`, amarillo `#FFD21B`,
  marco punteado amarillo a 54 px, cápsula naranja con texto amarillo, textura topográfica al 5,5 %).
- **Fuente:** el usuario usa **Gotham** en todas sus variantes. `overlays.html` pide `local("Gotham …")` primero y cae a
  Montserrat (`assets/fonts/Montserrat.ttf`) si no está. El render de la nube se hizo con Montserrat.
- **Logo:** `assets/img/logo-b2b.png` (220x107, entregado en el chat). `logo-b2b-oscuro.png` es la versión para fondo oscuro
  (RENTAL en blanco), como pide el sistema de diseño. El original es pequeño: en el cierre va a 380 px y se ve algo blando.

## Cómo se arma
1. `node scripts/build-overlays.cjs` → una imagen PNG transparente por capa de texto (`overlays/png/`), con Playwright.
2. `node scripts/build-video.cjs <carpeta con los .MOV> <salida.mp4>` → FFmpeg: cada toma pasa de HDR a SDR
   (`zscale` + `tonemap=hable`), se cortan al compás, encima van las capas con Fade In 0,35 s y Fade Out 0,28 s,
   y el cierre se funde desde la última toma. Tarda unos 3 minutos.
- Tiempos, tomas y capas: `scripts/plan.cjs`.

## Textos y su origen (b2brental.cl y su post de LinkedIn sobre la Maxus)
- "Leasing operativo" y "arriendo spot": servicios de la portada de b2brental.cl.
- "Mantención incluida": el post de LinkedIn dice "Mantención, seguros y asistencia incluidos" (sobre leasing operativo).
- "Asistencia 24/7" y "Vehículo de reemplazo": portada de b2brental.cl ("Asistencia 24/7, a través de ejecutivo asignado", "Vehículos de remplazo").
- "Peugeot Partner": se lee en el portón trasero del furgón de los clips. El sitio no nombra modelos.
- Contacto: www.b2brental.cl y contacto@b2brental.cl (portada del sitio). LinkedIn como red, sin mencionar Instagram.
