// Genera index.html y compositions/{titulo,captions,letras}.html. compositions/cierre.html es el cierre genérico (copiado de mentes-fiesta-amigable).
// Uso: node scripts/build.cjs   (los clips salen de scripts/clips.ps1 y la música de scripts/musica.ps1)
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const W = (f, s) => fs.writeFileSync(path.join(ROOT, f), s);
const OFF = 0.7;      // recorte inicial de la voz
const LET = 46.3;     // centro del fundido hacia las letras animadas
const OUT = 54.4;     // empieza el outro
const TOTAL = OUT + 6;
const F = 0.8;        // duración de los fundidos entre clips
const f3 = (n) => (+n).toFixed(3);

/* ---------- clips: [archivo, corte de entrada, punto de acercamiento] ---------- */
const CLIPS = [
  ['1-saludar', 0, '50% 45%'], ['2-moverse', 8.75, '45% 45%'], ['3-tocar', 15.25, '50% 55%'], ['4-jugando', 21.2, '50% 55%'],
  ['5-llorar', 27.3, '55% 60%'], ['6-livianos', 35.55, '55% 60%'], ['7-abrazo', 39.2, '50% 45%'],
];
const vids = [], tv = [];
CLIPS.forEach(([n, at, org], i) => {
  const s = i ? at - F / 2 : 0, e = (i < CLIPS.length - 1 ? CLIPS[i + 1][1] : LET) + F / 2;
  vids.push(`      <div id="esc-${i + 1}" class="esc" style="z-index:${i + 1};transform-origin:${org}"><video id="v-${i + 1}" class="clip" src="assets/video/${n}.mp4" data-start="${f3(s)}" data-duration="${f3(e - s)}" data-track-index="0" muted playsinline></video></div>`);
  if (i) tv.push(`tl.fromTo("#esc-${i + 1}", { opacity: 0 }, { opacity: 1, duration: ${F}, ease: "sine.inOut" }, ${f3(s)});`);
  tv.push(`tl.fromTo("#esc-${i + 1}", { scale: 1 }, { scale: 1.05, duration: ${f3(e - s)}, ease: "none" }, ${f3(s)});`);
});

/* ---------- piezas comunes ---------- */
const FONTS = `@font-face { font-family: "Titulo"; src: local("Times New Roman Bold Italic"), local("TimesNewRomanPS-BoldItalicMT"); }
    @font-face { font-family: "Subs"; src: url("assets/fonts/PlayfairDisplay-Italic.ttf") format("truetype"); font-weight: 400 900; }
    @font-face { font-family: "Baloo"; src: url("assets/fonts/Baloo2-800.woff2") format("woff2"); font-weight: 400 800; }
    @font-face { font-family: "Mano"; src: url("assets/fonts/PatrickHand-400.woff2") format("woff2"); font-weight: 400; }`;
const comp = (id, dur, style, body, script) => `<template>
  <style>
    ${FONTS}
    #root { position: absolute; inset: 0; overflow: hidden; pointer-events: none; }
${style}
  </style>
  <div id="root" data-composition-id="${id}" data-start="0" data-duration="${f3(dur)}" data-width="1080" data-height="1920">
${body}
  </div>
  <script>
    (function () {
      const tl = gsap.timeline({ paused: true });
      ${script}
      tl.set({}, {}, ${f3(dur)});
      window.__timelines["${id}"] = tl;
    })();
  </script>
</template>
`;
const star = (x, y, r, cls = 'est', fill = '#FFF114', extra = '') => { const k = r * 0.18; return `<path class="${cls}" d="M${x} ${y - r}Q${x + k} ${y - k} ${x + r} ${y}Q${x + k} ${y + k} ${x} ${y + r}Q${x - k} ${y + k} ${x - r} ${y}Q${x - k} ${y - k} ${x} ${y - r}Z" fill="${fill}" ${extra}/>`; };

