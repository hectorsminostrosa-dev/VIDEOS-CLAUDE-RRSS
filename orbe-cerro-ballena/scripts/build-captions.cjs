// Genera compositions/captions.html e index.html (voz y sonidos) desde _transcript/final.json.
// Uso: node scripts/build-transcript.cjs && node scripts/build-captions.cjs
// ORBE · Compensación forestal: como en los reels de ORBE, no hay subtítulos completos, solo frases clave
// en franjas verde-orbe; las palabras entran a medida que se dicen y las claves van en amarillo lima.
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const OFF = 0.4; // la voz parte a los 0,75 s del archivo: queda a los 0,35 s del video
const DUR = 42.6; // resto del archivo (43,0 s); la última palabra termina a los 42,0 s del video
const TOTAL = 45.0; // con el cierre (logo y píldora)
const LAST = 42.5; // ninguna frase sigue en pantalla cuando entra la píldora

// Frases clave: [texto exacto de la voz, con "/" donde corta la línea, palabras clave]
const PHRASES = [
  ['plan de manejo / aprobado por CONAF,', ['plan', 'manejo', 'conaf']],
  ['al menos la / misma superficie.', ['menos', 'misma']],
  ['en otro lugar.', ['otro', 'lugar']],
  ['especies nativas', ['nativas']],
  ['No basta con plantar.', ['plantar']],
  ['protección de / cada planta', ['protección']],
  ['ejecutamos la compensación / forestal de tu proyecto,', ['ejecutamos', 'proyecto']],
  ['fundos propios / o de terceros.', ['propios', 'terceros']],
];

// Sonidos: [archivo, instante visual, inicio dentro del archivo, duración, volumen, fundido de salida]
const W = (t) => t + 0.3 - 0.37; // whoosh: su pico calza con el centro de la línea de escaneo
const SFX = [
  ['pop.wav', 8.85, 0, 0.55, 0.32, 0.15], // timbre APROBADO · CONAF
  ['click.wav', 11.9 - 0.11, 0, 0.5, 0.3, 0.1], // signo ≤ entre las superficies
  ['pop.wav', 18.55, 0, 0.55, 0.32, 0.15], // caja COMPENSACIÓN FORESTAL
  ['whoosh.mp3', W(20.2), 1.25, 1.15, 0.4, 0.2], // de la maqueta al mapa
  ['click.wav', 21.2 - 0.11, 0, 0.5, 0.3, 0.1], // marcador Lonquén
  ['click.wav', 21.72 - 0.11, 0, 0.5, 0.3, 0.1], // marcador Chacabuco
  ['data.wav', 24.85 - 0.05, 0, 1.25, 0.3, 0.2], // contador 120 ha
  ['shutter.wav', 27.0 - 0.1, 0, 0.6, 0.35, 0.1], // video real de Lonquén
  ['whoosh.mp3', W(31.3), 1.25, 1.15, 0.4, 0.2], // del video a la maqueta de plantines
  ['shutter.wav', 35.9 - 0.1, 0, 0.6, 0.35, 0.1], // video real de Chacabuco
  ['whoosh.mp3', W(39.5), 1.25, 1.15, 0.4, 0.2], // del video al globo
  ['pop.wav', 42.8, 0, 0.55, 0.32, 0.15], // píldora ORBECONSULTORES.COM
];

const clean = (t) => t.toLowerCase().replace(/[¡!¿?.:,…]/g, '');
const words = JSON.parse(fs.readFileSync(path.join(ROOT, '_transcript', 'final.json'), 'utf8')).map((w) => ({ text: w.text, start: w.start - OFF, end: w.end - OFF }));

