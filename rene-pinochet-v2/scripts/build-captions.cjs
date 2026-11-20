// Genera compositions/captions.html e index.html (voz y sonidos) desde _transcript/final.json.
// Uso: node scripts/build-transcript.cjs && node scripts/build-captions.cjs
// Homenaje a René Pinochet (CERO ANESTESIA): subtítulos blancos que se encienden palabra a palabra; las claves llevan recuadro magenta.
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const OFF = 0; // la voz parte a los 0,35 s: se deja ese respiro (el primer cuadro ya muestra el expediente)
// v2: la voz se pausa dos veces para escuchar los clips con su audio (mismos valores en world.html).
// Pausa 1 tras "Pulentos." (voz 41,95 s): clip de Benzo. Pausa 2 tras "en cientos de veces," (voz 46,78 s): clip de Machuca.
const G1A = 41.95, G1 = 4.55, G1CLIP = 0.25; // inicio en la voz, largo de la pausa, inicio del clip dentro de la pausa
const G2A = 46.78, G2 = 3.93, G2CLIP = 0.5;
const VMAP = (v) => (v < G1A ? v : v < G2A ? v + G1 : v + G1 + G2); // tiempo de la voz → tiempo del video
const VDUR = 63.75; // largo de la voz usada
const DUR = VMAP(VDUR); // voz, clips y escenas: 72,15 s
const TOTAL = DUR + 3.05; // con el cierre de créditos
const KEY = new Set(['queridas', 'rené', 'doblaje', 'aang', 'generación', 'benzo', 'cientos', 'latinoamérica', 'orgullo']);

// Sonidos: [archivo, instante visual, inicio dentro del archivo (silencio que se salta), duración, volumen, fundido de salida]
const SFX = [
  ['click.wav', 0.9 - 0.11, 0, 0.5, 0.3, 0.1], // sello "CONFIDENCIAL" en la carpeta
  ['pop.wav', 10.82, 0, 0.55, 0.32, 0.15], // se arranca la tacha: "RENÉ"
  ['whoosh.mp3', 11.85 - 0.37, 1.25, 1.15, 0.4, 0.2], // del expediente al anime
  ['click.wav', 12.0 - 0.11, 0, 0.5, 0.3, 0.1], // se enciende el título
  ['shutter.wav', 18.12, 0.1, 0.43, 0.35, 0.12], // Aang
  ['shutter.wav', 27.72, 0.1, 0.43, 0.35, 0.12], // Yang
  ['shutter.wav', 29.52, 0.1, 0.43, 0.35, 0.12], // Ryder
  ['shutter.wav', 31.22, 0.1, 0.43, 0.35, 0.12], // Christopher
  ['shutter.wav', 33.86, 0.1, 0.43, 0.35, 0.12], // Cabeza de Coco
  ['shutter.wav', 38.52, 0.1, 0.43, 0.35, 0.12], // Benzo
  ['whoosh.mp3', 43.3 - 0.37, 1.25, 1.15, 0.4, 0.2], // el muro de cientos de teles
  ['pop.wav', 47.5, 0, 0.55, 0.32, 0.15], // primer letrero de neón
  ['click.wav', 54.66 - 0.11, 0, 0.5, 0.3, 0.1], // Chile se enciende
  ['shutter.wav', 58.6, 0.1, 0.43, 0.35, 0.12], // foto final de René
  ['pop.wav', 60.54, 0, 0.55, 0.32, 0.15], // sello "ORGULLO"
];

const clean = (t) => t.toLowerCase().replace(/[¡!¿?.:,…]/g, '');
const raw = JSON.parse(fs.readFileSync(path.join(ROOT, '_transcript', 'final.json'), 'utf8'));
// El fin de una palabra no puede pasar a la pausa siguiente (Whisper alarga la última palabra hasta la siguiente).
const capEnd = (s, e) => (s < G1A ? Math.min(e, G1A - 0.05) : s < G2A ? Math.min(e, G2A - 0.05) : e);
const words = raw.map((w) => ({ text: w.text, start: VMAP(Math.max(0, w.start - OFF)), end: VMAP(capEnd(w.start - OFF, w.end - OFF)) }));
SFX.forEach((x) => { x[1] = VMAP(x[1]); });

// Diálogos de los clips (transcripción automática de Whisper, revisar): [frase, inicio y fin dentro del clip]
const CLIP_LINES = [
  [G1A + G1CLIP, [['¡Oye, anda a molestar', 0.0, 1.24], ['a otra parte,', 1.24, 2.25], ['que esto es indecente!', 2.36, 3.85]]],
  [G2A + G1 + G2CLIP, [['¡Dale po, weón!', 0.0, 0.7], ['¡Pégale, weón!', 0.72, 1.32], ['¡No se corte, weón!', 1.36, 2.34], ['¡Pégale!', 2.36, 3.05]]],
];

