// Genera compositions/captions.html e index.html (con sus sonidos) desde _transcript/final.json.
// Estilo del canal (PDF "Guiones YouTube"): Montserrat 700, 64 px, blancos, con sombra marcada, a 1080 px,
// palabra clave con recuadro amarillo #FFD400 y texto tinta #1B1035, solo mientras se dice.
// Uso: node scripts/build-transcript.cjs && node scripts/build-captions.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const OFF = 0.25; // el audio arranca en este punto (la voz empieza en 0,4 s del original)
const DUR = 59.0; // voz y escenas (la voz termina en 58,8 s)
const TOTAL = 62.0; // con la tarjeta final "SUSCRÍBETE"
const FPS_FRAME = 1 / 60;
// Palabras con recuadro amarillo: texto@segundo del video (una aparición concreta).
const KEY_AT = [['minera', 0.41], ['enteraste', 4.03], ['falla', 6.95], ['eléctrica', 7.27], ['solución', 12.43], ['ácida', 13.03], ['mapocho', 18.63],
  ['seis', 21.87], ['ocho', 22.51], ['maipo', 28.27], ['siete', 33.65], ['veces', 34.15], ['cárcel', 40.17], ['racionar', 44.35], ['turnos', 48.87], ['descarta', 52.49]];
// La pregunta final la dice una tarjeta grande: esas frases no van como subtítulo.
const SKIP = new Set(['¿tú estarías dispuesto', 'a quedarte sin agua', 'por una contaminación', 'que no provocaste?']);

// Sonidos con moderación (11): Pop 3, Click 3, Whoosh 2, Data 2 y una gota.
const POPS = [5.55, 22.51, 44.35]; // "25 de noviembre" · "6 de 8 plantas" · "¿Racionamiento?"
const CLICKS = [30.31, 41.25, 51.9]; // "según la sanitaria" · rótulo del gobernador · timbre "DESCARTADO"
const WHOOSHES = [15.1, 40.9]; // de la mina al mapa · a Santiago
const DATAS = [33.4, 38.9]; // contador de fiscalizaciones · bloques de años
const SNIPS = [];
const DROPS = [56.3]; // la última gota
const VOL = { click: 0.3, pop: 0.32, whoosh: 0.4, data: 0.3, snip: 0.35, drop: 0.4 };
const LEAD = { click: 0.11, data: 0.05, snip: 0.0, drop: 0.0 };
const WHOOSH_START = 1.25, WHOOSH_PEAK = 0.37;

const PHRASES = [
  'Una minera contaminó', 'el río que da agua', 'a parte de Santiago.', '¿Te enteraste?',
  'Porque el 25 de noviembre,', 'una falla eléctrica', 'en la minera Los Bronces,', 'mina de Anglo American,',
  'hizo rebalsar piscinas', 'con solución ácida', 'para extraer cobre.',
  'Parte llegó al río', 'San Francisco,', 'que alimenta', 'al río Mapocho.',
  'Resultado,', 'Aguas Andinas detuvo', 'seis de sus ocho plantas', 'que abastecen a', 'Lo Barnechea,', 'Vitacura y Las Condes.',
  'El agua sigue llegando', 'desde el río Maipo,', 'y la sanitaria asegura', 'que cumple la norma.',
  'La Superintendencia', 'ya fiscalizó la mina', 'siete veces,', 'y vecinos la denunciaron.',
  'Si hay responsables', 'penales, podrían enfrentar', 'hasta cinco años de cárcel.',
  'El gobernador', 'Claudio Orrego advirtió', 'que Santiago podría', 'racionar el agua', 'por primera vez', 'en su historia.',
  'Racionar es repartirla', 'por turnos.', 'Cortes programados', 'por sector.', 'El Gobierno lo descarta.',
  'Pero,', '¿tú estarías dispuesto', 'a quedarte sin agua', 'por una contaminación', 'que no provocaste?',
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
DATAS.forEach((t, i) => addSfx(`sfx-data-${i}`, 'data.wav', Math.max(0, t - LEAD.data + FPS_FRAME), 1.25, VOL.data, ' data-fade-out="0.2"'));
SNIPS.forEach((t, i) => addSfx(`sfx-snip-${i}`, 'snip.wav', Math.max(0, t - LEAD.snip + FPS_FRAME), 0.6, VOL.snip, ' data-fade-out="0.1"'));
DROPS.forEach((t, i) => addSfx(`sfx-drop-${i}`, 'drop.wav', Math.max(0, t - LEAD.drop + FPS_FRAME), 0.7, VOL.drop, ' data-fade-out="0.1"'));

fs.writeFileSync(path.join(ROOT, 'index.html'), `<!doctype html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1080, height=1920" />
    <script src="lib/gsap.min.js"></script>
    <script src="lib/three.min.js"></script>
    <script src="lib/stgo.js"></script>
    <style>
      @font-face { font-family: "Montserrat"; src: url("assets/fonts/montserrat.ttf") format("truetype"); font-weight: 100 900; }
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { margin: 0; width: 1080px; height: 1920px; overflow: hidden; background: #0047FF; }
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
