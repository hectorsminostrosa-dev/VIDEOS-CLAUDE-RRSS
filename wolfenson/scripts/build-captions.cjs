// Genera compositions/captions.html e index.html (voz y sonidos) desde _transcript/final.json.
// Uso: node scripts/build-transcript.cjs && node scripts/build-captions.cjs
// Ariel Wolfenson, "el mejor abogado de Chile" (CERO ANESTESIA): subtítulos blancos que se encienden palabra a palabra; las claves llevan recuadro magenta.
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const OFF = 0.4; // la voz parte a los 0,62 s: se recortan 0,4 s
const DUR = 88.75; // voz y escenas (la última palabra termina a los 88,84 s del audio)
const TOTAL = 91.8; // con el cierre de créditos
const KEY = new Set(['mejor', 'expulsar', '105', 'denuncias', 'abandonarlos', 'rematada', 'accidente', 'aysén', '25', 'planos', 'querella', 'misma', 'cuotas', 'apropiación', 'desconfíen']);

// Sonidos: [archivo, instante visual (tiempo del video), inicio dentro del archivo, duración, volumen, fundido de salida]
const SFX = [
  ['pop.wav', 2.76, 0, 0.55, 0.32, 0.15], // globo "el mejor abogado de Chile"
  ['click.wav', 5.35 - 0.11, 0, 0.5, 0.3, 0.1], // aparece el video del auto
  ['pop.wav', 11.24, 0, 0.55, 0.32, 0.15], // sello EXPULSADO
  ['shutter.wav', 12.3, 0.1, 0.43, 0.35, 0.12], // captura de 24 Horas
  ['data.wav', 16.96, 0.05, 1.2, 0.3, 0.2], // contador 105 páginas
  ['whoosh.mp3', 21.3 - 0.37, 1.25, 1.15, 0.4, 0.2], // al expediente
  ['click.wav', 30.98 - 0.11, 0, 0.5, 0.3, 0.1], // sello REMATADA
  ['whoosh.mp3', 36.9 - 0.37, 1.25, 1.15, 0.4, 0.2], // al mapa de Aysén
  ['data.wav', 45.62, 0.05, 1.2, 0.3, 0.2], // contador 25 millones
  ['click.wav', 49.04 - 0.11, 0, 0.5, 0.3, 0.1], // "COMPRA NO POSIBLE"
  ['pop.wav', 60.58, 0, 0.55, 0.32, 0.15], // sello COMPRADA
  ['shutter.wav', 78.9, 0.1, 0.43, 0.35, 0.12], // vuelve el retrato
];

const clean = (t) => t.toLowerCase().replace(/[¡!¿?.:,…]/g, '');
const raw = JSON.parse(fs.readFileSync(path.join(ROOT, '_transcript', 'final.json'), 'utf8'));
const words = raw.map((w) => ({ text: w.text, start: Math.max(0, w.start - OFF), end: w.end - OFF }));

// Frases a mano: cortan en pausas y signos, hasta 5 palabras o 27 caracteres.
const PHRASES = [
  '¿Conoces a este personaje?', 'Se hace llamar', 'el mejor abogado de Chile', 'y presume autos de lujo', 'y un yate', 'en redes sociales.',
  'Pero el Colegio de Abogados', 'lo acaba de expulsar.',
  'Este es Ariel Wolfenson,', 'abogado que acaba', 'de ser expulsado', 'de su colegio', 'con un fallo', 'de 105 páginas,', 'el cual reúne', '6 denuncias', 'de sus clientes.',
  'Lo acusan de abandonarlos,', 'engañarlos sobre juicios', 'y cobrarles', 'sin justificación.',
  'En un caso,', 'llegó al tribunal', 'dos días después', 'de que la casa', 'de su cliente', 'fuera rematada.',
  'En otro,', 'llegó tarde', 'a una audiencia clave', 'y culpó a un accidente', 'que nunca probó.',
  'Pero hay más.', 'Un policía', 'de República Checa', 'quería comprar', 'una parcela en Aysén', 'y lo contrató', 'para hacer los trámites.',
  'Para la compra,', 'le transfirió', 'unos 25 millones de pesos.',
  'Pero Wolfenson le dijo', 'que no se podía comprar,', 'que los planos', 'no coincidían', 'y faltaban documentos.',
  'El policía pidió', 'su dinero de vuelta.', 'Según su querella,', 'nunca lo recibió.',
  'Lo más curioso es que', 'después el policía compró', 'la misma parcela', 'con los mismos documentos', 'que Wolfenson', 'había rechazado.',
  'Ariel Wolfenson dice que', 'devolverá el dinero', 'en cuotas.', 'La Fiscalía decidió', 'formalizarlo', 'por apropiación indebida.',
  'No apeló.', 'Su expulsión', 'del Colegio de Abogados', 'acaba de ser firmada', 'el 2 de octubre.',
  'Consejo de un amigo', 'para ustedes.', 'Si alguien se pone solito', 'el título de', 'el mejor,', 'desconfíen.', 'Así parten todos', 'los chantas', 'en nuestro país.',
];
const groups = [];
{
  let k = 0;
  PHRASES.forEach((p) => {
    const n = p.split(' ').length;
    const items = words.slice(k, k + n);
    if (items.map((w) => w.text).join(' ') !== p) throw new Error('La frase no calza con la voz: "' + p + '" / "' + items.map((w) => w.text).join(' ') + '"');
    if (p.length > 27) throw new Error('Frase larga: ' + p);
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
      font-size: 60px;
      line-height: 1.28;
      color: #ffffff;
      text-shadow: 0 2px 14px rgba(0, 0, 0, 0.85), 0 0 3px rgba(0, 0, 0, 0.7);
    }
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
    <script src="lib/geo.js"></script>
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
      <audio id="voz" class="clip" src="assets/voz.wav" data-start="0" data-media-start="${OFF}" data-duration="${DUR}" data-track-index="3" data-volume="1" data-fade-out="0.15"></audio>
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
