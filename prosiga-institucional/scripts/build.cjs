// Genera compositions/world.html e index.html. Tiempos en compases de la canción (3,16 s). Uso: node scripts/build.cjs
const fs = require("fs"), path = require("path"), R = path.join(__dirname, "..");
const TOTAL = 45;
// [archivo, entrada, salida, fundido, zoom inicial, zoom final, origen]
const SHOTS = [
  ["plano", 0, 3.75, 0, 1.0, 1.08, "45% 50%"],
  ["camioneta", 2.95, 5.45, 0.55, 1.0, 1.05, "30% 75%"],
  ["camioneta-obra", 4.95, 7.0, 0.45, 1.2, 1.26, "100% 62%"],
  ["subestacion", 6.2, 8.4, 0.6, 1.0, 1.06, "60% 50%"],
  ["inspectora", 7.8, 9.95, 0.4, 1.04, 1.0, "50% 50%"],
  ["foto-solar", 9.4, 11.1, 0.45, 1.04, 1.16, "35% 55%"],
  ["eolica", 10.65, 12.2, 0.4, 1.0, 1.05, "70% 30%"],
  ["solar", 11.7, 13.3, 0.45, 1.0, 1.05, "50% 50%"],
  ["foto-mineria", 12.55, 15.5, 0.65, 1.18, 1.03, "75% 45%"],
  ["foto-crater", 14.95, 18.0, 0.5, 1.03, 1.16, "50% 40%"],
  ["ruta", 17.3, 19.5, 0.6, 1.0, 1.05, "50% 30%"],
  ["asfalto", 18.95, 21.05, 0.45, 1.0, 1.05, "40% 50%"],
  ["excavadora", 20.5, 22.65, 0.45, 1.0, 1.04, "50% 60%"],
  ["costa", 22.1, 24.2, 0.45, 1.02, 1.08, "50% 50%"],
  ["canal", 23.65, 25.6, 0.4, 1.0, 1.04, "50% 60%"],
  ["maquina", 25.2, 27.3, 0.55, 1.0, 1.06, "50% 50%"],
  ["foto-hormigon-10", 26.8, 29.0, 0.45, 1.16, 1.04, "50% 60%"],
  ["inspector", 28.35, 30.5, 0.5, 1.0, 1.05, "80% 20%"],
  ["foto-hormigon-11", 29.95, 32.05, 0.4, 1.04, 1.15, "50% 45%"],
  ["obrero", 31.55, 33.6, 0.4, 1.0, 1.05, "40% 50%"],
  ["camionetas-aereo", 33.1, 35.3, 0.4, 1.0, 1.05, "65% 50%"],
  ["foto-valle-solar", 34.7, 36.75, 0.6, 1.14, 1.03, "60% 60%"],
  ["valle", 36.05, 38.4, 0.6, 1.0, 1.05, "60% 60%"],
];
// [líneas (texto|color), bajada, entrada, salida, tamaño, posición]
const TEXTS = [
  [["Transformamos", "ideas|c"], "", 0.45, 2.85, 190, "bl"],
  [["en resultados", "concretos|c"], "", 3.4, 6.0, 170, "tr"],
  [["Energía"], "Mayor confiabilidad y rendimiento", 6.55, 12.25, 230, "bl"],
  [["Minería"], "Al servicio de la industria minera", 12.9, 16.95, 230, "bl"],
  [["Infraestructura"], "Vial · Portuaria · Sanitaria · Edificación", 17.65, 24.85, 230, "bl"],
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
    #url { position: absolute; left: 0; right: 0; top: 766px; text-align: center; opacity: 0; }
    #url div { display: inline-block; background: #3fa9f5; color: #1a385e; border-radius: 999px; padding: 20px 64px; font-family: "Lexend", sans-serif; font-weight: 600; font-size: 50px; line-height: 60px; letter-spacing: 0.06em; }
    #url i { font-style: normal; display: inline-block; }
  </style>
  <div id="root" data-composition-id="world" data-start="0" data-duration="${TOTAL}" data-width="1920" data-height="1080">
    ${media}
    <div id="tinte" data-layout-ignore></div>
    <div id="so-bl" class="sombra" data-layout-ignore></div><div id="so-tr" class="sombra" data-layout-ignore></div>
    <canvas id="w-canvas" width="1920" height="1080" data-layout-ignore></canvas>
    ${texts}
    <img id="logo" src="assets/img/logo-prosiga.png" alt="PROSIGA Ingeniería Consultoría">
    <div id="url"><div>${[..."WWW.PROSIGA.CL"].map((c) => `<i>${c}</i>`).join("")}</div></div>
  </div>
  <script>
    (() => {
      const SHOTS = ${JSON.stringify(SHOTS)}, TX = ${JSON.stringify(TEXTS.map((t) => [t[2], t[3], t[5]]))};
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