const groups = PHRASES.map(([p, keys]) => {
  const lines = p.split(' / ').map((l) => l.split(' '));
  const flat = lines.flat();
  const k = words.findIndex((w, i) => flat.every((f, j) => words[i + j] && words[i + j].text === f));
  if (k < 0) throw new Error('La frase no calza con la voz: ' + p);
  let n = 0;
  const L = lines.map((l) => l.map(() => words[k + n++]));
  return { lines: L, keys: new Set(keys), start: words[k].start - 0.12, end: Math.min(LAST, words[k + flat.length - 1].end + 0.7) };
});
groups.forEach((g, i) => { const n = groups[i + 1]; if (n && g.end > n.start - 0.04) g.end = n.start - 0.04; });

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const tweens = [];
const rows = groups.map((g, i) => {
  const body = g.lines.map((l, li) => {
    const ws = l.map((w, j) => {
      const id = `w-${i}-${li}-${j}`;
      const t0 = Math.max(g.start, w.start - 0.05);
      tweens.push(`    tl.fromTo("#${id}", { opacity: 0 }, { opacity: 1, duration: 0.12, ease: "sine.out" }, ${t0.toFixed(3)});`);
      return `<span id="${id}" class="w${g.keys.has(clean(w.text)) ? ' k' : ''}">${esc(w.text.replace(/[.,]$/, ''))}</span>`;
    }).join(' ');
    tweens.push(`    tl.fromTo("#b-${i}-${li}", { opacity: 0 }, { opacity: 1, duration: 0.16, ease: "sine.out" }, ${Math.max(g.start, l[0].start - 0.1).toFixed(3)});`);
    return `<div id="b-${i}-${li}" class="band"><span class="bt">${ws}</span></div>`;
  }).join('');
  tweens.push(`    tl.to("#capt-${i}", { opacity: 0, duration: 0.13, ease: "sine.inOut" }, ${(g.end - 0.14).toFixed(3)});`);
  return `    <div id="cap-${i}" class="clip cap" data-start="${g.start.toFixed(3)}" data-duration="${(g.end - g.start).toFixed(3)}" data-track-index="1"><div id="capt-${i}" class="capt">${body}</div></div>`;
}).join('\n');

fs.writeFileSync(path.join(ROOT, 'compositions', 'captions.html'), `<template>
  <style>
    @font-face { font-family: "BahnC"; src: local("Bahnschrift SemiBold Condensed"), local("Bahnschrift"); font-weight: 600; font-stretch: condensed; }
    #root { position: absolute; inset: 0; pointer-events: none; }
    .cap { position: absolute; left: 0; right: 0; top: 1150px; overflow: visible; z-index: 20; }
    .capt { display: flex; flex-direction: column; align-items: center; gap: 10px; }
    .band { background: #00927a; padding: 6px 22px 8px; box-shadow: 0 6px 22px rgba(15, 61, 46, 0.28); }
    .bt { font-family: "BahnC", sans-serif; font-weight: 600; font-stretch: condensed; font-size: 62px; line-height: 1.1; color: #ffffff; white-space: nowrap; }
    .w { display: inline-block; }
    .k { color: #edef8e; }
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
    <script src="lib/rm.js"></script>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { margin: 0; width: 1080px; height: 1920px; overflow: hidden; background: #0f3d2e; }
      #root { position: relative; width: 100%; height: 100%; overflow: hidden; background: #0f3d2e; }
      #world { z-index: 2; }
      #captions { z-index: 4; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${TOTAL}" data-width="1080" data-height="1920">
      <div id="world" data-composition-id="world" data-composition-src="compositions/world.html" data-start="0" data-duration="${TOTAL}" data-track-index="1" data-track-kind="graphics" data-width="1080" data-height="1920"></div>
      <div id="captions" data-composition-id="captions" data-composition-src="compositions/captions.html" data-start="0" data-duration="${TOTAL}" data-track-index="2" data-track-kind="captions" data-width="1080" data-height="1920"></div>
      <audio id="voz" class="clip" src="assets/voz.wav" data-start="0" data-media-start="${OFF}" data-duration="${DUR}" data-track-index="3" data-volume="1" data-fade-out="0.1"></audio>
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