/* ---------- título (la primera frase de la voz) ---------- */
const T_END = 3.95;
W('compositions/titulo.html', comp('titulo', T_END, `    #tit { position: absolute; left: 0; right: 0; top: 780px; text-align: center; font-family: "Titulo", serif; font-size: 92px; line-height: 84px; letter-spacing: -0.05em; color: #fbf3a6; text-shadow: 0 3px 24px rgba(0, 0, 0, 0.7), 0 1px 5px rgba(0, 0, 0, 0.55); white-space: nowrap; }
    #som { position: absolute; left: 0; top: 520px; width: 1080px; height: 700px; background: radial-gradient(closest-side, rgba(0, 0, 0, 0.5), rgba(0, 0, 0, 0.3) 55%, rgba(0, 0, 0, 0)); }
    #bri { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; filter: drop-shadow(0 2px 8px rgba(0, 0, 0, 0.45)); }`,
`    <div id="caja"><div id="som" data-layout-ignore></div><div id="tit">Todo proceso<br />comienza con un saludo</div>
    <svg id="bri" viewBox="0 0 1080 1920" data-layout-ignore>${star(300, 778, 24, 'est', '#fbf3a6')}${star(264, 822, 11, 'est', '#fbf3a6')}${star(850, 972, 17, 'est', '#fbf3a6')}</svg></div>`,
`tl.fromTo("#caja", { scale: 1, transformOrigin: "50% 48%" }, { scale: 1.04, duration: ${T_END}, ease: "none" }, 0);
      tl.fromTo("#bri .est", { scale: 0.55, opacity: 0.5, transformOrigin: "50% 50%" }, { scale: 1.1, opacity: 1, duration: 0.6, stagger: { each: 0.22, repeat: 5, yoyo: true }, ease: "sine.inOut" }, 0);
      tl.to("#caja", { opacity: 0, duration: 0.45, ease: "sine.inOut" }, ${f3(T_END - 0.47)});`));

/* ---------- subtítulos ---------- */
const words = JSON.parse(fs.readFileSync(path.join(ROOT, '_transcript', 'psico.json'), 'utf8')).segments.flatMap((s) => s.words).map((w) => ({ t: w.word.trim(), s: w.start - OFF, e: w.end - OFF }));
const norm = (t) => t.toLowerCase().replace(/[.,]/g, '');
// "-" = no se subtitula: lo dicen el título o las letras del cierre
const PH = ['-Todo proceso comienza con un saludo,', 'con abrir la puerta', 'y hacer espacio', 'para que te sientas', 'bienvenido y bienvenida.',
  'A veces,', 'sanar es moverse,', 'soltar el cuerpo', 'y encontrar regulación', 'a través del juego.',
  'Otras, tocar,', 'crear y darle forma', 'a lo que cuesta', 'poner en palabras.',
  'Es compartir risas,', 'celebrar avances', 'y recordar que', 'también hay espacio', 'para disfrutar.',
  'Y cuando toca llorar,', 'es acompañar', 'en silencio,', 'sostener sin juicios', 'y estar ahí', 'en los días', 'más pesados,', 'hasta volver a respirar', 'un poco más livianos.',
  'Hoy, despedimos', 'este año', 'con el corazón lleno,', 'gracias a cada paciente,', 'a cada familia', 'por su proceso',
  '-y por la confianza depositada en nosotras.', '-Les deseamos un cierre de año muy amoroso.'];
let k = 0;
const G = PH.map((p) => {
  const mute = p[0] === '-', l = (mute ? p.slice(1) : p).split(' '), w = words.slice(k, k + l.length);
  if (!l.every((x, j) => w[j] && norm(w[j].t) === norm(x))) throw new Error('No calza: ' + p + ' // ' + w.map((x) => x.t).join(' '));
  k += l.length;
  return { mute, l, s: w[0].s - 0.06, e: w[w.length - 1].e + 0.35 };
});
if (k !== words.length) throw new Error('Sobran palabras');
G.forEach((g, i) => { const n = G[i + 1]; if (n) g.e = Math.min(g.e, n.s - 0.01); });
const caps = G.filter((g) => !g.mute), tc = [];
const rows = caps.map((g, i) => {
  tc.push(`tl.fromTo("#s-${i}", { opacity: 0 }, { opacity: 1, duration: 0.18, ease: "sine.out" }, ${f3(g.s)});`);
  tc.push(`tl.to("#s-${i}", { opacity: 0, duration: 0.14, ease: "sine.inOut" }, ${f3(g.e - 0.15)});`);
  return `    <div id="cap-${i}" class="clip cap" data-start="${f3(g.s)}" data-duration="${f3(g.e - g.s)}" data-track-index="1"><div id="s-${i}" class="st">${g.l.join(' ')}</div></div>`;
}).join('\n');
W('compositions/captions.html', comp('captions', TOTAL, `    .cap { position: absolute; left: 0; right: 0; top: 1268px; }
    .st { text-align: center; font-family: "Subs", serif; font-weight: 700; font-size: 64px; line-height: 80px; letter-spacing: -0.01em; color: #ffffff; white-space: nowrap; text-shadow: 0 2px 16px rgba(0, 0, 0, 0.8), 0 1px 4px rgba(0, 0, 0, 0.55); }`, rows, tc.join('\n      ')));

