// Genera compositions/captions.html e index.html (con sus sonidos) desde _transcript/final.json.
// Estilo del canal (PDF "Guiones YouTube"): Montserrat 700, 64 px, blancos, con sombra marcada, a 1080 px,
// palabra clave con recuadro amarillo #FFD400 y texto tinta #1B1035, solo mientras se dice.
// Uso: node scripts/build-transcript.cjs && node scripts/build-captions.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const OFF = 2.55; // recorte inicial: quita el "Aló" (0,40 a 0,62 s) y el silencio; "Atención" empieza en 2,65 s del original
const DUR = 57.85; // voz y escenas (la voz termina en 60,03 s del original = 57,48 s del video)
const TOTAL = 60.85; // con la tarjeta final "SUSCRÍBETE"
const FPS_FRAME = 1 / 60;
// Palabras con recuadro amarillo: texto@segundo del video (una aparición concreta).
const KEY_AT = [['jueves', 4.67], ['mirosevic', 6.65], ['24', 8.67], ['grinch', 15.81], ['romero', 19.67], ['cajera', 26.59],
  ['pega', 35.47], ['hábil', 38.29], ['25', 40.67], ['rojo', 42.07], ['ronchas', 45.59], ['pala', 51.99], ['tarjeta', 54.65], ['25', 57.03]];
const SKIP = new Set([]); // frases que no van como subtítulo (las dice una tarjeta)

// Sonidos con moderación (14): Pop 3, Click 3, Whoosh 2, Shutter 3 (fotos), sirena, golpe metálico de la pala.
const POPS = [0.25, 24.3, 45.59]; // sello "ÚLTIMO MINUTO" · sello "ES VERDAD" · ronchas
const CLICKS = [4.67, 40.67, 54.65]; // "un día jueves" · el 25 en rojo · tarjeta marcada
const WHOOSHES = [30.55, 52.72]; // calendario · el remedio
const SHUTTERS = [6.23, 15.49, 19.27]; // Mirosevic · tuit · Romero
const SIRENS = [0.0];
const METALS = [51.99]; // la pala se clava
const VOL = { click: 0.3, pop: 0.32, whoosh: 0.4, shutter: 0.35, siren: 0.12, metal: 0.3 };
const LEAD = { click: 0.11, shutter: 0.1, metal: 0.07 };
const WHOOSH_START = 1.25, WHOOSH_PEAK = 0.37;

const PHRASES = [
  'Atención, Chile:', 'Denuncian que quieren', 'hacer trabajar al Congreso…', 'un día jueves.',
  'El senador Vlado Mirosevic', 'citó a sesión', 'el 24 de diciembre', 'por la reforma migratoria.',
  'Instantáneamente reaccionaron', 'todo el mundo,', 'catalogándolo como', '«El Grinch llegó al Senado».',
  'Especialmente el diputado', 'Agustín Romero', 'del Partido Republicano', 'dice que los funcionarios', 'también tienen familia.',
  'Y es verdad,', 'también tienen familia', 'la cajera,', 'el chofer de la micro,', 'la enfermera', 'y el guardia del mall.',
  '¿Pero dónde va a estar', 'mucha de esa gente', 'el día 24?', 'Sí, en la pega,',
  'porque el 24', 'sigue siendo día hábil,', 'la Navidad', 'en estricto rigor', 'es el 25,', 'sale en rojo', 'en el calendario', 'por si quieren revisar.',
  'Así que si a alguien', 'le salen ronchas', 'por sesionar un día 24,', 'no le eches la culpa', 'al Grinch.', 'Eso es básicamente', 'alergia a la pala.',
  '¿Y cuál sería', 'el tratamiento?', 'Marcar tarjeta', 'y feliz Navidad,', 'pero el 25.',
];