// Frases a mano: cortan en pausas y signos, hasta 5 palabras o 28 caracteres, sin palabras débiles al final.
const PHRASES = [
  '¿Por qué Pinochet', 'es una de las figuras', 'indiscutidamente', 'más queridas del país?',
  'Detrás de muchos personajes', 'que marcaron', 'nuestra infancia,', 'hay una voz chilena,', 'René Pinochet,',
  'conocido actor', 'de doblaje nacional.', 'Sin duda,', 'uno de sus trabajos', 'más icónicos', 'es darle la voz',
  'a Aang, el protagonista', 'de Avatar,', 'una serie que conquistó', 'a toda una generación.',
  'Pero su talento', 'no termina ahí.', 'También interpretó a Yang', 'en Yin Yang Yo!,', 'Ryder en Paw Patrol,',
  'Christopher en Sonic X,', 'Cabeza de Coco', 'en Manual de Supervivencia', 'Escolar de Ned,', 'y por supuesto',
  'al querido Benzo', 'de la serie chilena,', 'Pulentos.',
  'Una voz que seguramente', 'has escuchado', 'en cientos de veces,', 'en series, anime,', 'películas y comerciales,',
  'y que ya forma parte', 'de los recuerdos', 'de la infancia', 'de miles de chilenos', 'y, por supuesto,', 'de toda Latinoamérica.',
  'Pinochet es sin duda', 'un orgullo', 'para todo el país', 'y el mundo del doblaje.',
];
const groups = [];
{
  let k = 0;
  PHRASES.forEach((p) => {
    const n = p.split(' ').length;
    const items = words.slice(k, k + n);
    if (items.map((w) => w.text).join(' ') !== p) throw new Error('La frase no calza con la voz: "' + p + '" / "' + items.map((w) => w.text).join(' ') + '"');
    if (p.length > 28) throw new Error('Frase larga: ' + p);
    groups.push({ items });
    k += n;
  });
  if (k !== words.length) throw new Error('Sobran palabras: ' + words.slice(k).map((w) => w.text).join(' '));
}
groups.forEach((g, i) => {
  g.start = g.items[0].start;
  const lastEnd = g.items[g.items.length - 1].end;
  const next = groups[i + 1];
  if (!next) g.end = Math.min(lastEnd + 0.35, DUR);
  else g.end = next.items[0].start - lastEnd < 0.4 ? next.items[0].start : lastEnd + 0.25;
});
// Subtítulos de los diálogos de los clips: en cursiva, con las palabras ya encendidas.
CLIP_LINES.forEach(([base, lines]) => lines.forEach(([p, a, b]) => {
  const ws = p.split(' ');
  groups.push({ clip: true, start: base + a, end: base + b, items: ws.map((text, k) => ({ text, start: base + a + ((b - a) * k) / ws.length, end: base + a + ((b - a) * (k + 1)) / ws.length })) });
}));
groups.sort((x, y) => x.start - y.start);

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const tweens = [];
const rows = groups.map((g, i) => {
  const body = g.items.map((w, j) => {
    const id = `w-${i}-${j}`;
    const key = !g.clip && KEY.has(clean(w.text));
    if (j > 0 && !g.clip) tweens.push(`    tl.fromTo("#${id}", { opacity: 0.45 }, { opacity: 1, duration: 0.08, ease: "none" }, ${w.start.toFixed(3)});`);
    if (key) {
      const off = Math.min(g.end - 0.14, Math.max(w.end + 0.35, w.start + 0.6));
      tweens.push(`    tl.fromTo("#h-${i}-${j}", { opacity: 0 }, { opacity: 1, duration: 0.1, ease: "sine.out" }, ${w.start.toFixed(3)});`);
      if (off < g.end - 0.15) tweens.push(`    tl.to("#h-${i}-${j}", { opacity: 0, duration: 0.14, ease: "sine.inOut" }, ${off.toFixed(3)});`);
    }
    return key ? `<span id="${id}" class="w k"><span id="h-${i}-${j}" class="hl"></span><span class="kt">${esc(w.text)}</span></span>` : `<span id="${id}" class="w">${esc(w.text)}</span>`;
  }).join(' ');
  tweens.push(`    tl.fromTo("#capt-${i}", { opacity: 0 }, { opacity: 1, duration: 0.16, ease: "sine.out" }, ${g.start.toFixed(3)});`);
  tweens.push(`    tl.to("#capt-${i}", { opacity: 0, duration: 0.13, ease: "sine.inOut" }, ${(g.end - 0.14).toFixed(3)});`);
  return `    <div id="cap-${i}" class="clip cap" data-start="${g.start.toFixed(3)}" data-duration="${(g.end - g.start).toFixed(3)}" data-track-index="1"><div id="capt-${i}" class="capt${g.clip ? ' dlg' : ''}">${body}</div></div>`;
}).join('\n');