/* ---------- letras animadas del cierre (estilo del centro) ---------- */
const L0 = LET - F / 2, LD = OUT + 0.75 - L0; // sigue un poco bajo la entrada del outro
const at = (v) => f3(v - L0);                 // tiempo del video -> tiempo de esta escena
const wd = (t, from = 40) => { const w = words.find((x) => x.s > from && norm(x.t) === t); if (!w) throw new Error(t); return w.s - 0.05; };
const heart = (x, y, s) => `M${x} ${y + 34 * s}C${x - 60 * s} ${y - 4 * s} ${x - 42 * s} ${y - 46 * s} ${x - 18 * s} ${y - 40 * s}C${x - 6 * s} ${y - 37 * s} ${x} ${y - 26 * s} ${x} ${y - 20 * s}C${x} ${y - 26 * s} ${x + 6 * s} ${y - 37 * s} ${x + 18 * s} ${y - 40 * s}C${x + 42 * s} ${y - 46 * s} ${x + 60 * s} ${y - 4 * s} ${x} ${y + 34 * s}Z`;
const SUELO = 1720;
// [x, alto del cuerpo, ancho, radio de cabeza, color, piel, pelo, tipo de pelo]
const GENTE = [
  [142, 300, 124, 60, '#519A8C', '#c98d63', '#2A2A29', 'corto'],
  [336, 190, 100, 52, '#FFF114', '#f0c9a3', '#8d4a2b', 'coletas'],
  [540, 330, 132, 62, '#EA278D', '#e2ab82', '#2A2A29', 'largo'],
  [744, 170, 98, 52, '#F28735', '#8d5a3b', '#2A2A29', 'rulos'],
  [938, 290, 124, 60, '#C95B84', '#f0c9a3', '#b5702f', 'tomate'],
];
const brazos = [], tb = [];
const gente = GENTE.map(([x, h, w, r, col, piel, pelo, tipo], i) => {
  const top = SUELO - h, cy = top - r + 14, sh = top + 52;
  const P = { corto: `<path class="tr" d="M${x - r - 3} ${cy}Q${x - r} ${cy - r - 18} ${x} ${cy - r - 14}Q${x + r} ${cy - r - 18} ${x + r + 3} ${cy}Q${x + r * 0.5} ${cy - r * 0.5} ${x} ${cy - r * 0.55}Q${x - r * 0.6} ${cy - r * 0.5} ${x - r - 3} ${cy}Z" fill="${pelo}"/>`,
    coletas: `<path class="tr" d="M${x - r - 3} ${cy - 4}Q${x - r} ${cy - r - 14} ${x} ${cy - r - 10}Q${x + r} ${cy - r - 14} ${x + r + 3} ${cy - 4}Q${x} ${cy - r * 0.75} ${x - r - 3} ${cy - 4}Z" fill="${pelo}"/>`,
    largo: `<path class="tr" d="M${x - r - 4} ${cy + 6}Q${x - r - 2} ${cy - r - 18} ${x} ${cy - r - 14}Q${x + r + 2} ${cy - r - 18} ${x + r + 4} ${cy + 6}Q${x + r * 0.6} ${cy - r * 0.7} ${x - 4} ${cy - r * 0.62}Q${x - r * 0.7} ${cy - r * 0.4} ${x - r - 4} ${cy + 6}Z" fill="${pelo}"/>` };
  P.tomate = P.corto; P.rulos = [-1, -0.55, 0, 0.55, 1].map((d) => `<circle class="tr" cx="${x + d * r * 0.86}" cy="${(cy - r * (1.02 - Math.abs(d) * 0.5)).toFixed(1)}" r="21" fill="${pelo}"/>`).join('');
  const atras = tipo === 'largo' ? `<path class="tr" d="M${x - r - 8} ${cy - 10}Q${x - r - 16} ${cy + r + 40} ${x - r + 4} ${cy + r + 48}H${x + r - 4}Q${x + r + 16} ${cy + r + 40} ${x + r + 8} ${cy - 10}Z" fill="${pelo}"/>`
    : tipo === 'coletas' ? [-1, 1].map((d) => `<ellipse class="tr" cx="${x + d * (r + 16)}" cy="${cy + 2}" rx="17" ry="28" fill="${pelo}"/>`).join('')
    : tipo === 'tomate' ? `<circle class="tr" cx="${x}" cy="${cy - r - 26}" r="26" fill="${pelo}"/>` : '';
  // brazos: toman la mano del vecino; después suben a celebrar
  [-1, 1].forEach((d) => {
    const v = GENTE[i + d], ax = x + d * (w / 2 - 20), hx = v ? (x + v[0]) / 2 : x + d * (w / 2 + 34), hy = v ? 1624 : 1650;
    const ux = v ? x + d * (w / 2 + 14) : x + d * (w / 2 + 8), uy = cy - r - 4;
    const id = `br-${i}-${d < 0 ? 'a' : 'b'}`;
    brazos.push(`<g class="${id}"><line class="ti" x1="${ax}" y1="${sh}" x2="${hx}" y2="${hy}"/><line class="mg" x1="${ax}" y1="${sh}" x2="${hx}" y2="${hy}" stroke="${col}"/></g><circle id="${id}" class="tr" cx="${hx}" cy="${hy}" r="15" fill="${piel}"/>`);
    tb.push([id, ux, uy, i]);
  });
  return `<g id="pe-${i}" class="pers"><g id="ca-${i}">${atras}</g><path d="M${x - w / 2} ${SUELO}V${top + w / 2}Q${x - w / 2} ${top} ${x} ${top}Q${x + w / 2} ${top} ${x + w / 2} ${top + w / 2}V${SUELO}Z" fill="#fff"/><path d="M${x - w / 2 + 8} ${SUELO}V${top + w / 2 + 6}Q${x - w / 2 + 8} ${top + 6} ${x + 8} ${top + 6}Q${x + w / 2 + 8} ${top + 6} ${x + w / 2 + 8} ${top + w / 2 + 6}V${SUELO}Z" fill="${col}"/><path class="tr" d="M${x - w / 2} ${SUELO}V${top + w / 2}Q${x - w / 2} ${top} ${x} ${top}Q${x + w / 2} ${top} ${x + w / 2} ${top + w / 2}V${SUELO}Z" fill="none"/>`
    + `<circle class="tr" cx="${x}" cy="${cy}" r="${r}" fill="${piel}"/>${P[tipo]}<path class="tr" d="M${x - 29} ${cy + 8}q8 -11 16 0M${x + 13} ${cy + 8}q8 -11 16 0" fill="none" style="stroke-width:5"/><path class="tr" d="M${x - 15} ${cy + 25}q15 17 30 0" fill="none" style="stroke-width:5"/><circle cx="${x - 34}" cy="${cy + 23}" r="8" fill="#EA278D" opacity="0.35"/><circle cx="${x + 34}" cy="${cy + 23}" r="8" fill="#EA278D" opacity="0.35"/></g>`;
}).join('');
// fuegos artificiales de trazo: [x, y, radio, color, entra]
const FUE = [[186, 330, 112, '#EA278D', 50.0], [860, 500, 100, '#F28735', 50.45], [112, 1120, 70, '#519A8C', 51.2], [968, 1115, 74, '#EA278D', 51.75], [200, 560, 70, '#F28735', 52.4], [330, 420, 58, '#519A8C', 52.9]];
const fuegos = FUE.map(([x, y, r, c], i) => `<g id="fu-${i}">${Array.from({ length: 10 }, (_, j) => { const a = j * Math.PI / 5, q = j % 2 ? 0.74 : 1; return `<line class="ra" x1="${(x + Math.cos(a) * r * 0.34).toFixed(1)}" y1="${(y + Math.sin(a) * r * 0.34).toFixed(1)}" x2="${(x + Math.cos(a) * r * q).toFixed(1)}" y2="${(y + Math.sin(a) * r * q).toFixed(1)}" stroke="${c}"/>`; }).join('')}<circle cx="${x}" cy="${y}" r="${r * 0.12}" fill="${c}"/></g>`).join('');
// corazones y papelitos que caen (posiciones fijas)
const PAP = Array.from({ length: 20 }, (_, i) => { const r = (n) => { const v = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453; return v - Math.floor(v); }; return { x: i % 4 < 2 ? 40 + r(1) * 170 : 870 + r(1) * 170, d: r(2) * 1.6, g: (r(3) - 0.5) * 90, s: 0.28 + r(4) * 0.22, c: ['#EA278D', '#F28735', '#519A8C', '#FFF114', '#C95B84'][i % 5], v: 3 + r(5) * 1.4 }; });
const papel = PAP.map((p, i) => `<g id="pa-${i}" class="pap">${i % 2 ? `<path d="${heart(p.x, -60, p.s * 1.3)}" fill="${p.c}" class="tr" style="stroke-width:3.5"/>` : `<circle cx="${p.x}" cy="-60" r="${p.s * 30}" fill="${p.c}" class="tr" style="stroke-width:3.5"/>`}</g>`).join('');