/* ---------- desde aquí, igual en los dos videos ---------- */
const clean = (t) => t.toLowerCase().replace(/[¡!¿?.«»:,]/g, '');
const raw = JSON.parse(fs.readFileSync(path.join(ROOT, '_transcript', 'final.json'), 'utf8'));
const words = raw.map((w) => ({ text: w.text, start: Math.max(0, w.start - OFF), end: w.end - OFF }));
const isKey = (w) => KEY_AT.some(([k, at]) => clean(w.text) === k && Math.abs(w.start - at) < 0.3);
const groups = [];
{
  let k = 0;
  PHRASES.forEach((p) => {
    const n = p.split(' ').length;
    const items = words.slice(k, k + n);
    if (items.map((w) => w.text).join(' ') !== p) throw new Error('La frase no calza con la voz: "' + p + '" / "' + items.map((w) => w.text).join(' ') + '"');
    if (p.length > 27 || n > 5) console.warn('Frase larga:', p);
    groups.push({ p, items });
    k += n;
  });
  if (k !== words.length) throw new Error('Sobran palabras: ' + words.slice(k).map((w) => w.text).join(' '));
}
groups.forEach((g, i) => {
  g.start = g.items[0].start;
  const lastEnd = g.items[g.items.length - 1].end;
  const next = groups[i + 1];
  if (!next) g.end = Math.min(lastEnd + 0.3, DUR);
  else g.end = next.items[0].start - lastEnd < 0.45 ? next.items[0].start : lastEnd + 0.3;
});
const keysUsed = KEY_AT.filter(([k, at]) => !words.some((w) => clean(w.text) === k && Math.abs(w.start - at) < 0.3));
if (keysUsed.length) console.warn('Claves sin palabra:', JSON.stringify(keysUsed));

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const tweens = [];
const rows = groups.filter((g) => !SKIP.has(g.p)).map((g, i) => {
  const body = g.items.map((w, j) => {
    if (!isKey(w)) return esc(w.text);
    const id = `kw-${i}-${j}`;
    const off = Math.max(w.end, w.start + 0.45);
    tweens.push(`    tl.fromTo("#${id}", { opacity: 0, scale: 0.7 }, { opacity: 1, scale: 1, duration: 0.12, ease: "back.out(2.5)" }, ${(w.start - 0.03).toFixed(3)});`);
    tweens.push(`    tl.fromTo("#${id}t", { color: "#ffffff" }, { color: "#1B1035", duration: 0.08, ease: "none" }, ${(w.start - 0.03).toFixed(3)});`);
    if (off < g.end - 0.2) {
      tweens.push(`    tl.to("#${id}", { opacity: 0, duration: 0.12, ease: "sine.inOut" }, ${off.toFixed(3)});`);
      tweens.push(`    tl.to("#${id}t", { color: "#ffffff", duration: 0.12, ease: "none" }, ${off.toFixed(3)});`);
    }
    return `<span class="kw"><span id="${id}" class="kwb"></span><span id="${id}t" class="kwt">${esc(w.text)}</span></span>`;
  }).join(' ');
  tweens.push(`    tl.fromTo("#capt-${i}", { opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1, duration: 0.14, ease: "back.out(2)" }, ${g.start.toFixed(3)});`);
  tweens.push(`    tl.to("#capt-${i}", { opacity: 0, duration: 0.12, ease: "sine.inOut" }, ${(g.end - 0.13).toFixed(3)});`);
  return `    <div id="cap-${i}" class="clip cap" data-start="${g.start.toFixed(3)}" data-duration="${(g.end - g.start).toFixed(3)}" data-track-index="1"><div id="capt-${i}" class="capt">${body}</div></div>`;
}).join('\n');

