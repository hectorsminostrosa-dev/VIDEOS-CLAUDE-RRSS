// Genera compositions/captions.html e index.html (video del usuario, recuadro PiP y sonidos) desde _transcript/final.json.
// Uso: node scripts/build-transcript.cjs && node scripts/build-captions.cjs
// Video de SP Digital: paleta roja, blanca y negra. Subtítulos blancos que se encienden palabra a palabra; las claves llevan recuadro rojo.
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const OFF = 0; // la voz empieza en el cuadro 0 (el video del usuario parte a mitad de la primera palabra)
const DUR = 128.75; // voz y escenas
const TOTAL = 130.0; // con el fundido a negro final
const VIDEO_LEN = 130.0;
const KEY = new Set(['cortina', 'online', '2006', 'familiar', 'importantes', '2022', 'apretarse', '2026', 'compra', 'deudas', 'informadas',
  'líder', 'retractar', 'decaer', 'mayoristas', 'crédito', 'entropía', 'desorden', 'dirección', '10', 'desmoronar', 'aceleró',
  'tribunal', 'costoso', 'tiempo', 'sustentable', 'liquidación', 'logística', 'marketing', 'rostro', 'tournament', 'conversando']);

// Sonidos: [archivo, instante visual, inicio dentro del archivo (silencio que se salta), duración, volumen, fundido de salida]
// Click, Pop y Whoosh 2 a 3 veces cada uno; Data en cada cifra que sube; Shutter con destello en cada foto.
const SFX = [
  ['click.wav', 2.6 - 0.11, 0, 0.5, 0.3, 0.1], // la tienda online se apaga
  ['data.wav', 7.5, 0.05, 1.25, 0.3, 0.3], // 0 → 27 millones de dólares
  ['pop.wav', 12.04, 0, 0.55, 0.32, 0.15], // la prensa aprieta las monedas
  ['whoosh.mp3', 15.8 - 0.37, 1.25, 1.15, 0.4, 0.2], // a la compra de la tienda
  ['data.wav', 23.98, 0.05, 1.25, 0.3, 0.3], // 0 → 4.376 millones
  ['pop.wav', 27.94, 0, 0.55, 0.32, 0.15], // la silla vacía
  ['click.wav', 35.78 - 0.11, 0, 0.5, 0.3, 0.1], // el contrato se rompe
  ['data.wav', 41.1, 0.05, 1.25, 0.3, 0.3], // 0 → 3.454 millones (proveedores)
  ['whoosh.mp3', 49.9 - 0.37, 1.25, 1.15, 0.4, 0.2], // a la entropía
  ['whoosh.mp3', 84.1 - 0.37, 1.25, 1.15, 0.4, 0.2], // al juicio
  ['pop.wav', 87.18, 0, 0.55, 0.32, 0.15], // golpe del martillo
  ['shutter.wav', 101.3, 0.1, 0.43, 0.35, 0.12], // nota de La Tercera
  ['click.wav', 103.56 - 0.11, 0, 0.5, 0.3, 0.1], // sello "liquidación"
  ['shutter.wav', 113.56, 0.1, 0.43, 0.35, 0.12], // foto: rostro de la tienda
  ['shutter.wav', 115.82, 0.1, 0.43, 0.35, 0.12], // logo SP Gaming Tournament
  ['shutter.wav', 116.4, 0.1, 0.43, 0.35, 0.12], // foto del equipo con el trofeo
];

// Recuadro del video (PiP): arriba a la derecha, 300 x 533 px. [inicio, fin, 'pip' | 'full']
const PIP = { x: 750, y: 190, s: 300 / 1080 };
const MOVES = [[10.5, 11.1, 'full'], [15.5, 16.1, 'pip'], [26.3, 26.9, 'full'], [37.9, 38.5, 'pip'], [58.3, 58.9, 'full'],
  [69.2, 69.8, 'pip'], [83.8, 84.4, 'full'], [100.9, 101.5, 'pip'], [106.3, 106.9, 'full'], [112.8, 113.4, 'pip'], [117.1, 117.7, 'full']];

const clean = (t) => t.toLowerCase().replace(/[¡!¿?.:,…]/g, '');
const raw = JSON.parse(fs.readFileSync(path.join(ROOT, '_transcript', 'final.json'), 'utf8'));
const words = raw.map((w) => ({ text: w.text, start: Math.max(0, w.start - OFF), end: w.end - OFF }));

