// Genera compositions/world.html e index.html. Tiempos en segundos; la canción va a 120 pulsos por minuto (corte = 0,5 s; frase = 4 s).
const fs = require("fs"), path = require("path"), R = path.join(__dirname, ".."), TOTAL = 50;
// Tomas: [archivo, entrada, zoom inicial, zoom final, origen, tipo de entrada, desde (s del clip)]. "w" = barrido con mapa; si no, fundido corto.
const M = [
  ["cordillera", 0, 1.0, 1.07, "50% 40%"], ["personas-cerro", 1.5, 1.0, 1.04, "50% 50%"], ["lidar-1", 2.75, 1.0, 1.04, "50% 50%", "", 0.9],
  ["cenital-1", 4, 1.0, 1.06, "50% 50%", "w"], ["cenital-2", 5, 1.0, 1.06, "50% 50%"], ["@capas", 6, 1, 1, "50% 50%"],
  ["industria", 8, 1.0, 1.05, "40% 40%", "w"], ["humedal-1", 9.5, 1.0, 1.05, "50% 50%"], ["salar-dron", 10.75, 1.0, 1.05, "50% 40%"],
  ["humedal-2", 12, 1.0, 1.05, "50% 50%"], ["loma", 13, 1.0, 1.05, "50% 50%"], ["f-embalse", 14, 1.02, 1.1, "50% 60%"], ["f-salar", 15, 1.1, 1.02, "50% 40%"],
  ["f-aforo", 16, 1.02, 1.1, "40% 50%", "w"], ["f-muestra", 17, 1.1, 1.02, "35% 60%"], ["humedal-4", 18, 1.0, 1.05, "50% 50%"],
  ["f-flamencos", 20, 1.02, 1.12, "50% 45%", "w"], ["f-vicunas", 21, 1.12, 1.03, "35% 40%"], ["salar-dron-2", 22, 1.0, 1.04, "50% 40%"], ["f-aves", 22.75, 1.02, 1.1, "45% 45%"], ["f-lagartija", 23.5, 1.08, 1.02, "50% 40%"],
  ["camioneta", 24, 1.0, 1.05, "50% 60%", "w"], ["plantines", 25.25, 1.0, 1.06, "50% 50%"], ["f-restaura", 26.25, 1.1, 1.02, "50% 45%"], ["cerro-plantado", 27.25, 1.0, 1.05, "50% 50%"],
  ["arqueo-1", 28, 1.0, 1.07, "40% 50%", "w"], ["arqueo-3", 29, 1.0, 1.05, "40% 50%"], ["f-equipo", 30.25, 1.02, 1.1, "55% 45%"], ["arqueo-2", 31, 1.0, 1.05, "50% 50%"],
  ["lidar-2", 32, 1.0, 1.03, "50% 50%", "w", 0],
  ["f-desierto", 36, 1.02, 1.1, "52% 55%", "w"], ["industria-2", 37.25, 1.0, 1.05, "60% 40%"], ["orbe-camioneta", 38.5, 1.0, 1.02, "45% 60%"],
  ["lidar-logo", 39.85, 1, 1, "50% 50%"],
];
const F = 0.22, r3 = (x) => +x.toFixed(3), W2 = 0.42;
const SHOTS = M.map(([n, t, z0, z1, o, k = "", m = 0], i) => { const q = M[i + 1], a = k === "w" ? t - W2 : Math.max(0, t - F / 2); const b = q ? (q[5] === "w" ? q[1] + W2 + 0.05 : q[1] + F + 0.05) : TOTAL; return [n, r3(a), r3(b), k, z0, z1, o, m, t]; });
// Doble exposición: la figura permanece mientras cambia el fondo. [archivo, entrada, salida, desde, opacidad, elipse, zoom0, zoom1, origen]
const G = [
  ["f-vicunas", 21.75, 22.95, 0, 0.95, [640, 520, 620, 330], 1.055, 1.03, "35% 40%"],
  ["f-equipo", 30.95, 32.3, 0, 0.95, [1330, 520, 620, 560], 1.1, 1.13, "55% 45%"],
  ["f-desierto", 37.1, 38.45, 0, 0.92, [1000, 640, 420, 360], 1.1, 1.13, "52% 55%"],
];
// Videos verticales como ventanas de un visor: [archivo, entrada]
const CARDS = [["v-muestreo", 17.95, 19.75], ["v-puente", 18.2, 19.75], ["v-embalse", 18.45, 19.75], ["v-rio", 18.7, 19.75], ["v-lecho", 18.95, 19.75], ["calicata", 28.95, 30.25]];
const TEXTS = [
  [["Todo proyecto", "empieza en el territorio"], 0.35, 3.6], [["Lo leemos", "capa por capa"], 4.45, 7.6],
  [["Desafíos ambientales", "de cada proyecto"], 8.45, 11.75], [["Soluciones estratégicas", "a la medida del tuyo"], 12.2, 15.6],
  [["Ciencia", "en terreno"], 16.45, 19.6], [["Biodiversidad", "que se estudia y se cuida"], 20.45, 23.6], [["Restauramos", "ecosistemas"], 24.45, 27.6], [["Respaldo técnico", "y legal"], 28.45, 31.6],
  [["Todas las especialidades", "para tu proyecto"], 32.5, 35.6],
];
const LAY = [["Recursos Hídricos", 16.5], ["Limnología", 17.5], ["Suelo", 18.5], ["Geomática", 19.25], ["Fauna", 20.5], ["Flora", 21.5], ["Aire & Emisiones", 22.5], ["Territorio", 23.25], ["Forestal", 24.5], ["Paisaje", 25.25], ["Compensaciones", 26.25], ["Manejo de Residuos", 27.25], ["Arqueología", 28.5], ["Paleontología", 29.25], ["Geología", 30], ["Comunidades", 30.75], ["Legal Ambiental", 31.25]];
const ESP = ["Evaluación Ambiental", "Legal Ambiental", "Soluciones RCA", "Recursos Hídricos", "Limnología", "Suelo", "Geología", "Flora", "Fauna", "Forestal", "Paisaje", "Territorio", "Comunidades", "Planificación Urbana", "Arqueología", "Paleontología", "Geomática", "Aire & Emisiones", "Manejo de Residuos", "Compensaciones", "ESG"];
const STATS = [[34, "años", "de experiencia"], [260, "proyectos", "en el SEIA"], [1000, "tramitaciones", "y certificaciones"]];
const isV = (n) => !n.startsWith("f-");
let track = 10;
const vid = (id, n, a, d, m, st) => `<video id="${id}" class="clip" src="assets/video/${n}.mp4" data-start="${a}" data-duration="${r3(d)}" data-media-start="${m}" data-track-index="${track++}" muted playsinline style="${st}"></video>`;
const media = SHOTS.map(([n, a, b, , , , o, m], i) => n === "@capas"
  ? `<div class="sh" id="s${i}" data-layout-ignore><div id="iso-bg"></div><div id="iso"><div class="pl" id="p0">${vid("v" + i, "cenital-3", a, 1.7, 0, "")}</div><div class="pl" id="p1"><img src="assets/img/relieve-elqui.jpg" alt=""></div><div class="pl" id="p2"><img src="assets/img/nube-elqui.jpg" alt=""></div><div class="pl" id="p3"><img src="assets/img/curvas-elqui.png" alt=""></div></div>
      ${["Topografía", "LiDAR", "Relieve", "Ortofoto"].map((x, j) => `<div class="et" id="et${j}" style="top:${190 + j * 150}px"><i></i>${x}</div>`).join("")}</div>`
  : `<div class="sh" id="s${i}" data-layout-ignore>${isV(n) ? vid("v" + i, n, a, b - a, m, `transform-origin:${o}`) : `<img id="v${i}" src="assets/img/${n}.jpg" style="transform-origin:${o}" alt="">`}</div>`).join("\n    ");