const B = wd('les'), tl2 = [];
const pal = (sel, t) => tl2.push(`tl.fromTo("${sel}", { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 0.45, ease: "power2.out" }, ${at(t)});`);
tl2.push(`tl.fromTo("#todo", { opacity: 0 }, { opacity: 1, duration: ${F}, ease: "sine.inOut" }, 0);`);
tl2.push(`tl.fromTo(".man", { scale: 0.6 }, { scale: 1, duration: 1.4, stagger: 0.12, ease: "power2.out" }, 0);`);
tl2.push(`tl.fromTo("#piso", { strokeDashoffset: 1200 }, { strokeDashoffset: 0, duration: 1.1, ease: "power2.inOut" }, 0.1);`);
GENTE.forEach((g, i) => {
  const o = `transformOrigin: "50% 100%"`, orden = [0.45, 0.2, 0, 0.2, 0.45][i];
  tl2.push(`tl.fromTo("#pe-${i}", { y: 640 }, { y: 0, duration: 0.8, ease: "power3.out" }, ${f3(0.15 + orden)});`);
  // saltito de celebración, siempre desde el suelo
  tl2.push(`tl.fromTo("#pe-${i}", { scaleY: 1, ${o} }, { scaleY: 1.045, duration: 0.42, repeat: 7, yoyo: true, ease: "sine.inOut", immediateRender: false }, ${at(B + 0.35 + orden * 0.4)});`);
});
tl2.push(`tl.fromTo("#brazos", { opacity: 0 }, { opacity: 1, duration: 0.35, ease: "sine.out" }, ${at(47.35)});`);
tb.forEach(([id, ux, uy, i]) => {
  const t = at(B + 0.2 + Math.abs(i - 2) * 0.1);
  tl2.push(`tl.to(".${id} line", { attr: { x2: ${ux}, y2: ${uy} }, duration: 0.65, ease: "back.out(1.3)" }, ${t});`, `tl.to("#${id}", { attr: { cx: ${ux}, cy: ${uy} }, duration: 0.65, ease: "back.out(1.3)" }, ${t});`);
});
pal('#a1', wd('por', 46.2)); pal('#a2', wd('confianza')); pal('#a3', wd('depositada'));
tl2.push(`tl.fromTo("#raya", { scaleX: 0 }, { scaleX: 1, duration: 0.6, ease: "power2.out" }, ${at(wd('confianza') + 0.35)});`);
tl2.push(`tl.fromTo("#cor", { scale: 0, transformOrigin: "50% 50%" }, { scale: 1, duration: 0.6, ease: "back.out(1.8)" }, ${at(47.0)});`);
tl2.push(`tl.to("#ta", { opacity: 0, duration: 0.3, ease: "sine.inOut" }, ${at(B - 0.32)});`);
tl2.push(`tl.to("#cor", { y: -646, scale: 1.55, duration: 1.0, ease: "power2.inOut" }, ${at(B - 0.2)});`);
tl2.push(`tl.fromTo("#lat", { scale: 1, transformOrigin: "50% 50%" }, { scale: 1.08, duration: 0.4, repeat: ${Math.floor((LD - 1.6) / 0.4)}, yoyo: true, ease: "sine.inOut" }, 1.4);`);
pal('#b1', wd('les')); pal('#b2', wd('cierre')); pal('#b3', wd('muy'));
tl2.push(`tl.fromTo("#fon", { scaleX: 0.92, transformOrigin: "50% 50%" }, { scaleX: 1, duration: 0.45, ease: "power2.out" }, ${at(wd('muy') - 0.05)});`);
FUE.forEach(([, , , , t], i) => tl2.push(`tl.fromTo("#fu-${i}", { scale: 0.1, opacity: 0, transformOrigin: "50% 50%" }, { scale: 1, opacity: 1, duration: 0.55, ease: "power3.out" }, ${at(t)});`, `tl.to("#fu-${i}", { scale: 1.12, opacity: 0, duration: 0.8, ease: "sine.in" }, ${at(t + 0.95)});`));
PAP.forEach((p, i) => tl2.push(`tl.fromTo("#pa-${i}", { y: 0, x: 0, rotation: 0, transformOrigin: "50% 50%" }, { y: 2050, x: ${p.g.toFixed(0)}, rotation: ${(p.g * 1.4).toFixed(0)}, duration: ${p.v.toFixed(2)}, ease: "sine.in" }, ${at(B + 0.4 + p.d)});`));

