// Genera compositions/captions.html e index.html (con sus sonidos) desde _transcript/final.json.
// Uso: node scripts/build-transcript.cjs && node scripts/build-captions.cjs
// Video para el canal de YouTube (Marmaduke Grove y la República Socialista): estilo noticiero de época + maquetas.
// Subtítulos dinámicos blancos con palabras clave en amarillo (lo pide el guion), sin créditos (fundido a negro).
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const OFF = 0.3; // el audio arranca aquí (la voz empieza en 0,37 s del original)
const DUR = 75.2; // voz y escenas (la voz termina en 75,31 s del original = 75,01 s del video)
const TOTAL = 76.6; // con el fundido a negro final
const YELLOW = '#FFD23F';
const KEY = new Set(['1932', 'salitre', 'pobreza', 'montero', 'centro-derecha', 'choque', 'izquierda', 'aviador', 'grove', 'golpe', 'estado', 'renunció',
  '12', 'días', 'república', 'socialista', 'caja', 'crédito', 'popular', 'tía', 'rica', 'amnistía', 'partido', 'rapa nui', 'senador', 'cárcel', 'senado»', 'terremoto']);
const KEY_SKIP = [['grove', 75.14 - 0.3], ['estado', 55.78 - 0.3], ['marmaduke', 74.46 - 0.3]]; // apariciones que no se marcan

// Sonidos (14 en total, sin música): [archivo, instante visual, inicio dentro del archivo, duración, volumen, fundido de salida]
const SFX = [
  ['oldfilm.wav', 0.0, 0, 3.1, 0.22, 0.6], // proyector: arranca el noticiero
  ['click.wav', 2.9, 0.11, 0.34, 0.3, 0], // "Crisis del salitre"
  ['oldfilm.wav', 8.05, 0, 1.6, 0.26, 0.5], // foto de Montero (se enciende el proyector)
  ['oldfilm.wav', 26.75, 0, 1.6, 0.26, 0.5], // foto de Grove
  ['whoosh.mp3', 29.7 - 0.37, 1.25, 1.15, 0.4, 0.2], // corte a la base de El Bosque
  ['oldfilm.wav', 33.55, 0, 1.6, 0.26, 0.5], // foto del biplano sobre La Moneda
  ['pop.wav', 36.2, 0, 0.55, 0.32, 0.15], // sello "REPÚBLICA SOCIALISTA"
  ['paper.wav', 38.95, 0.24, 1.6, 0.3, 0.4], // el calendario pierde hojas
  ['data.wav', 40.0, 0.05, 1.25, 0.3, 0.2], // contador "12 días"
  ['cash.mp3', 46.2, 0.12, 1.3, 0.28, 0.3], // la Caja devuelve los objetos
  ['pop.wav', 48.4, 0, 0.55, 0.32, 0.15], // letrero "LA TÍA RICA"
  ['pop.wav', 52.2, 0, 0.55, 0.32, 0.15], // sello "AMNISTÍA"
  ['whoosh.mp3', 61.0 - 0.37, 1.25, 1.15, 0.4, 0.2], // corte al mapa de Rapa Nui
  ['aplausos.mp3', 66.3, 0.1, 3.4, 0.2, 0.9], // ovación en el Senado
];

const clean = (t) => t.toLowerCase().replace(/[¡!¿?.:,]/g, '');
const raw = JSON.parse(fs.readFileSync(path.join(ROOT, '_transcript', 'final.json'), 'utf8'));
const words = raw.map((w) => ({ text: w.text, start: Math.max(0, w.start - OFF), end: w.end - OFF }));