const ell = ([x, y, a, b]) => { const g = `radial-gradient(ellipse ${a}px ${b}px at ${x}px ${y}px, #000 38%, rgba(0,0,0,.62) 62%, rgba(0,0,0,.2) 82%, transparent 100%)`; return `-webkit-mask-image:${g};mask-image:${g}`; };
const ghosts = G.map(([n, a, b, m, , e, , , o], i) => `<div class="sh gh" id="g${i}" style="${ell(e)}" data-layout-ignore>${isV(n) ? vid("gv" + i, n, a, b - a, m, `transform-origin:${o}`) : `<img id="gv${i}" src="assets/img/${n}.jpg" style="transform-origin:${o}" alt="">`}</div>`).join("\n    ");
const cards = CARDS.map(([n, a, z], i) => `<div class="card" id="c${i}" style="${i > 4 ? "width:290px;height:470px;" : ""}left:${110 + (i % 5) * 262}px" data-layout-ignore>${vid("cv" + i, n, a, z + 0.3 - a, 0, "")}<b></b></div>`).join("\n    ");
const WIPES = M.filter((q) => q[5] === "w").map((q, i) => [q[1], ["andes", "elqui", "salar"][i % 3]]);
const bandas = WIPES.map(([, n], i) => `<div class="band" id="b${i}" data-layout-ignore><div class="bm"><img src="assets/img/relieve-${n}.jpg" alt=""><img src="assets/img/curvas-${n}.png" alt=""></div></div>`).join("\n    ");
const chars = (s) => s.split(" ").map((w) => `<span class="w">${[...w].map((c) => `<i>${c}</i>`).join("")}</span>`).join(" ");
const texts = TEXTS.map(([[a, b]], i) => `<div class="tx" id="t${i}" data-layout-ignore><div class="bar"></div><div class="l1">${chars(a)}</div><div class="l2">${chars(b)}</div><div class="esc"><u></u><u></u><u></u><u></u></div></div>`).join("\n    ");
const CK = `<svg viewBox="0 0 24 24"><rect x="1.5" y="1.5" width="21" height="21" rx="6" fill="none" stroke="#7fcdb2" stroke-width="2"/><path class="ck" d="M6 12.5l4 4 8-9" fill="none" stroke="#edef8e" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1"/></svg>`;
const world = `<template>
  <style>
    ${[300, 500, 700, 800].map((w) => `@font-face { font-family: "Mont"; src: url("assets/fonts/m${w}.ttf"); font-weight: ${w}; }`).join("\n    ")}
    #root { position: absolute; inset: 0; overflow: hidden; background: #0f3d2e; font-family: "Mont", sans-serif; }
    .sh { position: absolute; inset: 0; overflow: hidden; visibility: hidden; }
    .sh > video, .sh > img { position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; object-fit: cover; filter: saturate(0.9) contrast(1.06); }
    #iso-bg { position: absolute; inset: 0; background: radial-gradient(ellipse at 45% 45%, #14513d, #08201a 75%); }
    #iso { position: absolute; left: 330px; top: 130px; width: 1040px; height: 585px; transform-style: preserve-3d; }
    .pl { position: absolute; inset: 0; border: 2px solid rgba(127, 205, 178, 0.75); overflow: hidden; background: rgba(8, 32, 26, 0.25); box-shadow: 0 0 40px rgba(0, 0, 0, 0.35); }
    .pl video, .pl img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
    .et { position: absolute; left: 1400px; color: #fff; font-weight: 700; font-size: 40px; line-height: 48px; opacity: 0; white-space: nowrap; }
    .et i { display: inline-block; width: 90px; height: 3px; background: #edef8e; vertical-align: middle; margin-right: 22px; }
    .topo { position: absolute; left: -240px; top: -160px; width: 2400px; height: 1400px; opacity: 0; }
    #tinte { position: absolute; inset: 0; background: #0f3d2e; mix-blend-mode: soft-light; opacity: 0.5; }
    #som { position: absolute; inset: 0; opacity: 0; background: radial-gradient(ellipse 1650px 860px at 12% 102%, rgba(6, 27, 21, 0.92), rgba(6, 27, 21, 0.62) 42%, rgba(6, 27, 21, 0) 100%); }
    #som2 { position: absolute; inset: 0; background: linear-gradient(to bottom, rgba(6, 27, 21, 0.55), rgba(6, 27, 21, 0) 22%); }
    #w-canvas { position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; }
    .band { position: absolute; top: 0; left: 0; width: 1920px; height: 1080px; visibility: hidden; overflow: hidden; }
    .bm { position: absolute; left: -240px; top: -160px; width: 2400px; height: 1400px; }
    .bm img { position: absolute; inset: 0; width: 100%; height: 100%; }
    #raya { position: absolute; top: 0; left: 0; width: 5px; height: 1080px; background: #edef8e; box-shadow: 0 0 26px 5px rgba(237, 239, 142, 0.6); visibility: hidden; }
    .card { position: absolute; top: 196px; width: 244px; height: 424px; border-radius: 16px; overflow: hidden; border: 3px solid #7fcdb2; box-shadow: 0 18px 44px rgba(0, 0, 0, 0.45); opacity: 0; }
    .card video { position: absolute; left: 0; top: 0; width: 100%; height: 100%; object-fit: cover; }
    .tx { position: absolute; left: 110px; bottom: 92px; color: #fff; visibility: hidden; padding-left: 44px; }
    .bar { position: absolute; left: 0; top: 14px; bottom: 46px; width: 9px; background: #edef8e; transform-origin: 50% 100%; }
    .l1, .l2 { white-space: nowrap; text-transform: uppercase; line-height: 1.16; letter-spacing: 0.01em; filter: drop-shadow(0 3px 12px rgba(6, 27, 21, 0.6)); }
    .l1 { font-weight: 800; font-size: 100px; }
    .l2 { font-weight: 300; font-size: 78px; }
    .tx i, #lema i { font-style: normal; display: inline-block; }
    .w { display: inline-block; }
    .esc { display: flex; width: 420px; height: 12px; margin-top: 26px; border: 2px solid #fff; transform-origin: 0 50%; }
    .esc u { flex: 1; background: #fff; } .esc u:nth-child(even) { background: transparent; }
    #marca { position: absolute; left: 110px; top: 66px; width: 232px; opacity: 0; filter: drop-shadow(0 0 10px rgba(6, 27, 21, 0.55)); }
    #panel { position: absolute; right: 64px; top: 64px; width: 430px; height: 520px; border-radius: 16px; background: rgba(8, 32, 26, 0.8); border: 2px solid rgba(127, 205, 178, 0.55); opacity: 0; overflow: hidden; }
    #panel h3 { position: absolute; left: 28px; top: 20px; font-weight: 700; font-size: 26px; line-height: 34px; color: #7fcdb2; letter-spacing: 0.06em; z-index: 2; }
    #lis { position: absolute; left: 0; right: 0; top: 70px; bottom: 0; overflow: hidden; -webkit-mask-image: linear-gradient(to bottom, transparent, #000 9%, #000 94%, transparent); mask-image: linear-gradient(to bottom, transparent, #000 9%, #000 94%, transparent); }
    .li { position: absolute; left: 28px; right: 20px; height: 62px; display: flex; align-items: center; gap: 18px; color: #fff; font-weight: 500; font-size: 31px; white-space: nowrap; opacity: 0; }
    .li svg, .es svg { width: 36px; height: 36px; flex: none; }
    #velo { position: absolute; inset: 0; background: linear-gradient(to right, rgba(6, 27, 21, 0.62), rgba(6, 27, 21, 0.38)); opacity: 0; }
    #esp { position: absolute; left: 110px; top: 116px; width: 1700px; display: grid; grid-template-columns: repeat(3, 1fr); grid-auto-flow: column; grid-template-rows: repeat(7, 78px); column-gap: 30px; visibility: hidden; }
    .es { display: flex; align-items: center; gap: 20px; color: #fff; font-weight: 700; font-size: 41px; white-space: nowrap; opacity: 0; text-shadow: 0 2px 14px rgba(6, 27, 21, 0.95); }
    #stats { position: absolute; left: 110px; bottom: 100px; display: flex; gap: 84px; visibility: hidden; }
    .st { position: relative; padding-left: 40px; color: #fff; opacity: 0; } .st s { position: absolute; left: 0; top: 14px; bottom: 6px; width: 9px; background: #edef8e; transform-origin: 50% 100%; }
    .st div { font-weight: 800; font-size: 168px; line-height: 168px; letter-spacing: -0.01em; font-variant-numeric: tabular-nums; } .st b { display: block; font-weight: 800; font-size: 44px; line-height: 52px; color: #edef8e; text-transform: uppercase; } .st span { font-weight: 500; font-size: 40px; line-height: 48px; }
    #onda { position: absolute; left: -240px; top: -160px; width: 2400px; height: 1400px; opacity: 0; }
    #logo { position: absolute; left: 560px; top: 262px; width: 800px; opacity: 0; }
    #lema { position: absolute; left: 0; right: 0; top: 652px; text-align: center; color: #fff; text-transform: uppercase; opacity: 0; } #lema hr { width: 120px; height: 6px; border: 0; background: #edef8e; margin: 0 auto 26px; }
    #lema b { display: block; font-weight: 800; font-size: 50px; line-height: 60px; } #lema span { font-weight: 300; font-size: 44px; line-height: 56px; }
    #pil { position: absolute; left: 0; right: 0; top: 858px; text-align: center; opacity: 0; } #pil div { display: inline-block; background: #00927a; color: #edef8e; font-weight: 800; font-size: 46px; line-height: 56px; letter-spacing: 0.04em; border-radius: 999px; padding: 20px 60px; }
  </style>
  <div id="root" data-composition-id="world" data-start="0" data-duration="${TOTAL}" data-width="1920" data-height="1080">
    ${media}
    ${ghosts}
    <div id="tinte" data-layout-ignore></div>
    ${["andes", "elqui", "salar"].map((n) => `<img class="topo" id="topo-${n}" src="assets/img/curvas-${n}.png" alt="" data-layout-ignore>`).join("")}
    <div id="som2" data-layout-ignore></div><div id="som" data-layout-ignore></div>
    <canvas id="w-canvas" width="1920" height="1080" data-layout-ignore></canvas>
    ${cards}
    ${bandas}
    <div id="raya" data-layout-ignore></div>
    <img id="marca" src="assets/img/logo-orbe-todo-blanco.png" alt="ORBE" data-layout-ignore>
    <div id="panel" data-layout-ignore><h3>CAPAS DE TU PROYECTO</h3><div id="lis">${LAY.map(([n]) => `<div class="li">${CK}${n.replace("&", "&amp;")}</div>`).join("")}</div></div>
    <div id="velo" data-layout-ignore></div><div id="esp" data-layout-ignore>${ESP.map((n) => `<div class="es">${CK}${n.replace("&", "&amp;")}</div>`).join("")}</div>
    ${texts}
    <div id="stats" data-layout-ignore>${STATS.map(([n, a, b]) => `<div class="st"><s></s><div>${n}</div><b>${a}</b><span>${b}</span></div>`).join("")}</div>
    <img id="onda" src="assets/img/curvas-andes.png" alt="" data-layout-ignore>
    <img id="logo" src="assets/img/logo-orbe-hd.png" alt="ORBE Ambiental y Legal" data-layout-ignore>
    <div id="lema"><hr><b>Soluciones ambientales y legales</b><span>para proyectos en Chile</span></div>
    <div id="pil"><div>ORBEAMBIENTAL.CL</div></div>
  </div>
  <script>
    (() => {
      const SHOTS = ${JSON.stringify(SHOTS)}, GH = ${JSON.stringify(G)}, TX = ${JSON.stringify(TEXTS.map((t) => [t[1], t[2]]))}, WI = ${JSON.stringify(WIPES)}, CA = ${JSON.stringify(CARDS)}, LA = ${JSON.stringify(LAY.map((l) => l[1]))}, ST = ${JSON.stringify(STATS.map((s) => s[0]))}, W2 = ${W2};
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
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { width: 1920px; height: 1080px; overflow: hidden; background: #0f3d2e; }
      #root { position: relative; width: 100%; height: 100%; overflow: hidden; background: #0f3d2e; }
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
console.log(SHOTS.length, "tomas");