fs.writeFileSync(path.join(ROOT, 'compositions', 'captions.html'), `<template>
  <style>
    @font-face { font-family: "Bahnschrift"; src: local("Bahnschrift"); }
    @font-face { font-family: "Bahnschrift"; src: local("Bahnschrift SemiBold"), local("Bahnschrift"); font-weight: 600; }
    #root { position: absolute; inset: 0; pointer-events: none; }
    .cap { position: absolute; left: 40px; right: 40px; top: 1250px; text-align: center; overflow: visible; z-index: 20; }
    .capt {
      font-family: "Bahnschrift", sans-serif;
      font-weight: 600;
      font-size: 60px;
      line-height: 1.28;
      color: #ffffff;
      text-shadow: 0 2px 14px rgba(0, 0, 0, 0.85), 0 0 3px rgba(0, 0, 0, 0.7);
    }
    .dlg { font-style: italic; }
    .w { display: inline-block; position: relative; }
    .w + .w { margin-left: 0.06em; }
    .kt { position: relative; }
    .hl { position: absolute; left: -0.14em; right: -0.14em; top: 0.06em; bottom: 0.02em; background: rgba(202, 51, 144, 0.9); border: 2px solid #ee8ccb; border-radius: 7px; opacity: 0; box-shadow: 0 4px 18px rgba(0, 0, 0, 0.45); }
    .hl::before, .hl::after { content: ""; position: absolute; width: 13px; height: 13px; border-radius: 50%; background: #ffffff; }
    .hl::before { left: -7px; top: -7px; }
    .hl::after { right: -7px; bottom: -7px; }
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
  const d = Math.min(dur, DUR - start);
  return `      <audio id="sfx-${i}" class="clip" src="assets/sfx/${file}" data-start="${start.toFixed(3)}" data-duration="${d.toFixed(3)}" data-track-index="${TRACK[file]}" data-volume="${vol}"${ms ? ` data-media-start="${ms}"` : ''}${fade ? ` data-fade-out="${fade}"` : ''}></audio>`;
});

fs.writeFileSync(path.join(ROOT, 'index.html'), `<!doctype html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1080, height=1920" />
    <script src="lib/gsap.min.js"></script>
    <script src="lib/latam.js"></script>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { margin: 0; width: 1080px; height: 1920px; overflow: hidden; background: #000000; }
      #root { position: relative; width: 100%; height: 100%; overflow: hidden; background: #000000; }
      #world { z-index: 2; }
      #captions { z-index: 4; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${TOTAL}" data-width="1080" data-height="1920">
      <div id="world" data-composition-id="world" data-composition-src="compositions/world.html" data-start="0" data-duration="${TOTAL}" data-track-index="1" data-track-kind="graphics" data-width="1080" data-height="1920"></div>
      <div id="captions" data-composition-id="captions" data-composition-src="compositions/captions.html" data-start="0" data-duration="${TOTAL}" data-track-index="2" data-track-kind="captions" data-width="1080" data-height="1920"></div>
      <audio id="voz-a" class="clip" src="assets/voz.wav" data-start="0" data-media-start="${OFF}" data-duration="${G1A}" data-track-index="3" data-volume="1" data-fade-out="0.03"></audio>
      <audio id="clip-benzo" class="clip" src="assets/clip-benzo.wav" data-start="${(G1A + G1CLIP).toFixed(3)}" data-duration="4.04" data-track-index="4" data-volume="1"></audio>
      <audio id="voz-b" class="clip" src="assets/voz.wav" data-start="${(G1A + G1).toFixed(3)}" data-media-start="${G1A}" data-duration="${(G2A - G1A).toFixed(3)}" data-track-index="3" data-volume="1" data-fade-in="0.03" data-fade-out="0.03"></audio>
      <audio id="clip-machuca" class="clip" src="assets/clip-machuca.wav" data-start="${(G2A + G1 + G2CLIP).toFixed(3)}" data-duration="3.11" data-track-index="4" data-volume="1"></audio>
      <audio id="voz-c" class="clip" src="assets/voz.wav" data-start="${(G2A + G1 + G2).toFixed(3)}" data-media-start="${G2A}" data-duration="${(VDUR - G2A).toFixed(3)}" data-track-index="3" data-volume="1" data-fade-in="0.03" data-fade-out="0.15"></audio>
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
console.log(groups.map((g) => g.start.toFixed(2) + '-' + g.end.toFixed(2) + ' ' + g.items.map((w) => w.text).join(' ')).join('\n'));