// Frases a mano: cortan en pausas y signos, hasta ~5 palabras o 27 caracteres, sin palabras débiles al final.
const PHRASES = [
  'Imagínate el Santiago', 'de 1932,',
  'el salitre colapsado,', 'la pobreza golpeando', 'las calles', 'y un país al borde', 'del colapso total.',
  'Al mando estaba', 'el presidente', 'Juan Esteban Montero,', 'un líder de centro-derecha', 'respaldado por', 'los partidos tradicionales,',
  'lidiando con', 'un descontento insostenible.',
  'El choque era frontal.', 'El gobierno defendía', 'la legalidad liberal', 'clásica,',
  'mientras la izquierda', 'exigía un giro radical', 'liderado por un militar', 'fuera de serie.',
  'Un aviador rebelde,', 'Marmaduke Grove,', 'lideró finalmente', 'un golpe de Estado', 'certero.',
  'Montero renunció', 'sin disparar un tiro', 'y nació un experimento', 'político insólito.',
  'Experimento el cual', 'duraría apenas', '12 días.',
  'La llamada', 'República Socialista', 'decretó la restitución', 'de objetos empeñados', 'en la Caja', 'de Crédito Popular,', 'la tía rica,',
  'para dar alivio inmediato', 'a los ciudadanos.',
  'Otorgó amnistía', 'a presos políticos', 'y sentó el germen', 'de un Estado', 'con rol social activo', 'que inspiraría', 'más a futuro', 'al Partido Socialista.',
  'Bueno,', 'lo desterraron finalmente', 'a Rapa Nui,', 'pero el pueblo', 'lo convirtió en senador', 'a distancia', 'bajo el lema', '«de la cárcel al Senado».',
  '¿Conocías este terremoto', 'político', 'de nuestra historia', 'y a un personaje', 'como Marmaduke Grove?',
];
// La voz no hace pausa en "rebelde Marmaduke Grove": las comas son solo de escritura.
words.forEach((w) => { if (w.text === 'rebelde') w.text = 'rebelde,'; if (w.text === 'Grove' && w.start < 30) w.text = 'Grove,'; });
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
  if (!next) g.end = Math.min(lastEnd + 0.25, DUR);
  else g.end = next.items[0].start - lastEnd < 0.4 ? next.items[0].start : lastEnd + 0.25;
});

const isKey = (w) => KEY.has(clean(w.text)) && !KEY_SKIP.some(([k, at]) => clean(w.text) === k && Math.abs(w.start - at) < 0.3);
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const tweens = [];
const rows = groups.map((g, i) => {
  const body = g.items.map((w, j) => {
    const id = `w-${i}-${j}`;
    const key = isKey(w);
    // Cada palabra se enciende cuando se dice; las claves se vuelven amarillas con un pequeño golpe de escala.
    if (j > 0) tweens.push(`    tl.fromTo("#${id}", { opacity: 0.45 }, { opacity: 1, duration: 0.08, ease: "none" }, ${w.start.toFixed(3)});`);
    if (key) tweens.push(`    tl.fromTo("#${id}", { color: "#ffffff", scale: 1 }, { color: "${YELLOW}", scale: 1.12, duration: 0.09, ease: "power2.out" }, ${w.start.toFixed(3)});`,
      `    tl.to("#${id}", { scale: 1, duration: 0.16, ease: "sine.inOut" }, ${(w.start + 0.09).toFixed(3)});`);
    return `<span id="${id}" class="w${key ? ' k' : ''}">${esc(w.text)}</span>`;
  }).join(' ');
  tweens.push(`    tl.fromTo("#capt-${i}", { opacity: 0 }, { opacity: 1, duration: 0.16, ease: "sine.inOut" }, ${g.start.toFixed(3)});`);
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
    .w { display: inline-block; }
    .k { margin: 0 3px; text-shadow: 0 2px 14px rgba(0, 0, 0, 0.9), 0 0 18px rgba(255, 210, 63, 0.35); }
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
    <script src="lib/three.min.js"></script>
    <script src="lib/geo.js"></script>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { margin: 0; width: 1080px; height: 1920px; overflow: hidden; background: #000000; }
      #root { position: relative; width: 100%; height: 100%; overflow: hidden; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${TOTAL}" data-width="1080" data-height="1920">
      <div id="world" data-composition-id="world" data-composition-src="compositions/world.html" data-start="0" data-duration="${TOTAL}" data-track-index="1" data-track-kind="graphics" data-width="1080" data-height="1920"></div>
      <div id="captions" data-composition-id="captions" data-composition-src="compositions/captions.html" data-start="0" data-duration="${TOTAL}" data-track-index="2" data-track-kind="captions" data-width="1080" data-height="1920"></div>
      <audio id="narracion" class="clip" src="assets/narracion.mp3" data-start="0" data-media-start="${OFF}" data-duration="${DUR}" data-track-index="3" data-volume="1"></audio>
${sfx.join('\n')}
    </div>
    <script>
      window.__timelines["main"] = gsap.timeline({ paused: true });
    </script>
  </body>
</html>
`);
console.log('frases:', groups.length, '| sonidos:', sfx.length);
console.log(groups.map((g) => g.start.toFixed(2) + '-' + g.end.toFixed(2) + ' ' + g.items.map((w) => w.text).join(' ')).join('\n'));