fs.writeFileSync(path.join(ROOT, 'compositions', 'captions.html'), `<template>
  <style>
    @font-face { font-family: "Montserrat"; src: url("assets/fonts/montserrat.ttf") format("truetype"); font-weight: 100 900; }
    #root { position: absolute; inset: 0; pointer-events: none; }
    .cap { position: absolute; left: 60px; right: 150px; top: 1080px; text-align: center; overflow: visible; z-index: 20; }
    .capt {
      display: inline-block;
      font-family: "Montserrat", sans-serif;
      font-weight: 700;
      font-size: 64px;
      line-height: 1.2;
      color: #ffffff;
      text-shadow: 0 4px 0 rgba(0, 0, 0, 0.35), 0 2px 16px rgba(0, 0, 0, 0.5);
      transform-origin: 50% 60%;
    }
    .kw { position: relative; display: inline-block; padding: 0 12px; margin: 0 -6px; isolation: isolate; }
    .kwb { position: absolute; inset: 4px 0 0 0; z-index: -1; background: #FFD400; border-radius: 14px; box-shadow: 0 5px 0 rgba(27, 16, 53, 0.35); opacity: 0; }
    .kwt { text-shadow: none; }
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

const sfx = [];
let track = 5;
const addSfx = (id, file, start, dur, vol, extra = '') => {
  if (start < 0 || start >= DUR) return;
  const d = Math.min(dur, TOTAL - start);
  sfx.push(`      <audio id="${id}" class="clip" src="assets/sfx/${file}" data-start="${start.toFixed(3)}" data-duration="${d.toFixed(3)}" data-track-index="${track++}" data-volume="${vol}"${extra}></audio>`);
};
POPS.forEach((t, i) => addSfx(`sfx-pop-${i}`, 'pop.wav', t + FPS_FRAME, 0.55, VOL.pop, ' data-fade-out="0.15"'));
CLICKS.forEach((t, i) => addSfx(`sfx-click-${i}`, 'click.wav', Math.max(0, t - LEAD.click + FPS_FRAME), 0.45, VOL.click));
WHOOSHES.forEach((c, i) => addSfx(`sfx-whoosh-${i}`, 'whoosh.mp3', c - WHOOSH_PEAK + FPS_FRAME, 1.15, VOL.whoosh, ` data-media-start="${WHOOSH_START}" data-fade-out="0.2"`));
SHUTTERS.forEach((t, i) => addSfx(`sfx-shutter-${i}`, 'shutter.wav', Math.max(0, t - LEAD.shutter + FPS_FRAME), 0.7, VOL.shutter));
SIRENS.forEach((t, i) => addSfx(`sfx-siren-${i}`, 'sirena.wav', t, 2.6, VOL.siren, ' data-fade-out="0.6"'));
METALS.forEach((t, i) => addSfx(`sfx-metal-${i}`, 'metal.wav', Math.max(0, t - LEAD.metal + FPS_FRAME), 1.6, VOL.metal, ' data-fade-out="0.4"'));

fs.writeFileSync(path.join(ROOT, 'index.html'), `<!doctype html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1080, height=1920" />
    <script src="lib/gsap.min.js"></script>
    <style>
      @font-face { font-family: "Montserrat"; src: url("assets/fonts/montserrat.ttf") format("truetype"); font-weight: 100 900; }
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { margin: 0; width: 1080px; height: 1920px; overflow: hidden; background: #6A2BFF; }
      #root { position: relative; width: 100%; height: 100%; overflow: hidden; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${TOTAL}" data-width="1080" data-height="1920">
      <div id="world" data-composition-id="world" data-composition-src="compositions/world.html" data-start="0" data-duration="${TOTAL}" data-track-index="1" data-track-kind="graphics" data-width="1080" data-height="1920"></div>
      <div id="captions" data-composition-id="captions" data-composition-src="compositions/captions.html" data-start="0" data-duration="${TOTAL}" data-track-index="2" data-track-kind="captions" data-width="1080" data-height="1920"></div>
      <audio id="narracion" class="clip" src="assets/narracion.wav" data-start="0" data-media-start="${OFF}" data-duration="${DUR}" data-track-index="3" data-volume="1"></audio>
      <audio id="musica" class="clip" src="assets/musica.wav" data-start="0" data-duration="${TOTAL}" data-track-index="4" data-volume="1"></audio>
${sfx.join('\n')}
    </div>
    <script>
      window.__timelines["main"] = gsap.timeline({ paused: true });
    </script>
  </body>
</html>
`);
console.log('frases:', groups.length, '| sonidos:', sfx.length);
console.log(groups.map((g) => g.start.toFixed(2) + '-' + g.end.toFixed(2) + ' ' + g.items.map((w) => (isKey(w) ? '[' + w.text + ']' : w.text)).join(' ')).join('\n'));