W('compositions/letras.html', comp('letras', LD, `    .tr { stroke: #2a2a29; stroke-width: 6; stroke-linecap: round; stroke-linejoin: round; }
    .ti { stroke: #2a2a29; stroke-width: 40; stroke-linecap: round; }
    .mg { stroke-width: 28; stroke-linecap: round; }
    .ra { stroke-width: 9; stroke-linecap: round; }
    #todo { position: absolute; inset: 0; background: #fff9f1; }
    .man { position: absolute; border-radius: 50%; }
    #dib { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; }
    .bl { position: absolute; left: 0; right: 0; text-align: center; white-space: nowrap; color: #2a2a29; }
    .mano { font-family: "Mano", cursive; font-size: 84px; line-height: 90px; color: #2f6e62; }
    .bal { font-family: "Baloo", sans-serif; font-weight: 800; }
    #a2 { margin-top: 26px; font-size: 168px; line-height: 160px; color: #c2156f; }
    #raya { width: 720px; height: 14px; border-radius: 14px; background: #f28735; margin: 0 auto 14px; transform-origin: 0 50%; }
    #a3 { font-size: 78px; line-height: 90px; }
    #b2 { font-size: 142px; line-height: 146px; }
    #b3 { position: relative; width: 800px; height: 168px; margin: 14px auto 0; }
    #fon { position: absolute; inset: 0; background: #c2156f; border: 6px solid #2a2a29; border-radius: 84px; }
    #b3 span { position: absolute; left: 0; right: 0; top: 14px; font-size: 118px; line-height: 146px; color: #ffffff; }`,
`    <div id="todo">
      <div class="man" style="left:-120px;top:150px;width:460px;height:460px;background:#fce4f0" data-layout-ignore></div>
      <div class="man" style="left:760px;top:640px;width:420px;height:420px;background:#fdebdd" data-layout-ignore></div>
      <div class="man" style="left:-160px;top:1040px;width:480px;height:480px;background:#fffbc2" data-layout-ignore></div>
      <div class="man" style="left:700px;top:1300px;width:520px;height:520px;background:#e3f1ee" data-layout-ignore></div>
      <svg id="dib" viewBox="0 0 1080 1920" data-layout-ignore>
        ${papel}${fuegos}
        ${gente}
        <path d="M-20 ${SUELO}H1100V1940H-20Z" fill="#e3f1ee"/>
        <g id="brazos">${brazos.join('')}</g>
        <path id="piso" class="tr" d="M-20 ${SUELO}H1100" fill="none" stroke-dasharray="1200"/>
        <g id="cor"><g id="lat"><path d="${heart(540, 1080, 1.55)}" fill="#fff"/><path d="${heart(549, 1088, 1.55)}" fill="#EA278D"/><path class="tr" d="${heart(540, 1080, 1.55)}" fill="none"/></g></g>
      </svg>
      <div id="ta" class="bl" style="top:470px"><div id="a1" class="mano">y por la</div><div id="a2" class="bal">confianza</div><div id="raya" data-layout-ignore></div><div id="a3" class="bal">depositada en nosotras</div></div>
      <div id="tb" class="bl" style="top:590px"><div id="b1" class="mano">Les deseamos un</div><div id="b2" class="bal">cierre de año</div><div id="b3" class="bal"><div id="fon" data-layout-ignore></div><span>muy amoroso</span></div></div>
    </div>`, tl2.join('\n      ')));

