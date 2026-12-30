// Saludo de fin de año de Pablo Godoy (Grupo O2, PROSIGA y ORBE). Genera compositions/world.html e index.html.
// Los tiempos de SHOTS y SUB son segundos del video original de Pablo; I = duración de la intro.
const fs = require("fs"), path = require("path"), R = path.join(__dirname, ".."), I = 3.5, FIN = 56.0, O = I + FIN, TOTAL = 67.5;
// Inserts: [archivo, entra, sale, empresa, modo ("F" pantalla completa, "S" mitad de arriba), desde, posición, logo grande]
const IN = [
  ["p-ruta", 2.3, 3.3, "P", "F", 0, "50% 50%"], ["p-asfalto", 3.3, 4.4, "P", "F", 0.2, "50% 50%"], ["g-h-cordillera", 4.4, 7.1, "G", "S", 0, "45% 50%"],
  ["p-subestacion", 9.9, 11.62, "P", "F", 0, "50% 50%"], ["g-muestreo", 11.62, 13.1, "G", "F", 0, "50% 50%"], ["p-inspectora", 13.1, 13.95, "P", "F", 0, "50% 50%"],
  ["foto-mineria.jpg", 16.6, 18.02, "P", "F", 0, "82% 50%"], ["p-eolica", 18.02, 18.87, "P", "F", 0, "50% 50%"], ["g-humedal", 18.87, 19.63, "G", "F", 0, "50% 50%"], ["g-industria", 19.63, 20.22, "G", "F", 0, "50% 50%"], ["foto-muelle.jpg", 20.22, 21.9, "P", "F", 0, "68% 50%"],
  ["g-h-plantines", 21.9, 25.0, "G", "S", 0, "50% 50%"], ["g-salar", 25.0, 26.92, "G", "F", 0, "50% 50%"], ["p-plano", 26.92, 27.96, "P", "F", 0, "50% 50%"], ["p-costa", 27.96, 29.2, "P", "F", 0, "50% 50%"],
  ["foto-equipo.jpg", 31.65, 33.02, "P", "S", 0, "52% 60%"], ["g-h-orbe-camioneta", 33.02, 35.9, "G", "S", 0, "42% 50%"],
  ["p-solar", 38.62, 39.86, "P", "F", 0, "50% 50%"], ["g-cerro", 39.86, 41.66, "G", "F", 0.6, "50% 50%"], ["foto-camioneta-roja.jpg", 41.66, 43.7, "P", "S", 0, "70% 50%"],
  ["g-humedal", 46.72, 47.72, "G", "F", 1.6, "50% 50%", 1], ["p-camioneta", 47.72, 49.0, "P", "F", 0.2, "50% 50%", 1], ["g-h-lidar-1", 50.9, 53.35, "G", "S", 1.0, "50% 50%"],
];
// Zoom de Pablo: [desde, hasta, escala inicial, escala final]
const ZO = [[-1, 2.6, 1.0, 1.05], [7.0, 10.2, 1.3, 1.36], [13.8, 17, 1.12, 1.18], [29, 31.7, 1.0, 1.05], [35.7, 39, 1.3, 1.36], [43.5, 47, 1.06, 1.12], [48.8, 51, 1.26, 1.3], [53.2, 57, 1.1, 1.2]];
const SUB = `0.05|1.0|Cada fin de año
1.0|2.2|nos invita a reflexionar
2.2|3.3|sobre el *camino recorrido,*
3.3|4.35|los *desafíos superados*
4.35|4.9|y, por supuesto,
4.9|5.52|las *oportunidades*
5.52|6.95|que tenemos por delante.
7.35|9.05|Este año *2026*
9.05|10.06|nos ha reafirmado
10.06|11.12|que los *grandes proyectos*
11.12|11.66|se construyen
11.66|13.08|con *conocimiento,*
13.08|13.95|con *experiencia,*
13.95|14.42|*confianza*
14.42|14.96|y, por supuesto,
14.96|16.3|con su *colaboración.*
16.7|18.02|Desde la *minería,*
18.02|18.87|la *energía,*
18.87|19.63|el *medio ambiente,*
19.63|20.22|la *industria*
20.22|21.9|y la *infraestructura,*
21.95|23.38|seguimos aportando
23.38|24.42|al *desarrollo sostenible*
24.42|25.02|de nuestro país,
25.02|26.18|transformando *desafíos*
26.18|26.94|en *oportunidades*
26.94|27.98|y *proyectos*
27.98|29.1|en *realidades.*
29.38|30.6|Agradecemos
30.6|31.66|a nuestros *clientes*
31.66|32.16|por *confiar*
32.16|33.02|en nuestros equipos
33.02|34.1|y permitirnos ser parte,
34.1|34.58|por supuesto,
34.58|35.85|de sus *desafíos.*
36.0|37.6|Recibimos este año *2027*
37.6|38.62|con *optimismo,*
38.62|39.86|*energías renovadas*
39.86|40.86|y la convicción
40.86|41.66|de seguir construyendo
41.66|43.5|*juntos* un futuro mejor.
43.85|45.08|A nombre del *Grupo O2*
45.08|45.54|y las empresas
45.54|46.72|que representamos,
46.72|47.72|*ORBE Ambiental*
47.72|49.0|y *PROSIGA Ingeniería,*
49.0|49.62|les deseamos
49.62|50.88|un año lleno de *éxitos,*
50.88|51.92|*prosperidad*
51.92|53.25|y *grandes oportunidades.*
53.5|54.62|Para todos ustedes,
54.62|56.05|¡*feliz año 2027*!`.split("\n").map((l) => { const [a, b, t] = l.split("|"); return [+a, +b, t]; });
const r3 = (x) => +x.toFixed(3), X = 0.12; let track = 10;
const media = (id, f, a, d, m, pos, extra = "") => f.endsWith(".jpg") ? `<img id="${id}" src="assets/img/${f}" style="object-position:${pos}" alt="">` : `<video id="${id}" class="clip" src="assets/video/${f}.mp4" data-start="${r3(a)}" data-duration="${r3(d)}" data-media-start="${m}" data-track-index="${track++}" muted playsinline style="object-position:${pos}"></video>`;
const logo = (e) => (e === "P" ? `<img src="assets/img/logo-prosiga.png" alt="PROSIGA">` : `<img src="assets/img/logo-orbe.png" alt="ORBE">`);
const ins = IN.map(([f, a, b, e, m, s, p, big], i) => `<div class="in ${m}" id="i${i}" data-layout-ignore><div class="mv">${media("iv" + i, f, a + I - X, b - a + 2 * X, s, p)}</div><div class="${big ? "big" : "tag"} ${e}">${logo(e)}</div></div>`).join("\n    ");
const subs = SUB.map(([, , t], i) => `<div class="su" id="s${i}" data-layout-ignore><span>${t.replace(/\*([^*]+)\*/g, "<b>$1</b>")}</span></div>`).join("\n    ");
const mitades = (k, a, d, p, g, ps, gs) => `<div class="mi" id="${k}p" data-layout-ignore>${media(k + "pv", p, a, d, ps, "50% 50%")}<div class="ti P"></div><img class="lg" src="assets/img/logo-prosiga.png" alt="PROSIGA"></div>
    <div class="mi ab" id="${k}g" data-layout-ignore>${media(k + "gv", g, a, d, gs, "50% 50%")}<div class="ti G"></div><img class="lg" src="assets/img/logo-orbe.png" alt="ORBE"></div>`;