// Frases a mano: cortan en pausas y signos, hasta ~5 palabras o 28 caracteres, sin palabras débiles al final.
const PHRASES = [
  'Cerró la cortina', 'de forma presencial', 'y de forma online.',
  'Partió el 2006', 'como un negocio familiar', 'para luego convertirse', 'en una de las tiendas', 'de tecnología', 'más importantes del país.',
  'Sin embargo,', 'después del 2022,', 'empezó a apretarse', 'económicamente.',
  'Este año, el 2026,', 'la tienda pasó', 'por un proceso de compra', 'que luego de ser adquirida,', 'empezaron a aparecer', 'unas deudas', 'que no estaban informadas.',
  'Eso dejó a SP sin líder.', 'Imagínense,', 'una persona o una empresa,', 'una entidad', 'o una organización', 'que estaba comprando', 'SP Digital,',
  'después empieza a retractar', 'y quedan automáticamente', 'sin líder.',
  'Y aquí es donde empieza', 'a decaer el negocio', 'porque los mayoristas', 'empiezan a cerrar', 'las puertas de crédito', 'y empiezan a dejar',
  'de venderles', 'lo que hace muy difícil', 'el sustento del negocio.',
  'Esto generó lo que se llama', 'entropía organizacional,', 'que es cuando', 'una organización tiende', 'al desorden por naturaleza.',
  'Y se potenció aún más,', 'sabiendo que no había', 'ningún líder que diera', 'dirección comercial', 'o que algo de dirección', 'diera para poder tomar', 'decisiones en la empresa.',
  'A raíz de esto,', 'gente que venía trabajando', '10 años o más', 'en SP Digital', 'empezó a buscar trabajo', 'y se empezó a desmoronar', 'por dentro.',
  'Por lo cual,', 'esta entropía organizacional', 'que empezó a pasar', 'se aceleró', 'de forma muy rápida.',
  'Después de identificar', 'estas deudas,', 'apelar en el tribunal', 'o levantar un juicio', 'por esto iba a ser', 'mucho más costoso', 'y mucho más tiempo.',
  'Tiempo que no podía', 'aguantar la empresa', 'y evidentemente', 'no iba a ser sustentable', 'económicamente', 'debido a las condiciones', 'en las que se encontraba.',
  'Es por esto que', 'SP Digital pidió', 'su propia liquidación', 'a través de su nuevo', 'representante legal.',
  'Trabajé en SP Digital', 'partiendo la parte', 'de logística,', 'luego escalando un poco', 'la parte comercial', 'y desarrollando', 'el área de marketing.',
  'Fui rostro de la tienda', 'y adicionalmente creé', 'SP Gaming Tournament.',
  'Hasta los días de hoy', 'sigo conversando', 'con la gente', 'que trabajaba ahí', 'del tiempo que yo conocí.',
  'Y bueno, en verdad', 'es bastante penoso el...', 'No, no es penoso', 'la palabra.',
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

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const tweens = [];
const rows = groups.map((g, i) => {
  const body = g.items.map((w, j) => {
    const id = `w-${i}-${j}`;
    const key = KEY.has(clean(w.text));
    // Cada palabra se enciende cuando se dice; en las claves aparece el recuadro rojo (como una selección de texto) mientras se dice.
    if (j > 0) tweens.push(`    tl.fromTo("#${id}", { opacity: 0.45 }, { opacity: 1, duration: 0.08, ease: "none" }, ${w.start.toFixed(3)});`);
    if (key) {
      const off = Math.min(g.end - 0.14, Math.max(w.end + 0.35, w.start + 0.6));
      tweens.push(`    tl.fromTo("#h-${i}-${j}", { opacity: 0 }, { opacity: 1, duration: 0.1, ease: "sine.out" }, ${w.start.toFixed(3)});`);
      if (off < g.end - 0.15) tweens.push(`    tl.to("#h-${i}-${j}", { opacity: 0, duration: 0.14, ease: "sine.inOut" }, ${off.toFixed(3)});`);
    }
    return key ? `<span id="${id}" class="w k"><span id="h-${i}-${j}" class="hl"></span><span class="kt">${esc(w.text)}</span></span>` : `<span id="${id}" class="w">${esc(w.text)}</span>`;
  }).join(' ');
  tweens.push(`    tl.fromTo("#capt-${i}", { opacity: 0 }, { opacity: 1, duration: 0.16, ease: "sine.out" }, ${g.start.toFixed(3)});`);
  tweens.push(`    tl.to("#capt-${i}", { opacity: 0, duration: 0.13, ease: "sine.inOut" }, ${(g.end - 0.14).toFixed(3)});`);
  return `    <div id="cap-${i}" class="clip cap" data-start="${g.start.toFixed(3)}" data-duration="${(g.end - g.start).toFixed(3)}" data-track-index="1"><div id="capt-${i}" class="capt">${body}</div></div>`;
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
      font-size: 62px;
      line-height: 1.28;
      color: #ffffff;
      text-shadow: 0 2px 14px rgba(0, 0, 0, 0.9), 0 0 3px rgba(0, 0, 0, 0.7);
    }
    .w { display: inline-block; position: relative; }
    .w + .w { margin-left: 0.06em; }
    .kt { position: relative; }
    .hl { position: absolute; left: -0.14em; right: -0.14em; top: 0.06em; bottom: 0.02em; background: rgba(206, 16, 36, 0.92); border: 2px solid #ff7a86; border-radius: 7px; opacity: 0; box-shadow: 0 4px 18px rgba(0, 0, 0, 0.45); }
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

// Recuadro: el video se achica a la esquina (queda sobre la escena 3D) o vuelve a pantalla completa (queda bajo los objetos 3D).
const R = 30 / PIP.s, B = 4 / PIP.s;
const pipTw = [
  `      tl.set("#cam-wrap", { x: ${PIP.x}, y: ${PIP.y}, scale: ${PIP.s.toFixed(5)}, borderRadius: ${R.toFixed(1)}, zIndex: 3 }, 0);`,
  `      tl.set("#cam-frame", { opacity: 1, borderRadius: ${R.toFixed(1)} }, 0);`,
];
MOVES.forEach(([a, b, to]) => {
  const pip = to === 'pip';
  if (pip) pipTw.push(`      tl.set("#cam-wrap", { zIndex: 3 }, ${a});`);
  pipTw.push(`      tl.to("#cam-wrap", { x: ${pip ? PIP.x : 0}, y: ${pip ? PIP.y : 0}, scale: ${pip ? PIP.s.toFixed(5) : 1}, borderRadius: ${pip ? R.toFixed(1) : 0}, duration: ${(b - a).toFixed(2)}, ease: "power2.inOut" }, ${a});`);
  pipTw.push(`      tl.to("#cam-frame", { opacity: ${pip ? 1 : 0}, borderRadius: ${pip ? R.toFixed(1) : 0}, duration: ${(b - a).toFixed(2)}, ease: "power2.inOut" }, ${a});`);
  if (!pip) pipTw.push(`      tl.set("#cam-wrap", { zIndex: 1 }, ${b});`);
});

fs.writeFileSync(path.join(ROOT, 'index.html'), `<!doctype html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1080, height=1920" />
    <script src="lib/gsap.min.js"></script>
    <script src="lib/three.min.js"></script>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { margin: 0; width: 1080px; height: 1920px; overflow: hidden; background: #000000; }
      #root { position: relative; width: 100%; height: 100%; overflow: hidden; background: #000000; }
      #cam-wrap { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; overflow: hidden; transform-origin: 0 0; z-index: 1; box-shadow: 0 30px 90px rgba(0, 0, 0, 0.55); }
      #cam { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; object-fit: cover; }
      #cam-frame { position: absolute; inset: 0; border: ${B.toFixed(1)}px solid rgba(255, 255, 255, 0.92); opacity: 0; pointer-events: none; }
      #world { z-index: 2; }
      #captions { z-index: 4; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${TOTAL}" data-width="1080" data-height="1920">
      <div id="cam-wrap" data-layout-allow-overflow>
        <video id="cam" class="clip" src="assets/video/hector.mp4" muted playsinline data-start="0" data-duration="${VIDEO_LEN}" data-track-index="0"></video>
        <div id="cam-frame"></div>
      </div>
      <div id="world" data-composition-id="world" data-composition-src="compositions/world.html" data-start="0" data-duration="${TOTAL}" data-track-index="1" data-track-kind="graphics" data-width="1080" data-height="1920"></div>
      <div id="captions" data-composition-id="captions" data-composition-src="compositions/captions.html" data-start="0" data-duration="${TOTAL}" data-track-index="2" data-track-kind="captions" data-width="1080" data-height="1920"></div>
      <audio id="voz" class="clip" src="assets/voz.wav" data-start="0" data-media-start="${OFF}" data-duration="${DUR}" data-track-index="3" data-volume="1" data-fade-out="0.15"></audio>
${sfx.join('\n')}
    </div>
    <script>
      const tl = gsap.timeline({ paused: true });
${pipTw.join('\n')}
      tl.set({}, {}, ${TOTAL});
      window.__timelines["main"] = tl;
    </script>
  </body>
</html>
`);
console.log('frases:', groups.length, '| sonidos:', sfx.length);
console.log(groups.map((g) => g.start.toFixed(2) + '-' + g.end.toFixed(2) + ' ' + g.items.map((w) => w.text).join(' ')).join('\n'));