/* ---------- sonidos: solo los del outro, los mismos del video de Natalia ---------- */
const SFX = [['whoosh.mp3', OUT + 0.02, 1.25, 1.15, 0.3, 0.2], ['campana.mp3', OUT + 0.8, 0, 1.6, 0.25, 0.4], ['pop.wav', OUT + 1.5, 0, 0.55, 0.22, 0.15]];
const audios = SFX.map(([f, t, ms, d, v, fo], i) => `      <audio id="sfx-${i}" class="clip" src="assets/sfx/${f}" data-start="${f3(t)}" data-duration="${d}" data-track-index="${10 + i}" data-volume="${v}"${ms ? ` data-media-start="${ms}"` : ''} data-fade-out="${fo}"></audio>`).join('\n');
const host = (id, start, dur, tr, kind) => `      <div id="${id}" data-composition-id="${id}" data-composition-src="compositions/${id}.html" data-start="${f3(start)}" data-duration="${f3(dur)}" data-track-index="${tr}" data-track-kind="${kind}" data-width="1080" data-height="1920"></div>`;
W('index.html', `<!doctype html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1080, height=1920" />
    <script src="lib/gsap.min.js"></script>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { margin: 0; width: 1080px; height: 1920px; overflow: hidden; background: #000000; }
      #root { position: relative; width: 100%; height: 100%; overflow: hidden; background: #000000; }
      #tomas { position: absolute; inset: 0; z-index: 1; }
      .esc { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; }
      .esc video { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; object-fit: cover; }
      #velo { position: absolute; left: 0; top: 1130px; width: 1080px; height: 360px; z-index: 2; background: linear-gradient(to bottom, rgba(0, 0, 0, 0), rgba(0, 0, 0, 0.3) 50%, rgba(0, 0, 0, 0)); }
      #titulo { z-index: 3; } #captions { z-index: 4; } #letras { z-index: 5; } #cierre { z-index: 7; }
      #sello { position: absolute; left: 800px; top: 45px; width: 260px; height: 260px; border-radius: 50%; background: #ffffff; overflow: hidden; z-index: 6; }
      #sello img { position: absolute; left: 13px; top: 13px; width: 234px; height: 234px; display: block; border-radius: 50%; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${TOTAL}" data-width="1080" data-height="1920">
      <div id="tomas">
${vids.join('\n')}
      </div>
      <div id="velo" data-layout-ignore></div>
      <div id="sello" data-layout-ignore><img src="assets/img/logo.jpg" alt="Mentes en Movimiento" /></div>
${host('titulo', 0, T_END, 1, 'graphics')}
${host('captions', 0, TOTAL, 2, 'captions')}
${host('letras', L0, LD, 3, 'graphics')}
${host('cierre', OUT, 6, 4, 'graphics')}
      <audio id="voz" class="clip" src="assets/voz.wav" data-start="0" data-duration="52.8" data-track-index="5" data-volume="1"></audio>
      <audio id="musica" class="clip" src="assets/musica.wav" data-start="0" data-duration="${TOTAL}" data-track-index="6" data-volume="1"></audio>
${audios}
    </div>
    <script>
      const tl = gsap.timeline({ paused: true });
      ${tv.join('\n      ')}
      tl.set({}, {}, ${TOTAL});
      window.__timelines["main"] = tl;
    </script>
  </body>
</html>
`);
W('package.json', JSON.stringify({ name: 'mentes-fin-de-ano', private: true, type: 'module', scripts: { dev: 'npx --yes hyperframes@0.9.13 preview', check: 'npx --yes hyperframes@0.9.13 check', render: 'npx --yes hyperframes@0.9.13 render' } }, null, 2));
W('meta.json', JSON.stringify({ id: 'mentes-fin-de-ano', name: 'mentes-fin-de-ano' }));
console.log('subtítulos', caps.length, '| total', TOTAL, '| letras desde', L0, '| "les" en', B.toFixed(2));
