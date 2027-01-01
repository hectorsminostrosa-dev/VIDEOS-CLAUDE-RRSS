// Genera index.html y compositions/{textos,captions,cierre}.html, y el proyecto aparte ..\mentes-cierre (cierre genérico reutilizable).
// Uso: node scripts/build.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const FIN = 58.9; // empieza el cierre (la última palabra termina a los 58,84 s)
const DC = 6; // duración del cierre
const TOTAL = FIN + DC;

/* ---------- ilustraciones: trazo tinta grueso + mancha de color desplazada (manual de marca) ---------- */
const C = { mag: '#EA278D', magp: '#C2156F', mags: '#FCE4F0', nar: '#F28735', nars: '#FDEBDD', ver: '#519A8C', verp: '#2F6E62', vers: '#E3F1EE', ama: '#FFF114', mal: '#C95B84', tinta: '#2A2A29' };
const sh = (el, fill, dx = 7, dy = 6, under = '#fff') => `<${el} fill="${under}"/><g transform="translate(${dx} ${dy})"><${el} fill="${fill}"/></g><${el} fill="none" class="tr"/>`;
const ln = (d, extra = '') => `<path d="${d}" fill="none" class="tr" ${extra}/>`;
const star = (x, y, r, f = C.ama) => { const k = r * 0.18; return `<path class="tr est" d="M${x} ${y - r}Q${x + k} ${y - k} ${x + r} ${y}Q${x + k} ${y + k} ${x} ${y + r}Q${x - k} ${y + k} ${x - r} ${y}Q${x - k} ${y - k} ${x} ${y - r}Z" fill="${f}" style="stroke-width:4"/>`; };
const heart = (x, y, s) => `path d="M${x} ${y + 34 * s}C${x - 60 * s} ${y - 4 * s} ${x - 42 * s} ${y - 46 * s} ${x - 18 * s} ${y - 40 * s}C${x - 6 * s} ${y - 37 * s} ${x} ${y - 26 * s} ${x} ${y - 20 * s}C${x} ${y - 26 * s} ${x + 6 * s} ${y - 37 * s} ${x + 18 * s} ${y - 40 * s}C${x + 42 * s} ${y - 46 * s} ${x + 60 * s} ${y - 4 * s} ${x} ${y + 34 * s}Z"`;
const ICON = {
  regalo: sh('rect x="38" y="92" width="124" height="84" rx="8"', C.mag) + sh('rect x="28" y="66" width="144" height="32" rx="8"', C.nar, 5, 4) + ln('M100 66V176') + sh('path d="M100 64C70 62 52 40 66 28C82 16 98 40 100 64Z"', C.ver, 4, 3) + sh('path d="M100 64C130 62 148 40 134 28C118 16 102 40 100 64Z"', C.ver, 4, 3) + star(172, 36, 18),
  calendario: sh('rect x="30" y="44" width="140" height="130" rx="14"', C.vers) + `<path d="M30 82V58Q30 44 44 44H156Q170 44 170 58V82Z" fill="${C.mag}" class="tr"/>` + ln('M66 30V56M134 30V56') + [[62, 108], [100, 108], [138, 108], [62, 142]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8" fill="${C.tinta}"/>`).join('') + ln('M92 142L106 156L140 124', `style="stroke:${C.nar};stroke-width:11"`),
  parlante: sh('path d="M28 80H58L104 44V156L58 120H28Z"', C.nar) + ['M124 78Q138 100 124 122', 'M144 60Q168 100 144 140', 'M164 42Q198 100 164 158'].map((d, i) => `<path class="tr onda" d="${d}" fill="none" style="stroke:${[C.magp, C.mag, C.mal][i]};stroke-width:9"/>`).join(''),
  auriculares: ln('M46 112C40 14 160 14 154 112', 'style="stroke-width:17"') + `<path d="M46 112C40 14 160 14 154 112" fill="none" stroke="${C.ama}" stroke-width="6"/>` + sh('rect x="26" y="96" width="42" height="72" rx="20"', C.ver) + sh('rect x="132" y="96" width="42" height="72" rx="20"', C.ver) + star(100, 116, 18),
  carpa: sh('path d="M100 34L172 168H28Z"', C.ver) + `<path d="M100 84L130 168H70Z" fill="${C.mags}" class="tr"/>` + ln('M100 34L90 16M100 34L110 16') + sh('ellipse cx="100" cy="160" rx="34" ry="12"', C.nar, 3, 3) + `<path d="M158 30A20 20 0 1 0 176 58A16 16 0 0 1 158 30Z" fill="${C.ama}" class="tr" style="stroke-width:4"/>` + star(34, 60, 14),
  juguetes: sh('rect x="22" y="58" width="112" height="112" rx="26"', C.mag) + [[52, 88, C.ama], [104, 88, C.nar], [52, 140, C.nar], [104, 140, C.ama], [78, 114, '#fff']].map(([x, y, f]) => `<circle class="tr bur" cx="${x}" cy="${y}" r="14" fill="${f}" style="stroke-width:4"/>`).join('') + `<g class="gira" style="transform-origin:150px 58px">${[0, 120, 240].map((a) => `<g transform="rotate(${a} 150 58)"><circle cx="150" cy="30" r="17" fill="${C.ver}" class="tr" style="stroke-width:5"/></g>`).join('')}<circle cx="150" cy="58" r="13" fill="#fff" class="tr" style="stroke-width:5"/></g>`,
  plato: sh('circle cx="104" cy="104" r="62"', C.vers) + `<circle cx="104" cy="104" r="42" fill="#fff" class="tr" style="stroke-width:4"/>` + sh('path d="M104 88C90 76 74 88 78 106C82 126 96 132 104 126C112 132 126 126 130 106C134 88 118 76 104 88Z"', C.nar, 4, 3) + ln('M104 88Q104 76 114 70') + ln('M20 44V80Q20 92 28 92Q36 92 36 80V44M28 44V168') + ln('M184 168V44Q170 66 174 104H184'),
  corazon: `<g class="late" style="transform-origin:96px 104px">${sh(heart(96, 106, 1.5), C.mag, 8, 7)}</g>` + `${sh(heart(160, 52, 0.55), C.nar, 4, 3)}` + star(32, 160, 15),
  globos: ln('M66 104Q72 140 98 176M134 96Q128 140 98 176') + sh('ellipse cx="64" cy="66" rx="34" ry="40"', C.ver) + sh('ellipse cx="136" cy="60" rx="34" ry="40"', C.mag) + `<path d="M64 106L56 116H72ZM136 100L128 110H144Z" fill="${C.tinta}" class="tr" style="stroke-width:4"/>` + star(166, 138, 17) + star(30, 148, 13),
  personas: `<g class="late" style="transform-origin:100px 46px">${sh(heart(100, 48, 0.75), C.mag, 5, 4)}</g>` + [[44, C.ver, '#8d5a3b'], [100, C.nar, '#f0c9a3'], [156, C.mal, '#c98d63']].map(([x, f, s]) => sh(`path d="M${x - 24} 178V146Q${x - 24} 124 ${x} 124Q${x + 24} 124 ${x + 24} 146V178Z"`, f, 5, 3) + `<circle cx="${x}" cy="106" r="17" fill="${s}" class="tr" style="stroke-width:5"/>`).join(''),
  web: '<circle cx="50" cy="50" r="34" fill="none" class="tr"/><ellipse cx="50" cy="50" rx="14" ry="34" fill="none" class="tr"/><path d="M17 50H83" class="tr"/>',
  ig: '<rect x="17" y="17" width="66" height="66" rx="20" fill="none" class="tr"/><circle cx="50" cy="50" r="15" fill="none" class="tr"/><circle cx="68" cy="32" r="4.5" fill="#2A2A29"/>',
  wa: '<path d="M18 83L24 63A34 34 0 1 1 37 76Z" fill="none" class="tr"/><path d="M39 35C35 38 35 45 42 54C50 63 59 67 64 62L66 57L56 52L52 56Q46 53 44 47L48 43L44 34Z" fill="#2A2A29"/>',
};
const svg = (n, b = 200) => `<svg viewBox="0 0 ${b} ${b}">${ICON[n]}</svg>`;

/* ---------- tarjetas: [entra, sale, ilustración, rótulo, línea 1, línea 2, top, color de la mancha] ---------- */
const ALTO = 330;
const CARDS = [
  [6.75, 10.35, 'regalo', '', 'Tips para una', '<b>fiesta amigable</b>', 1095, C.mags],
  [13.4, 16.15, 'calendario', 'Tip 1', 'Anticipa los <b>cambios</b>', 'en la rutina', ALTO, C.mags],
  [20.4, 22.35, 'parlante', 'Tip 2', '¿Un espacio', '<b>muy ruidoso</b>?', ALTO, C.nars],
  [23.7, 26.3, 'auriculares', 'Tip 2', 'Protectores', '<b>auriculares</b>', ALTO, C.vers],
  [28.9, 33.15, 'carpa', 'Muy importante', 'Un espacio para', '<b>descansar</b> y regularse', ALTO, C.vers],
  [36.1, 39.6, 'juguetes', 'Para ayudarles', 'Juguetes', '<b>sensoriales</b>', ALTO, C.mags],
  [41.7, 45.2, 'plato', 'Respetar', 'Sus preferencias', '<b>alimentarias</b>', ALTO, C.vers],
  [46.95, 51.85, 'corazon', 'Respetar', 'Abrazos y besos,', '<b>solo si lo desean</b>', ALTO, C.mags],
  [53.25, 55.4, 'globos', '', 'No todos celebramos', 'de la <b>misma manera</b>', ALTO, C.nars],
  [57.6, 59.6, 'personas', '', '<b>Respeto</b>', 'e <b>inclusión</b>', ALTO, C.mags],
];
/* ---------- zooms a Natalia en el plano de la mesa: [entra, sale, escala, x, y del punto que queda al centro, y en pantalla] ---------- */
const ZOOMS = [
  [17.3, 20.15, 1.75, 545, 1000, 850],
  [23.45, 26.35, 1.75, 600, 1000, 850],
  [33.4, 35.8, 1.8, 560, 1000, 850],
];

const T = [], tc = [];
const css3 = `.tr { stroke: #2a2a29; stroke-width: 6; stroke-linecap: round; stroke-linejoin: round; }`;
const FONTS = `@font-face { font-family: "Baloo"; src: url("assets/fonts/Baloo2-800.woff2") format("woff2"); font-weight: 400 800; }
    @font-face { font-family: "Atkinson"; src: url("assets/fonts/AtkinsonHyperlegible-700.woff2") format("woff2"); font-weight: 700; }
    @font-face { font-family: "Mano"; src: url("assets/fonts/PatrickHand-400.woff2") format("woff2"); font-weight: 400; }`;

const cards = CARDS.map(([a, b, ic, kick, l1, l2, top, tint], i) => {
  const d = b - a, n = Math.max(1, Math.ceil(d / 0.8));
  T.push(`tl.fromTo("#t-${i}", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.35, ease: "power2.out" }, ${a});`);
  T.push(`tl.fromTo("#i-${i}", { scale: 0.5, rotation: -10 }, { scale: 1, rotation: 0, duration: 0.55, ease: "back.out(1.8)" }, ${(a + 0.05).toFixed(2)});`);
  T.push(`tl.fromTo("#r-${i}", { scaleX: 0 }, { scaleX: 1, duration: 0.45, ease: "power2.out" }, ${(a + 0.35).toFixed(2)});`);
  if (ic === 'parlante') T.push(`tl.fromTo("#i-${i} .onda", { opacity: 0.15 }, { opacity: 1, duration: 0.18, stagger: { each: 0.12, repeat: ${n * 2}, yoyo: true }, ease: "sine.inOut" }, ${a + 0.2});`);
  if (ic === 'juguetes') T.push(`tl.fromTo("#i-${i} .gira", { rotation: 0 }, { rotation: 540, duration: ${d.toFixed(2)}, ease: "power1.out" }, ${a});`);
  if (ic === 'corazon' || ic === 'personas') T.push(`tl.fromTo("#i-${i} .late", { scale: 1 }, { scale: 1.09, duration: 0.45, repeat: ${n * 2 - 1}, yoyo: true, ease: "sine.inOut" }, ${a + 0.5});`);
  if (b < FIN) T.push(`tl.to("#t-${i}", { opacity: 0, duration: 0.28, ease: "sine.inOut" }, ${(b - 0.29).toFixed(2)});`);
  return `    <div id="c-${i}" class="clip card" data-start="${a}" data-duration="${d.toFixed(2)}" data-track-index="1" style="top:${top}px"><div id="t-${i}" class="tarj"><div class="ico" style="background:${tint}"><div id="i-${i}">${svg(ic)}</div></div><div class="tx">${kick ? `<span class="kick">${kick}</span>` : ''}<div class="l">${l1}</div><div class="l">${l2}</div><div id="r-${i}" class="raya"></div></div></div></div>`;
}).join('\n');

const comp = (id, dur, style, body, script) => `<template>
  <style>
    ${FONTS}
    #root { position: absolute; inset: 0; overflow: hidden; pointer-events: none; }
    ${css3}
${style}
  </style>
  <div id="root" data-composition-id="${id}" data-start="0" data-duration="${dur}" data-width="1080" data-height="1920">
${body}
  </div>
  <script>
    (function () {
      const tl = gsap.timeline({ paused: true });
      ${script}
      tl.set({}, {}, ${dur});
      window.__timelines["${id}"] = tl;
    })();
  </script>
</template>
`;
const W = (f, s) => fs.writeFileSync(path.join(ROOT, f), s);
W('compositions/textos.html', comp('textos', TOTAL, `    .card { position: absolute; left: 0; right: 0; }
    .tarj { display: flex; align-items: center; gap: 34px; width: max-content; margin: 0 auto; background: #ffffff; border: 4px solid #2a2a29; border-radius: 32px; padding: 22px 44px 22px 22px; box-shadow: 0 12px 30px rgba(42, 42, 41, 0.2); }
    .ico { width: 206px; height: 206px; border-radius: 22px; padding: 14px; flex: none; }
    .ico svg { width: 178px; height: 178px; display: block; overflow: visible; }
    .kick { display: inline-block; background: #c2156f; color: #ffffff; font-family: "Atkinson", sans-serif; font-weight: 700; font-size: 32px; line-height: 36px; border-radius: 999px; padding: 7px 24px 6px; margin-bottom: 8px; }
    .l { font-family: "Baloo", sans-serif; font-weight: 800; font-size: 62px; line-height: 66px; color: #2a2a29; white-space: nowrap; }
    .l b { color: #c2156f; font-weight: 800; }
    .raya { height: 9px; width: 100%; border-radius: 9px; background: #f28735; transform-origin: 0 50%; margin-top: 4px; }
    #sello { position: absolute; left: 800px; top: 45px; width: 260px; height: 260px; border-radius: 50%; background: #ffffff; overflow: hidden; }
    #sello img { position: absolute; left: 13px; top: 13px; width: 234px; height: 234px; display: block; border-radius: 50%; }`,
`    <div id="sello" data-layout-ignore><img src="assets/img/logo.jpg" alt="Mentes en Movimiento" /></div>
${cards}`, T.join('\n      ')));

/* ---------- subtítulos ---------- */
const FIX = { Mente: 'Mentes', brindarla: 'brindarle', exponerlas: 'exponerlos' };
const words = JSON.parse(fs.readFileSync(path.join(ROOT, '_transcript', 'voz16.json'), 'utf8')).segments.flatMap((s) => s.words).map((w) => ({ text: FIX[w.word.trim()] || w.word.trim(), start: w.start, end: w.end }));
// [frase, claves, posición: 'a' = más arriba, para no tapar el nombre de Natalia que ya trae el video]
const PH = [
  ['Hola, / mi nombre es Natalia', ['natalia'], 'a'], ['y soy terapeuta / ocupacional', ['terapeuta', 'ocupacional'], 'a'], ['del Centro / Mentes en Movimiento.', ['mentes', 'en', 'movimiento']],
  ['Acompáñenme a entregar / unos tips', ['tips']], ['que les van a servir', []], ['para poder hacer / amigable esta fiesta', ['amigable', 'fiesta']], ['a todos los niños y niñas / neurodivergentes.', ['neurodivergentes']],
  ['Número 1,', ['número', '1']], ['anticipa los cambios / en la rutina.', ['anticipa', 'cambios']], ['El número 2,', ['número', '2']], ['si vemos que vamos / a estar en un espacio', ['espacio']],
  ['donde va a ser / potencialmente muy ruidoso,', ['muy', 'ruidoso']], ['podemos brindarle / a los niños', []], ['nuestros protectores / auriculares.', ['protectores', 'auriculares']],
  ['Y siempre es / muy importante', ['muy', 'importante']], ['brindarle un espacio', ['espacio']], ['para que los chicos / puedan descansar', ['descansar']], ['y también regularse,', ['regularse']],
  ['así mismo brindarle / las estrategias', ['estrategias']], ['o sus juguetes / sensoriales', ['juguetes', 'sensoriales']], ['para poder ayudar / a esta acción.', []],
  ['También es muy importante', ['importante']], ['respetar las preferencias / alimentarias de los niños,', ['respetar', 'preferencias', 'alimentarias']], ['así como también / si ellos no desean', ['no', 'desean']],
  ['que le den / abrazos, besos', ['abrazos', 'besos']], ['o exponerlos / a ciertas situaciones', ['situaciones']], ['tenemos que respetarlo.', ['respetarlo']],
  ['Y recuerda,', ['recuerda'], 'a'], ['no todos celebramos / de la misma manera,', ['no', 'todos', 'misma', 'manera'], 'a'], ['por eso es muy importante', []], ['que celebremos en base', []], ['al respeto / y la inclusión.', ['respeto', 'inclusión']],
];
const clean = (t) => t.toLowerCase().replace(/[¡!¿?.:,…]/g, '');
let from = 0;
const groups = PH.map(([p, keys, pos]) => {
  const lines = p.split(' / ').map((l) => l.split(' ')), flat = lines.flat();
  if (!flat.every((f, j) => words[from + j] && words[from + j].text === f)) throw new Error('No calza: ' + p + ' // ' + words.slice(from, from + flat.length).map((w) => w.text).join(' '));
  const k = from; from += flat.length; let n = 0;
  return { lines: lines.map((l) => l.map(() => words[k + n++])), keys: new Set(keys), pos, start: Math.max(0, words[k].start - 0.08), end: words[k + flat.length - 1].end + 0.4 };
});
if (from !== words.length) throw new Error('Sobran palabras: ' + words.slice(from).map((w) => w.text).join(' '));
groups.forEach((g, i) => { const n = groups[i + 1]; g.end = Math.min(g.end, n ? n.start - 0.02 : FIN + 0.35); });
const rows = groups.map((g, i) => {
  const body = g.lines.map((l, li) => '<div class="bt">' + l.map((w, j) => {
    const id = `w-${i}-${li}-${j}`;
    tc.push(`tl.fromTo("#${id}", { opacity: 0.25 }, { opacity: 1, duration: 0.12, ease: "sine.out" }, ${Math.max(g.start, w.start - 0.05).toFixed(3)});`);
    return `<span id="${id}" class="w${g.keys.has(clean(w.text)) ? ' k' : ''}">${w.text}</span>`;
  }).join(' ') + '</div>').join('');
  if (i) tc.push(`tl.fromTo("#s-${i}", { opacity: 0 }, { opacity: 1, duration: 0.14, ease: "sine.out" }, ${g.start.toFixed(3)});`);
  tc.push(`tl.to("#s-${i}", { opacity: 0, duration: 0.12, ease: "sine.inOut" }, ${(g.end - 0.13).toFixed(3)});`);
  return `    <div id="cap-${i}" class="clip cap${g.pos ? ' alto' : ''}" data-start="${g.start.toFixed(3)}" data-duration="${(g.end - g.start).toFixed(3)}" data-track-index="1"><div id="s-${i}" class="capt">${body}</div></div>`;
}).join('\n');
W('compositions/captions.html', comp('captions', TOTAL, `    .cap { position: absolute; left: 0; right: 0; top: 1400px; }
    .alto { top: 1190px; }
    .capt { display: flex; flex-direction: column; align-items: center; background: #ffffff; border: 3px solid #2a2a29; border-radius: 34px; padding: 12px 34px 14px; width: max-content; margin: 0 auto; box-shadow: 0 10px 26px rgba(42, 42, 41, 0.18); }
    .bt { font-family: "Atkinson", sans-serif; font-weight: 700; font-size: 54px; line-height: 1.24; color: #2a2a29; white-space: nowrap; }
    .w { display: inline-block; }
    .k { color: #c2156f; }`, rows, tc.join('\n      ')));

/* ---------- cierre genérico (tiempo propio, desde 0) ---------- */
const cierre = comp('cierre', DC, `    .disco { position: absolute; left: -660px; top: -240px; width: 2400px; height: 2400px; border-radius: 50%; }
    #d3 { overflow: hidden; }
    #lamina { position: absolute; inset: 0; }
    .man { position: absolute; border-radius: 50%; }
    #deco { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; }
    #logo { position: absolute; left: 290px; top: 260px; width: 500px; height: 500px; border-radius: 50%; background: #ffffff; overflow: hidden; }
    #logo img { position: absolute; left: 20px; top: 20px; width: 460px; height: 460px; border-radius: 50%; display: block; }
    #lema { position: absolute; left: 0; right: 0; top: 806px; text-align: center; font-family: "Baloo", sans-serif; font-weight: 800; font-size: 74px; line-height: 80px; color: #2a2a29; }
    #lema b { color: #c2156f; }
    .dato { position: absolute; left: 110px; width: 860px; height: 122px; display: flex; align-items: center; gap: 30px; background: #ffffff; border: 4px solid #2a2a29; border-radius: 999px; padding: 0 40px 0 14px; font-family: "Atkinson", sans-serif; font-weight: 700; font-size: 48px; color: #2a2a29; white-space: nowrap; }
    .dato span { width: 90px; height: 90px; border-radius: 50%; flex: none; }
    .dato svg { width: 90px; height: 90px; display: block; }
    .dato .tr { stroke-width: 6; }
    #nota { position: absolute; left: 0; right: 0; top: 1462px; text-align: center; font-family: "Mano", cursive; font-size: 66px; line-height: 70px; color: #2f6e62; }`,
`    <div id="d1" class="disco" style="background:#ea278d" data-layout-ignore></div>
    <div id="d2" class="disco" style="background:#fff114" data-layout-ignore></div>
    <div id="d3" class="disco" style="background:#fff9f1" data-layout-ignore></div>
    <div id="lamina">
      <div id="m1" class="man" style="left:-90px;top:110px;width:400px;height:400px;background:#fce4f0" data-layout-ignore></div>
      <div id="m2" class="man" style="left:810px;top:560px;width:340px;height:340px;background:#fdebdd" data-layout-ignore></div>
      <div id="m3" class="man" style="left:-120px;top:1430px;width:420px;height:420px;background:#e3f1ee" data-layout-ignore></div>
      <div id="m4" class="man" style="left:850px;top:1500px;width:300px;height:300px;background:#fffbc2" data-layout-ignore></div>
      <svg id="deco" viewBox="0 0 1080 1920" data-layout-ignore>${star(170, 640, 34)}${star(900, 330, 38)}${star(215, 300, 22)}${star(890, 1640, 30)}${star(180, 1690, 26)}</svg>
      <div id="logo" data-layout-ignore><img src="assets/img/logo.jpg" alt="Mentes en Movimiento" /></div>
      <div id="lema">Cada mente se mueve<br /><b>a su propio ritmo</b></div>
      <div id="p1" class="dato" style="top:1008px"><span style="background:#fce4f0">${svg('web', 100)}</span>mentesenmovimiento.cl</div>
      <div id="p2" class="dato" style="top:1152px"><span style="background:#fdebdd">${svg('ig', 100)}</span>@centromentesenmovimiento</div>
      <div id="p3" class="dato" style="top:1296px"><span style="background:#e3f1ee">${svg('wa', 100)}</span>+56 9 4888 9680</div>
      <div id="nota">te acompañamos en el camino</div>
    </div>`,
`["#d1", "#d2", "#d3"].forEach((d, i) => tl.fromTo(d, { scale: 0 }, { scale: 1, duration: 0.6, ease: "power2.inOut" }, i * 0.16));
      tl.fromTo(".man", { scale: 0 }, { scale: 1, duration: 0.6, stagger: 0.08, ease: "power2.out" }, 0.7);
      tl.fromTo("#logo", { opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1, duration: 0.6, ease: "back.out(1.4)" }, 0.72);
      tl.fromTo("#lema", { opacity: 0 }, { opacity: 1, duration: 0.35, ease: "sine.out" }, 1.1);
      ["#p1", "#p2", "#p3"].forEach((p, i) => tl.fromTo(p, { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 0.4, ease: "power2.out" }, 1.45 + i * 0.2));
      tl.fromTo("#nota", { opacity: 0 }, { opacity: 1, duration: 0.35, ease: "sine.out" }, 2.25);
      tl.fromTo("#deco .est", { opacity: 0, scale: 0, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1, duration: 0.45, stagger: 0.08, ease: "back.out(2)" }, 1.0);
      tl.to("#deco .est", { rotation: 12, scale: 1.12, duration: 0.9, repeat: 3, yoyo: true, ease: "sine.inOut" }, 1.9);`);
W('compositions/cierre.html', cierre);

/* ---------- sonidos: [archivo, inicio, desde, duración, volumen, fundido] ---------- */
const CIERRE_SFX = [['whoosh.mp3', 0.02, 1.25, 1.15, 0.4, 0.2], ['campana.mp3', 0.8, 0, 1.6, 0.3, 0.4], ['pop.wav', 1.5, 0, 0.55, 0.3, 0.15]];
const pop = (t) => ['pop.wav', t, 0, 0.55, 0.34, 0.15], click = (t) => ['click.wav', t - 0.11, 0, 0.5, 0.34, 0.1];
const SFX = [
  pop(6.75), click(13.4), pop(20.4), pop(28.9), click(36.1), click(41.7), pop(46.95), pop(53.25), click(57.6),
  ...ZOOMS.flatMap(([a, b]) => [['zoom-in.wav', a - 0.08, 0, 0.8, 0.42, 0.15], ['alejar.wav', b - 0.02, 0, 0.9, 0.6, 0.2]]),
  ...CIERRE_SFX.map(([f, t, ...r]) => [f, t + FIN, ...r]),
];
const audio = (L) => { const TR = {}; let n = 10; return L.map(([f, t, ms, d, v, fo], i) => { if (!(f in TR)) TR[f] = n++; return `      <audio id="sfx-${i}" class="clip" src="assets/sfx/${f}" data-start="${(t + 1 / 60).toFixed(3)}" data-duration="${d}" data-track-index="${TR[f]}" data-volume="${v}"${ms ? ` data-media-start="${ms}"` : ''} data-fade-out="${fo}"></audio>`; }).join('\n'); };
const page = (total, body, script) => `<!doctype html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1080, height=1920" />
    <script src="lib/gsap.min.js"></script>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { margin: 0; width: 1080px; height: 1920px; overflow: hidden; background: #fff9f1; }
      #root { position: relative; width: 100%; height: 100%; overflow: hidden; background: #fff9f1; }
      #cam { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; transform-origin: 0 0; z-index: 1; }
      #natalia { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; object-fit: cover; }
      #textos { z-index: 3; } #captions { z-index: 4; } #cierre { z-index: 6; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${total}" data-width="1080" data-height="1920">
${body}
    </div>
    <script>
      const tl = gsap.timeline({ paused: true });
      ${script}
      tl.set({}, {}, ${total});
      window.__timelines["main"] = tl;
    </script>
  </body>
</html>
`;
const host = (id, start, dur, tr, kind) => `      <div id="${id}" data-composition-id="${id}" data-composition-src="compositions/${id}.html" data-start="${start}" data-duration="${dur}" data-track-index="${tr}" data-track-kind="${kind}" data-width="1080" data-height="1920"></div>`;
const zoomJs = ZOOMS.map(([a, b, s, x, y, Y]) => {
  const at = (k) => `{ scale: ${k.toFixed(3)}, x: ${Math.max(1080 - 1080 * k, Math.min(0, 540 - x * k)).toFixed(1)}, y: ${Math.max(1920 - 1920 * k, Math.min(0, Y - y * k)).toFixed(1)}`;
  return `tl.to("#cam", ${at(s)}, duration: 0.28, ease: "power3.inOut" }, ${a});
      tl.to("#cam", ${at(s * 1.035)}, duration: ${(b - a - 0.28).toFixed(2)}, ease: "none" }, ${(a + 0.28).toFixed(2)});
      tl.to("#cam", { scale: 1, x: 0, y: 0, duration: 0.34, ease: "power3.inOut" }, ${b});`;
}).join('\n      ');
W('index.html', page(TOTAL, `      <div id="cam"><video id="natalia" class="clip" src="assets/video/natalia.mp4" data-start="0" data-duration="60" data-track-index="0" muted playsinline></video></div>
${host('textos', 0, TOTAL, 1, 'graphics')}
${host('captions', 0, TOTAL, 2, 'captions')}
${host('cierre', FIN, DC, 3, 'graphics')}
      <audio id="voz" class="clip" src="assets/voz.wav" data-start="0" data-duration="59.2" data-track-index="4" data-volume="1"></audio>
      <audio id="musica" class="clip" src="assets/musica.wav" data-start="0" data-duration="${TOTAL}" data-track-index="5" data-volume="1"></audio>
${audio(SFX)}`, zoomJs));

/* ---------- proyecto aparte con solo el cierre ---------- */
const CP = path.join(ROOT, '..', 'mentes-cierre');
for (const d of ['compositions', 'assets/sfx', 'assets/img', 'assets/fonts', 'lib']) fs.mkdirSync(path.join(CP, d), { recursive: true });
for (const f of ['lib/gsap.min.js', 'assets/img/logo.jpg', 'hyperframes.json', 'assets/sfx/whoosh.mp3', 'assets/sfx/campana.mp3', 'assets/sfx/pop.wav', ...fs.readdirSync(path.join(ROOT, 'assets/fonts')).map((f) => 'assets/fonts/' + f)]) fs.copyFileSync(path.join(ROOT, f), path.join(CP, f));
fs.writeFileSync(path.join(CP, 'compositions/cierre.html'), cierre);
fs.writeFileSync(path.join(CP, 'index.html'), page(DC, host('cierre', 0, DC, 1, 'graphics') + '\n' + audio(CIERRE_SFX), ''));
const pk = (n) => JSON.stringify({ name: n, private: true, type: 'module', scripts: { dev: 'npx --yes hyperframes@0.9.13 preview', check: 'npx --yes hyperframes@0.9.13 check', render: 'npx --yes hyperframes@0.9.13 render' } }, null, 2);
[[ROOT, 'mentes-fiesta-amigable'], [CP, 'mentes-cierre']].forEach(([d, n]) => { fs.writeFileSync(path.join(d, 'package.json'), pk(n)); fs.writeFileSync(path.join(d, 'meta.json'), JSON.stringify({ id: n, name: n })); });
console.log('frases', groups.length, '| tarjetas', CARDS.length, '| sonidos', SFX.length, '| total', TOTAL);
