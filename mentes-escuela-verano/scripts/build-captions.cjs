// Genera compositions/captions.html e index.html (voz y sonidos) desde _transcript/final.json.
// Uso: node scripts/build-transcript.cjs && node scripts/build-captions.cjs
// Mentes en Movimiento · Escuela de Verano: subtítulos completos (accesibles para las familias), en píldoras blancas
// con Atkinson Hyperlegible; las palabras entran a medida que se dicen y las claves van en magenta profundo.
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const OFF = 0; // assets/voz.wav ya trae 0,3 s de silencio al inicio
const DUR = 32.5; // voz completa (la última palabra termina a los 31,8 s)
const TOTAL = 35.0; // con el cierre (logo y píldora)
const LAST = 31.9;

// [texto exacto de la voz, con "/" donde corta la línea, palabras clave]
const PHRASES = [
  ['Contaremos con / entretenidos talleres', ['talleres']],
  ['como Pequeños Chef,', ['pequeños', 'chef']],
  ['Arte y Creatividad,', ['arte', 'creatividad']],
  ['Experimentos y Ciencia,', ['experimentos', 'ciencia']],
  ['Universo y Espacio.', ['universo', 'espacio']],
  ['Además tendremos / juegos grupales.', ['juegos', 'grupales']],
  ['Todas nuestras actividades / estarán acompañadas', []],
  ['por un equipo / especializado.', ['equipo', 'especializado']],
  ['Comenzamos este / 4 de enero', ['4', 'enero']],
  ['y contamos con / jornada de mañana,', ['mañana']],
  ['tarde y / jornada completa,', ['tarde', 'completa']],
  ['con la posibilidad de / asistir por días', ['días']],
  ['y sin costo / de matrícula.', ['sin', 'costo']],
  ['Estamos ubicados en / Río Lauca 3394,', ['río', 'lauca', '3394']],
  ['sector Peñuela, / kilómetro 465,', ['peñuela']],
  ['Coquimbo.', ['coquimbo']],
];

// Sonidos: [archivo, instante visual, inicio dentro del archivo, duración, volumen, fundido de salida]
const W = (t) => t + 0.35 - 0.37; // whoosh: su pico calza con la mitad de la mancha que cambia de escena
const SFX = [
  ['click.wav', 2.95 - 0.11, 0, 0.5, 0.3, 0.1], // Pequeños Chef
  ['click.wav', 5.62 - 0.11, 0, 0.5, 0.3, 0.1], // Experimentos y Ciencia
  ['pop.wav', 11.6, 0, 0.55, 0.32, 0.15], // llega el equipo especializado
  ['whoosh.mp3', W(14.15), 1.25, 1.15, 0.4, 0.2], // del centro a la fecha
  ['click.wav', 16.0 - 0.11, 0, 0.5, 0.3, 0.1], // el calendario llega al 4
  ['pop.wav', 23.45, 0, 0.55, 0.32, 0.15], // sello SIN COSTO
  ['whoosh.mp3', W(24.3), 1.25, 1.15, 0.4, 0.2], // a la ubicación
  ['pop.wav', 32.5, 0, 0.55, 0.32, 0.15], // píldora del cierre
];

const clean = (t) => t.toLowerCase().replace(/[¡!¿?.:,…]/g, '');
const words = JSON.parse(fs.readFileSync(path.join(ROOT, '_transcript', 'final.json'), 'utf8')).map((w) => ({ text: w.text, start: w.start - OFF, end: w.end - OFF }));

let from = 0;
const groups = PHRASES.map(([p, keys]) => {
  const lines = p.split(' / ').map((l) => l.split(' '));
  const flat = lines.flat();
  const k = words.findIndex((w, i) => i >= from && flat.every((f, j) => words[i + j] && words[i + j].text === f));
  if (k < 0) throw new Error('La frase no calza con la voz: ' + p);
  from = k + flat.length;
  let n = 0;
  const L = lines.map((l) => l.map(() => words[k + n++]));
  return { lines: L, keys: new Set(keys), start: words[k].start - 0.1, end: Math.min(LAST, words[k + flat.length - 1].end + 0.6) };
});
groups.forEach((g, i) => { const n = groups[i + 1]; if (n && g.end > n.start - 0.04) g.end = n.start - 0.04; });

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const tweens = [];
const rows = groups.map((g, i) => {
  const body = g.lines.map((l, li) => {
    const ws = l.map((w, j) => {
      const id = `w-${i}-${li}-${j}`;
      const t0 = Math.max(g.start, w.start - 0.05);
      tweens.push(`    tl.fromTo("#${id}", { opacity: 0.25 }, { opacity: 1, duration: 0.12, ease: "sine.out" }, ${t0.toFixed(3)});`);
      return `<span id="${id}" class="w${g.keys.has(clean(w.text)) ? ' k' : ''}">${esc(w.text)}</span>`;
    }).join(' ');
    return `<div class="band"><span class="bt">${ws}</span></div>`;
  }).join('');
  tweens.push(`    tl.fromTo("#capt-${i}", { opacity: 0 }, { opacity: 1, duration: 0.16, ease: "sine.out" }, ${g.start.toFixed(3)});`);
  tweens.push(`    tl.to("#capt-${i}", { opacity: 0, duration: 0.13, ease: "sine.inOut" }, ${(g.end - 0.14).toFixed(3)});`);
  return `    <div id="cap-${i}" class="clip cap" data-start="${g.start.toFixed(3)}" data-duration="${(g.end - g.start).toFixed(3)}" data-track-index="1"><div id="capt-${i}" class="capt">${body}</div></div>`;
}).join('\n');

