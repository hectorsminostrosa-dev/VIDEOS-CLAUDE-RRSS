// Genera compositions/world.html e index.html. Tiempos en segundos; la canción va a 120 pulsos por minuto (corte = 0,5 s; frase = 4 s).
const fs = require("fs"), path = require("path"), R = path.join(__dirname, ".."), TOTAL = 70;
// Tomas: [archivo, entrada, zoom inicial, zoom final, origen, tipo de entrada, desde (s del clip)]. "w" = barrido con mapa; si no, fundido corto.
const M = [
  ["cordillera", 0, 1, 1, "50% 50%"], ["personas-cerro", 4.5, 1, 1, "50% 50%"],
  ["cenital-1", 8, 1, 1, "50% 50%", "w"], ["cenital-2", 10.75, 1, 1, "50% 50%"], ["lidar-1", 12.75, 1.0, 1.04, "50% 50%", "", 0.9], ["@capas", 14, 1, 1, "50% 50%"],
  ["industria", 16, 1, 1, "50% 50%", "w"], ["humedal-1", 19.25, 1, 1, "50% 50%"], ["salar-dron", 22, 1, 1, "50% 50%"], ["loma", 25.25, 1, 1, "50% 50%"],
  ["f-aforo", 28, 1.02, 1.09, "40% 50%", "w"], ["f-muestra", 29, 1.09, 1.02, "35% 60%"], ["humedal-2", 30, 1, 1, "50% 50%"],
  ["f-flamencos", 32.5, 1.02, 1.1, "50% 45%"], ["f-vicunas", 33.75, 1.12, 1.03, "35% 40%"], ["salar-dron-2", 34.75, 1, 1, "50% 50%"],
  ["camioneta", 37, 1, 1, "50% 50%", "w"], ["plantines", 40, 1, 1, "50% 50%"], ["cerro-plantado", 42.75, 1, 1, "50% 50%"],
  ["arqueo-3", 45, 1.0, 1.05, "40% 50%", "w"], ["arqueo-2", 47, 1.0, 1.06, "50% 50%"], ["arqueo-1", 48.5, 1.02, 1.2, "42% 48%"],
  ["lidar-2", 50, 1.0, 1.03, "50% 50%", "w", 0],
  ["industria-2", 54, 1, 1, "50% 50%", "w"], ["orbe-camioneta", 56.5, 1, 1, "50% 50%"],
  ["lidar-logo", 59.85, 1, 1, "50% 50%"],
];
const F = 0.22, r3 = (x) => +x.toFixed(3), W2 = 0.42;
const SHOTS = M.map(([n, t, z0, z1, o, k = "", m = 0], i) => { const q = M[i + 1], a = k === "w" ? t - W2 : Math.max(0, t - F / 2); const b = q ? (q[5] === "w" ? q[1] + W2 + 0.05 : q[1] + F + 0.05) : TOTAL; return [n, r3(a), r3(b), k, z0, z1, o, m, t]; });
// Doble exposición: la figura permanece mientras cambia el fondo. [archivo, entrada, salida, desde, opacidad, elipse, zoom0, zoom1, origen]
const G = [
  ["f-vicunas", 34.5, 36, 0, 0.95, [640, 520, 620, 330], 1.05, 1.02, "35% 40%"],
  ["f-equipo", 48.85, 50.2, 0, 0.95, [1420, 560, 560, 560], 1.1, 1.13, "55% 45%"],
];
// Videos verticales como ventanas de un visor: [archivo, entrada]
const CARDS = [["v-muestreo", 30.6, 32.3], ["v-puente", 30.8, 32.3], ["v-embalse", 31.0, 32.3]];
const TEXTS = [
  [["Todo proyecto", "empieza en el territorio"], 0.5, 4.0], [["Lo leemos", "capa por capa"], 8.5, 15.55],
  [["Desafíos ambientales", "de cada proyecto"], 16.5, 20.4], [["Soluciones estratégicas", "a la medida del tuyo"], 22.4, 26.2],
  [["Ciencia", "en terreno"], 28.45, 32.1], [["Biodiversidad", "que se estudia y se cuida"], 32.7, 35.7], [["Restauramos", "ecosistemas"], 37.6, 41], [["Respaldo técnico", "y legal"], 45.45, 49.6],
  [["Todas las especialidades", "para tu proyecto"], 50.5, 53.6],
];
const LAY = [["Recursos Hídricos", 28.5], ["Limnología", 29.25], ["Suelo", 30], ["Geomática", 30.75], ["Aire & Emisiones", 31.5], ["Fauna", 32.75], ["Flora", 33.75], ["Territorio", 34.75], ["Forestal", 37.75], ["Paisaje", 38.75], ["Compensaciones", 39.75], ["Manejo de Residuos", 40.75], ["Arqueología", 45.5], ["Paleontología", 46.25], ["Geología", 47], ["Comunidades", 47.75], ["Legal Ambiental", 48.5]];
const ESP = ["Evaluación Ambiental", "Legal Ambiental", "Soluciones RCA", "Recursos Hídricos", "Limnología", "Suelo", "Geología", "Flora", "Fauna", "Forestal", "Paisaje", "Territorio", "Comunidades", "Planificación Urbana", "Arqueología", "Paleontología", "Geomática", "Aire & Emisiones", "Manejo de Residuos", "Compensaciones", "ESG"];
const STATS = [[34, "años", "de experiencia"], [260, "proyectos", "en el SEIA"], [1000, "tramitaciones", "y certificaciones"]];
const isV = (n) => !n.startsWith("f-");
let track = 10;
const vid = (id, n, a, d, m, st) => `<video id="${id}" class="clip" src="assets/video/${n}.mp4" data-start="${a}" data-duration="${r3(d)}" data-media-start="${m}" data-track-index="${track++}" muted playsinline style="${st}"></video>`;
const media = SHOTS.map(([n, a, b, , , , o, m], i) => n === "@capas"
  ? `<div class="sh" id="s${i}" data-layout-ignore><div id="iso-bg"></div><div id="iso"><div class="pl" id="p0">${vid("v" + i, "cenital-3", a, 2.4, 0, "")}</div><div class="pl" id="p1"><img src="assets/img/relieve-elqui.jpg" alt=""></div><div class="pl" id="p2"><img src="assets/img/nube-elqui.jpg" alt=""></div><div class="pl" id="p3"><img src="assets/img/curvas-elqui.png" alt=""></div></div>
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
    #panel { position: absolute; right: 64px; top: 64px; width: 430px; height: 400px; border-radius: 16px; background: rgba(8, 32, 26, 0.8); border: 2px solid rgba(127, 205, 178, 0.55); opacity: 0; overflow: hidden; }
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
