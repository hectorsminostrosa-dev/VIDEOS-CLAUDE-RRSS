// Genera compositions/captions.html e index.html (voz y sonidos) desde _transcript/final.json.
// Uso: node scripts/build-transcript.cjs && node scripts/build-captions.cjs
// ORBE · hallazgos arqueológicos: como en los reels de ORBE, no hay subtítulos completos, solo frases clave
// en franjas verde-orbe; las palabras entran a medida que se dicen y las claves van en amarillo lima.
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const OFF = 0; // la voz parte a los 0,4 s: el primer cuadro ya muestra el globo y la obra
const DUR = 42.95; // voz
const TOTAL = 45.0; // con el cierre (logo y píldora)

// Frases clave: [texto exacto de la voz, con "/" donde corta la línea, palabras clave]
// v3: subtítulos completos (la primera frase la dice el titular y el "Conoce más…" lo dice la píldora del cierre)
const PHRASES = [
  ['En Chile, la Ley 17 .288', ['17', '.288']],
  ['establece que los sitios / y objetos arqueológicos', ['arqueológicos']],
  ['son propiedad del Estado,', ['estado']],
  ['aunque estén en tu terreno.', ['terreno']],
  ['Si aparece un hallazgo / durante la excavación,', ['hallazgo']],
  ['hay que detener los trabajos / en ese sector', ['detener']],
  ['y avisar de inmediato', ['inmediato']],
  ['al Consejo de Monumentos / Nacionales.', ['consejo']],
  ['Moverlos, sacarlos / o dañarlos sin autorización', ['autorización']],
  ['es un delito,', ['delito']],
  ['y la responsabilidad / también alcanza', ['responsabilidad']],
  ['a la empresa / y a los contratistas.', ['empresa', 'contratistas']],
  ['Por eso, lo mejor / es anticiparse,', ['anticiparse']],
  ['estudiar el componente / arqueológico', ['arqueológico']],
  ['antes de empezar / a construir.', ['antes']],
  ['En ORBE te acompañamos', ['orbe']],
  ['con especialistas / en arqueología', ['especialistas']],
  ['y gestión ante el Consejo.', ['gestión']],
];

// Sonidos: [archivo, instante visual, inicio dentro del archivo, duración, volumen, fundido de salida]
const SFX = [
  ['whoosh.mp3', 3.3 - 0.37, 1.25, 1.15, 0.4, 0.2], // la nube de puntos se vuelve maqueta
  ['pop.wav', 3.56, 0, 0.55, 0.32, 0.15], // "…NO TE PERTENECEN?"
  ['click.wav', 5.52 - 0.11, 0, 0.5, 0.3, 0.1], // tarjeta LEY 17.288
  ['click.wav', 18.82 - 0.11, 0, 0.5, 0.3, 0.1], // sello AVISO INMEDIATO
  ['pop.wav', 24.94, 0, 0.55, 0.32, 0.15], // franja "= DELITO"
  ['whoosh.mp3', 29.95 - 0.37, 1.25, 1.15, 0.4, 0.2], // de la obra al escaneo LiDAR
  ['click.wav', 31.56 - 0.11, 0, 0.5, 0.3, 0.1], // caja ANTICIPARSE
  ['pop.wav', 41.24, 0, 0.55, 0.32, 0.15], // píldora ORBECONSULTORES.COM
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
  return { lines: L, keys: new Set(keys), start: words[k].start - 0.12, end: words[k + flat.length - 1].end + 0.7 };
});
groups.forEach((g, i) => { const n = groups[i + 1]; g.end = Math.min(g.end, g.start + 0.12 + (g.lines.flat().slice(-1)[0].end - g.lines[0][0].start) + 0.45); if (n && g.end > n.start - 0.04) g.end = n.start - 0.04; });

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const tweens = [];
const rows = groups.map((g, i) => {
  const body = g.lines.map((l, li) => {
    const lastLine = li === g.lines.length - 1;
    const ws = l.map((w, j) => {
      const id = `w-${i}-${li}-${j}`;
      // v3: la frase entra completa (subtítulo normal); se quita solo el punto o la coma final de la frase
      const txt = lastLine && j === l.length - 1 ? w.text.replace(/[,]$/, '').replace(/(\D)\.$/, '$1') : w.text;
      const glue = j > 0 && /^\./.test(w.text) ? '' : (j > 0 ? ' ' : '');
      return `${glue}<span id="${id}" class="w${g.keys.has(clean(w.text)) || g.keys.has(w.text) ? ' k' : ''}">${esc(txt)}</span>`;
    }).join('');
    return `<div id="b-${i}-${li}" class="band"><span class="bt">${ws}</span></div>`;
  }).join('');
  tweens.push(`    tl.fromTo("#capt-${i}", { opacity: 0 }, { opacity: 1, duration: 0.16, ease: "sine.out" }, ${g.start.toFixed(3)});`);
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