fs.writeFileSync(path.join(ROOT, 'compositions', 'captions.html'), `<template>
  <style>
    @font-face { font-family: "Atkinson"; src: url("assets/fonts/AtkinsonHyperlegible-700.woff2") format("woff2"); font-weight: 700; }
    #root { position: absolute; inset: 0; pointer-events: none; }
    .cap { position: absolute; left: 0; right: 0; top: 1390px; overflow: visible; z-index: 20; }
    .capt { display: flex; flex-direction: column; align-items: center; gap: 0; background: #ffffff; border: 3px solid #2a2a29; border-radius: 34px; padding: 14px 34px 16px; width: max-content; margin: 0 auto; box-shadow: 0 10px 26px rgba(42, 42, 41, 0.18); }
    .bt { font-family: "Atkinson", sans-serif; font-weight: 700; font-size: 54px; line-height: 1.24; color: #2a2a29; white-space: nowrap; }
    .w { display: inline-block; }
    .k { color: #c2156f; }
  </style>
  <div id="root" data-composition-id="captions" data-start="0" data-duration="${TOTAL}" data-width="1080" data-height="1920">
${rows}
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
${tweens.join('\n')}
    tl.set({}, {}, ${TOTAL});
    window.__timelines["captions"] = tl;
  </script>
</template>
`);

const FRAME = 1 / 60;
const TRACK = {};
let nextTrack = 5;
const sfx = SFX.map(([file, t, ms, dur, vol, fade], i) => {
  if (!(file in TRACK)) TRACK[file] = nextTrack++;
  const start = t + FRAME;
  return `      <audio id="sfx-${i}" class="clip" src="assets/sfx/${file}" data-start="${start.toFixed(3)}" data-duration="${dur.toFixed(3)}" data-track-index="${TRACK[file]}" data-volume="${vol}"${ms ? ` data-media-start="${ms}"` : ''}${fade ? ` data-fade-out="${fade}"` : ''}></audio>`;
});

fs.writeFileSync(path.join(ROOT, 'index.html'), `<!doctype html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1080, height=1920" />
    <script src="lib/gsap.min.js"></script>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { margin: 0; width: 1080px; height: 1920px; overflow: hidden; background: #fff9f1; }
      #root { position: relative; width: 100%; height: 100%; overflow: hidden; background: #fff9f1; }
      #world { z-index: 2; }
      #captions { z-index: 4; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${TOTAL}" data-width="1080" data-height="1920">
      <div id="world" data-composition-id="world" data-composition-src="compositions/world.html" data-start="0" data-duration="${TOTAL}" data-track-index="1" data-track-kind="graphics" data-width="1080" data-height="1920"></div>
      <div id="captions" data-composition-id="captions" data-composition-src="compositions/captions.html" data-start="0" data-duration="${TOTAL}" data-track-index="2" data-track-kind="captions" data-width="1080" data-height="1920"></div>
      <audio id="voz" class="clip" src="assets/voz.wav" data-start="0" data-duration="${DUR}" data-track-index="3" data-volume="1" data-fade-out="0.1"></audio>
${sfx.join('\n')}
    </div>
    <script>
      const tl = gsap.timeline({ paused: true });
      tl.set({}, {}, ${TOTAL});
      window.__timelines["main"] = tl;
    </script>
  </body>
</html>
`);
console.log('frases:', groups.length, '| sonidos:', sfx.length);
console.log(groups.map((g) => g.start.toFixed(2) + '-' + g.end.toFixed(2) + ' ' + g.lines.map((l) => l.map((w) => w.text).join(' ')).join(' / ')).join('\n'));
