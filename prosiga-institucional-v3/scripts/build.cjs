// Genera compositions/world.html e index.html. Tiempos en compases de la canción (3,16 s). Uso: node scripts/build.cjs
const fs = require("fs"), path = require("path"), R = path.join(__dirname, "..");
const TOTAL = 45;
// Montaje en pulsos de la canción (1 pulso = 0,79 s; compás = 4 pulsos).
// [archivo, pulso de entrada, zoom inicial, zoom final, origen, fundido (s)]
const P = 0.79, M = [
  ["plano", 0, 1.0, 1.07, "45% 50%", 0], ["obrero", 2.1, 1.0, 1.07, "40% 50%"],
  ["camioneta", 4, 1.0, 1.05, "30% 75%", 0.35], ["camioneta-obra", 5.7, 1.2, 1.25, "100% 62%"], ["foto-equipo", 6.7, 1.08, 1.0, "45% 60%"],
  ["subestacion", 8, 1.0, 1.06, "60% 50%", 0.4], ["inspectora", 9.5, 1.0, 1.06, "60% 60%"], ["foto-solar", 11, 1.04, 1.13, "35% 55%"], ["eolica", 12.4, 1.0, 1.06, "70% 30%"], ["solar", 13.7, 1.0, 1.06, "50% 50%"], ["solar-2", 14.9, 1.0, 1.05, "50% 50%"],
  ["foto-mineria", 16, 1.13, 1.03, "75% 45%", 0.4], ["foto-crater-2", 17.8, 1.12, 1.03, "50% 50%"], ["foto-crater", 19.4, 1.03, 1.12, "50% 40%"],
  ["ruta", 21, 1.0, 1.05, "50% 30%", 0.4], ["foto-camioneta-roja", 22.3, 1.0, 1.07, "75% 55%"], ["excavadora", 23.8, 1.0, 1.05, "50% 60%"], ["asfalto", 25, 1.0, 1.05, "40% 50%"], ["foto-muelle", 26.2, 1.1, 1.0, "60% 45%"], ["foto-molo", 27.5, 1.0, 1.08, "60% 40%"], ["foto-malla", 28.7, 1.09, 1.0, "50% 40%"], ["costa-2", 29.9, 1.02, 1.07, "50% 50%"], ["ruta-3", 31, 1.0, 1.05, "50% 30%"],
  ["maquina", 32, 1.0, 1.06, "50% 50%", 0.4], ["foto-hormigon-10", 33.4, 1.13, 1.04, "50% 60%"], ["canal-2", 34.8, 1.0, 1.05, "85% 50%"],
  ["inspector", 36, 1.0, 1.05, "80% 20%", 0.35], ["subestacion-2", 37.1, 1.0, 1.05, "50% 50%"], ["foto-hormigon-11", 38, 1.04, 1.12, "50% 45%"], ["excavadora-2", 39.1, 1.0, 1.05, "50% 60%"], ["plano-2", 40, 1.0, 1.06, "50% 50%"], ["ruta-2", 41.1, 1.0, 1.05, "50% 40%"], ["camionetas-aereo", 42, 1.0, 1.06, "65% 50%"], ["foto-inspeccion", 43.1, 1.0, 1.06, "55% 50%"],
  ["foto-valle-solar", 44, 1.12, 1.03, "60% 60%", 0.4], ["valle-2", 45.4, 1.0, 1.05, "50% 60%"], ["valle", 46.5, 1.0, 1.05, "60% 60%"],
];
const FX = 0.24, r3 = (x) => +x.toFixed(3);
const SHOTS = M.map(([n, b, z0, z1, o, f = FX], i) => { const a = Math.max(0, b * P - f / 2), q = M[i + 1]; const fin = q ? q[1] * P + (q[5] ?? FX) / 2 + 0.04 : 38.3; return [n, r3(a), r3(fin), f, z0, z1, o]; });
// Doble exposición: una figura emerge con borde suave y permanece mientras cambia el fondo.
// [archivo, entrada, salida, desde (s del clip), mezcla, opacidad, elipse [x, y, rx, ry], zoom inicial, zoom final, origen]
// un undécimo valor opcional desplaza la figura en horizontal (px)
const G = [
  ["inspectora", 0.95, 2.95, 0, "normal", 0.9, [1590, 570, 440, 720], 1.12, 1.16, "60% 100%", 400],
  ["fondo-eolica", 8.55, 10.0, 0, "normal", 0.85, [1400, 260, 640, 420], 1.0, 1.04, "70% 30%"],
  ["fondo-torres", 10.55, 12.05, 0.6, "multiply", 0.9, [1250, 230, 1000, 470], 1.05, 1.12, "60% 30%"],
  ["foto-mineria", 13.75, 16.5, 0, "normal", 0.95, [1560, 640, 520, 760], 1.045, 1.0, "75% 45%"],
  ["foto-camioneta-roja", 18.5, 19.8, 0, "normal", 0.95, [1560, 560, 620, 560], 1.055, 1.09, "75% 55%"],
  ["foto-hormigon-10", 27.1, 28.35, 0, "normal", 0.88, [1330, 520, 560, 560], 1.05, 1.03, "50% 60%"],
  ["inspector", 28.95, 30.1, 0.68, "normal", 0.9, [1560, 260, 460, 470], 1.03, 1.06, "80% 20%"],
  ["plano-2", 32.15, 33.15, 0.67, "normal", 0.85, [1250, 420, 640, 520], 1.04, 1.07, "50% 50%"],
  ["foto-valle-solar", 35.6, 37.7, 0, "normal", 0.92, [1640, 900, 640, 420], 1.045, 1.0, "60% 60%"],
];
// [líneas (texto|color), bajada, entrada, salida, tamaño, posición]
const TEXTS = [
  [["Transformamos", "ideas|c"], "", 0.45, 2.85, 190, "bl"],
  [["en resultados", "concretos|c"], "", 3.4, 6.0, 170, "tr"],
  [["Energía"], "Mayor confiabilidad y rendimiento", 6.55, 12.25, 230, "bl"],
  [["Minería"], "Al servicio de la industria minera", 12.9, 16.15, 230, "bl"],
  [["Infraestructura"], "Vial · Portuaria · Sanitaria · Edificación", 16.9, 24.8, 230, "bl"],
  [["Industrial"], "Calidad en cada etapa de su proyecto", 25.55, 28.1, 230, "bl"],
  [["Inspección Técnica", "de Obras|c"], "", 28.55, 29.85, 150, "bl"],
  [["Gestión", "de Proyectos|c"], "", 30.1, 31.45, 150, "bl"],
  [["Ingeniería", "de Contraparte|c"], "", 31.7, 33.0, 150, "bl"],
  [["Dirección", "de Proyectos|c"], "", 33.25, 34.55, 150, "bl"],
  [["Más de |31 años|c"], "liderando la ingeniería de consulta a lo largo de Chile", 35.0, 37.45, 200, "bl"],
];
const isV = (n) => !n.startsWith("foto-");
const media = SHOTS.map(([n, a, b, , , , o], i) => `<div class="sh" id="s${i}" data-layout-ignore>${isV(n)
  ? `<video id="v${i}" class="clip" src="assets/video/${n}.mp4" data-start="${a}" data-duration="${+(b - a).toFixed(3)}" data-track-index="${10 + (i % 3)}" muted playsinline style="transform-origin:${o}"></video>`
  : `<img id="v${i}" src="assets/img/${n}.jpg" style="transform-origin:${o}" alt="">`}</div>`).join("\n    ");