const world = `<template>
  <style>
    ${[500, 700, 800].map((w) => `@font-face { font-family: "Mont"; src: url("assets/fonts/m${w}.ttf"); font-weight: ${w}; }`).join("\n    ")}
    #root { position: absolute; inset: 0; overflow: hidden; background: #0f2440; font-family: "Mont", sans-serif; }
    #pab { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; overflow: hidden; }
    #pabv { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; transform-origin: 600px 880px; }
    #som { position: absolute; inset: 0; background: linear-gradient(to bottom, rgba(10, 24, 44, 0.5), rgba(10, 24, 44, 0) 17%, rgba(10, 24, 44, 0) 58%, rgba(10, 24, 44, 0.62) 88%); }
    .in { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; overflow: hidden; visibility: hidden; }
    .in.S { height: 960px; }
    .mv { position: absolute; inset: 0; }
    .mv video, .mv img { width: 100%; height: 100%; object-fit: cover; filter: saturate(0.95) contrast(1.05); }
    .in.F::after { content: ""; position: absolute; inset: 0; background: linear-gradient(to bottom, rgba(10, 24, 44, 0.35), rgba(10, 24, 44, 0) 22%, rgba(10, 24, 44, 0) 55%, rgba(10, 24, 44, 0.6) 90%); }
    .tag { position: absolute; left: 0; top: 200px; z-index: 2; padding: 20px 40px 20px 56px; border-radius: 0 44px 44px 0; }
    .tag img { display: block; height: 78px; }
    .tag.P, .ti.P { background: #1a385e; } .tag.G, .ti.G { background: #00806b; }
    .big { position: absolute; left: 0; right: 0; top: 640px; z-index: 2; text-align: center; } .big img { width: 720px; filter: drop-shadow(0 6px 26px rgba(10, 24, 44, 0.75)); }
    #linea { position: absolute; left: 0; top: 955px; width: 1080px; height: 10px; background: linear-gradient(to right, #3fa9f5, #2ec4a5); transform-origin: 0 50%; opacity: 0; }
    #cab { position: absolute; left: 50%; top: 150px; width: 600px; margin-left: -300px; height: 124px; border-radius: 62px; background: linear-gradient(to right, rgba(26, 56, 94, 0.94), rgba(26, 56, 94, 0.94) 42%, rgba(0, 128, 107, 0.94) 58%); display: flex; align-items: center; justify-content: space-around; padding: 0 34px; }
    #cab img { height: 74px; }
    #rot { position: absolute; left: 0; top: 330px; opacity: 0; background: linear-gradient(to right, #1a385e, #00806b); color: #fff; padding: 26px 60px 28px 60px; border-radius: 0 50px 50px 0; }
    #rot b { display: block; font-weight: 800; font-size: 56px; line-height: 64px; } #rot span { display: block; font-weight: 500; font-size: 33px; line-height: 44px; }
    .su { position: absolute; left: 30px; right: 30px; top: 1355px; height: 180px; display: flex; align-items: center; justify-content: center; text-align: center; visibility: hidden; color: #fff; font-weight: 800; font-size: 70px; line-height: 80px; letter-spacing: -0.01em; }
    .su span { filter: drop-shadow(0 3px 5px rgba(6, 16, 30, 0.75)) drop-shadow(0 0 18px rgba(6, 16, 30, 0.6)); }
    .su b { font-weight: 800; color: #7fe3c8; }
    .mi { position: absolute; left: 0; top: 0; width: 1080px; height: 1040px; overflow: hidden; visibility: hidden; clip-path: polygon(0 0, 100% 0, 100% 850px, 0 1040px); }
    .mi.ab { top: 880px; clip-path: polygon(0 154px, 100% -36px, 100% 100%, 0 100%); }
    .mi video { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
    .ti { position: absolute; inset: 0; opacity: 0.62; }
    .lg { position: absolute; left: 230px; width: 620px; }
    #ip .lg, #op .lg { top: 270px; } #ig .lg, #og .lg { top: 560px; }
    #curv { position: absolute; left: -500px; top: 880px; width: 2000px; opacity: 0; }
    #union { position: absolute; left: -40px; top: 955px; width: 1180px; height: 12px; background: linear-gradient(to right, #3fa9f5, #ffffff, #2ec4a5); transform-origin: 50% 50%; opacity: 0; }
    #anio { position: absolute; left: 90px; top: 800px; width: 900px; height: 320px; opacity: 0; display: flex; justify-content: center; align-items: center; }
    .num { font-weight: 800; font-size: 330px; line-height: 320px; color: #fff; letter-spacing: -0.03em; height: 320px; overflow: hidden; display: flex; filter: drop-shadow(0 10px 34px rgba(6, 16, 30, 0.7)); }
    .num u { display: block; height: 320px; overflow: hidden; text-decoration: none; } .num u i { display: block; font-style: normal; height: 320px; }
    #sal { position: absolute; left: 0; right: 0; top: 742px; text-align: center; color: #fff; font-weight: 700; font-size: 60px; line-height: 70px; opacity: 0; text-shadow: 0 3px 18px rgba(6, 16, 30, 0.7); }
    #fin { position: absolute; left: 0; right: 0; top: 800px; text-align: center; color: #fff; opacity: 0; } #fin img { width: 480px; filter: drop-shadow(0 5px 20px rgba(6, 16, 30, 0.6)); } #fin b { display: block; margin-top: 34px; font-weight: 800; font-size: 56px; line-height: 66px; text-shadow: 0 3px 18px rgba(6, 16, 30, 0.7); }
    .web { position: absolute; left: 0; right: 0; text-align: center; color: #fff; font-weight: 700; font-size: 42px; opacity: 0; } #w1 { top: 555px; } #w2 { top: 1735px; }
  </style>
  <div id="root" data-composition-id="world" data-start="0" data-duration="${TOTAL}" data-width="1080" data-height="1920">
    <div id="pab" data-layout-ignore><video id="pabv" class="clip" src="assets/video/pablo.mp4" data-start="${I}" data-duration="${FIN + 0.5}" data-track-index="2" muted playsinline></video><img id="pabf" src="assets/img/pablo-0.jpg" alt="" style="position:absolute;left:0;top:0;width:1080px;height:1920px;transform-origin:600px 880px"><div id="som"></div></div>
    <div id="cab" data-layout-ignore>${logo("P")}${logo("G")}</div>
    <div id="rot" data-layout-ignore><b>Pablo Godoy</b><span>Gerente de Marketing y Comunicaciones</span><span>PROSIGA · ORBE · Grupo O2</span></div>
    ${ins}
    <div id="linea" data-layout-ignore></div>
    ${subs}
    ${mitades("i", 0, I + 0.6, "m-ip", "m-ig", 0, 0)}
    ${mitades("o", O - 0.5, TOTAL - O + 0.5, "m-op", "m-og", 0, 0)}
    <div id="union" data-layout-ignore></div>
    <div id="sal">¡Feliz año nuevo!</div>
    <div id="anio" data-layout-ignore><div class="num"><u><i>2</i></u><u><i>0</i></u><u><i>2</i></u><u id="dig"><i>6</i><i>7</i></u></div></div>
    <div id="fin"><img src="assets/img/logo-o2.png" alt="Grupo O2"><b>Sigamos construyendo<br>juntos el futuro</b></div>
    <div class="web" id="w1">www.prosiga.cl</div><div class="web" id="w2">www.orbeambiental.cl</div>
  </div>
  <script>
    (() => {
      const I = ${I}, O = ${O}, TOTAL = ${TOTAL}, IN = ${JSON.stringify(IN.map((q) => [q[1], q[2], q[4], q[7] || 0]))}, ZO = ${JSON.stringify(ZO)}, SB = ${JSON.stringify(SUB.map((q) => [q[0], q[1]]))};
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
    <meta name="viewport" content="width=1080, height=1920" />
    <script src="lib/gsap.min.js"></script>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { width: 1080px; height: 1920px; overflow: hidden; background: #0f2440; }
      #root { position: relative; width: 100%; height: 100%; overflow: hidden; background: #0f2440; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${TOTAL}" data-width="1080" data-height="1920">
      <div id="world" data-composition-id="world" data-composition-src="compositions/world.html" data-start="0" data-duration="${TOTAL}" data-track-index="1" data-width="1080" data-height="1920"></div>
      <audio id="mezcla" class="clip" src="assets/mezcla.wav" data-start="0" data-duration="${TOTAL}" data-track-index="3" data-volume="1"></audio>
    </div>
    <script>
      const tl = gsap.timeline({ paused: true });
      tl.set({}, {}, ${TOTAL});
      window.__timelines["main"] = tl;
    </script>
  </body>
</html>
`);