const ell = ([x, y, a, b]) => { const g = `radial-gradient(ellipse ${a}px ${b}px at ${x}px ${y}px, #000 38%, rgba(0,0,0,.62) 62%, rgba(0,0,0,.2) 82%, transparent 100%)`; return `-webkit-mask-image:${g};mask-image:${g}`; };
const ghosts = G.map(([n, a, b, m0, mode, , mask, , , o], i) => `<div class="gh" id="g${i}" style="mix-blend-mode:${mode};${ell(mask)}" data-layout-ignore>${isV(n)
  ? `<video id="gv${i}" class="clip" src="assets/video/${n}.mp4" data-start="${a}" data-duration="${r3(b - a)}" data-media-start="${m0}" data-track-index="${14 + (i % 2)}" muted playsinline style="transform-origin:${o}"></video>`
  : `<img id="gv${i}" src="assets/img/${n}.jpg" style="transform-origin:${o}" alt="">`}</div>`).join("\n    ");
const chars = (s) => s.split(" ").map((w) => `<span class="w">${[...w].map((ch) => `<i>${ch}</i>`).join("")}</span>`).join(" ");
const line = (l) => { const q = l.split("|"); if (q.length === 3) return `<div>${chars(q[0].trim())} <em>${chars(q[1])}</em></div>`; return `<div>${q[1] ? `<em>${chars(q[0])}</em>` : chars(q[0])}</div>`; };
const texts = TEXTS.map(([ls, sub, , , z, pos], i) => `<div class="tx ${pos}" id="t${i}" data-layout-ignore><div class="ti" style="font-size:${z}px">${ls.map(line).join("")}</div><div class="cota"><b></b></div>${sub ? `<div class="sub">${sub}</div>` : ""}</div>`).join("\n    ");
const world = `<template>
  <style>
    @font-face { font-family: "Anton"; src: url("assets/fonts/anton-latin-400-normal.woff2") format("woff2"); }
    @font-face { font-family: "Lexend"; src: url("assets/fonts/lexend-latin-400-normal.woff2") format("woff2"); font-weight: 400; }
    @font-face { font-family: "Lexend"; src: url("assets/fonts/lexend-latin-600-normal.woff2") format("woff2"); font-weight: 600; }
    #root { position: absolute; inset: 0; overflow: hidden; background: #1a385e; }
    .sh { position: absolute; inset: 0; overflow: hidden; visibility: hidden; }
    .sh video, .sh img { position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; object-fit: cover; filter: saturate(0.8) contrast(1.05); }
    .gh { position: absolute; inset: 0; overflow: hidden; visibility: hidden; }
    .gh video, .gh img { position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; object-fit: cover; filter: saturate(0.75) contrast(1.1) brightness(1.06); }
    #tinte { position: absolute; inset: 0; background: #5f7fae; mix-blend-mode: multiply; opacity: 0.42; }
    .sombra { position: absolute; inset: 0; opacity: 0; }
    #so-bl { background: radial-gradient(ellipse 1500px 900px at 12% 100%, rgba(9, 22, 40, 0.86), rgba(9, 22, 40, 0.5) 45%, rgba(9, 22, 40, 0) 100%); }
    #so-tr { background: radial-gradient(ellipse 1400px 800px at 92% 8%, rgba(9, 22, 40, 0.85), rgba(9, 22, 40, 0.5) 45%, rgba(9, 22, 40, 0) 100%); }
    #w-canvas { position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; display: block; }
    .tx { position: absolute; color: #fff; visibility: hidden; }
    .bl { left: 110px; bottom: 96px; }
    .tr { right: 110px; top: 96px; text-align: right; }
    .ti { font-family: "Anton", sans-serif; line-height: 1.14; white-space: nowrap; letter-spacing: 0.005em; filter: drop-shadow(0 4px 14px rgba(9, 22, 40, 0.45)); }
    .ti em { font-style: normal; color: #5cb8fa; }
    .ti i { font-style: normal; display: inline-block; }
    .w { display: inline-block; }
    .cota { position: relative; height: 20px; margin-top: 14px; transform-origin: 0 50%; border-left: 3px solid #3fa9f5; border-right: 3px solid #3fa9f5; }
    .tr .cota { transform-origin: 100% 50%; }
    .cota b { position: absolute; left: 0; right: 0; top: 8.5px; height: 3px; background: #3fa9f5; }
    .sub { font-family: "Lexend", sans-serif; font-weight: 400; font-size: 46px; line-height: 1.3; margin-top: 16px; white-space: nowrap; text-shadow: 0 2px 16px rgba(9, 22, 40, 0.7); }
    #logo { position: absolute; left: 470px; top: 262px; width: 980px; opacity: 0; }
    #ele { position: absolute; left: 1228px; top: 134px; width: 524px; height: 760px; opacity: 0; }
    #ele video { position: absolute; left: 0; top: 0; width: 524px; height: 760px; }
    #som { position: absolute; left: 62px; top: 708px; width: 370px; height: 44px; border-radius: 50%; background: radial-gradient(closest-side, rgba(26, 56, 94, 0.42), rgba(26, 56, 94, 0)); }
    #url { position: absolute; left: 0; right: 0; top: 766px; text-align: center; opacity: 0; }
    #url div { display: inline-block; background: #3fa9f5; color: #1a385e; border-radius: 999px; padding: 20px 64px; font-family: "Lexend", sans-serif; font-weight: 600; font-size: 50px; line-height: 60px; letter-spacing: 0.06em; }
    #url i { font-style: normal; display: inline-block; }
  </style>
  <div id="root" data-composition-id="world" data-start="0" data-duration="${TOTAL}" data-width="1920" data-height="1080">
    ${media}
    ${ghosts}
    <div id="tinte" data-layout-ignore></div>
    <div id="so-bl" class="sombra" data-layout-ignore></div><div id="so-tr" class="sombra" data-layout-ignore></div>
    <canvas id="w-canvas" width="1920" height="1080" data-layout-ignore></canvas>
    ${texts}
    <img id="logo" src="assets/img/logo-prosiga.png" alt="PROSIGA Ingeniería Consultoría">
    <div id="ele" data-layout-ignore><div id="som"></div><video id="elv" class="clip" src="assets/video/elefante.webm" data-start="40.3" data-duration="4.7" data-track-index="17" muted playsinline></video></div>
    <div id="url"><div>${[..."WWW.PROSIGA.CL"].map((c) => `<i>${c}</i>`).join("")}</div></div>
  </div>
  <script>
    (() => {
      const SHOTS = ${JSON.stringify(SHOTS)}, GH = ${JSON.stringify(G)}, TX = ${JSON.stringify(TEXTS.map((t) => [t[2], t[3], t[5]]))};
${fs.readFileSync(path.join(__dirname, "motor.js"), "utf8")}
    })();
  </script>
</template>
`;
fs.writeFileSync(path.join(R, "compositions/world.html"), world);
fs.writeFileSync(path.join(R, "index.html"), `<!doctype html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1920, height=1080" />
    <script src="lib/gsap.min.js"></script>
    <script src="lib/geo.js"></script>
    <script src="lib/logo-trazo.js"></script>
    <script src="lib/planos.js"></script>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { width: 1920px; height: 1080px; overflow: hidden; background: #1a385e; }
      #root { position: relative; width: 100%; height: 100%; overflow: hidden; background: #1a385e; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${TOTAL}" data-width="1920" data-height="1080">
      <div id="world" data-composition-id="world" data-composition-src="compositions/world.html" data-start="0" data-duration="${TOTAL}" data-track-index="1" data-width="1920" data-height="1080"></div>
      <audio id="musica" class="clip" src="assets/musica.wav" data-start="0" data-duration="${TOTAL}" data-track-index="3" data-volume="1"></audio>
    </div>
    <script>
      const tl = gsap.timeline({ paused: true });
      tl.set({}, {}, ${TOTAL});
      window.__timelines["main"] = tl;
    </script>
  </body>
</html>
`);
