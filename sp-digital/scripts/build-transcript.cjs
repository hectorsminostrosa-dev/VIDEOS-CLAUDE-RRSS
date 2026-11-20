// Genera _transcript/final.json (palabras con tiempos) desde la salida de Whisper, con las correcciones de lo que dice la voz.
// Uso: node scripts/build-transcript.cjs
// El video del usuario empieza a mitad de la primera palabra (la voz ya suena en el cuadro 0): Whisper oye "Intel" o "Apple".
// Se quita esa palabra cortada y el subtítulo parte en "Cerró". También se quita la alucinación de Whisper en el silencio final (143 s).
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const raw = JSON.parse(fs.readFileSync(path.join(ROOT, '_transcript', 'voz16k.json'), 'utf8'));
let words = raw.segments.flatMap((s) => s.words.map((w) => ({ text: w.word.trim(), start: w.start, end: w.end })));
words = words.filter((w) => w.start < 130);
words.shift();
words[0].text = 'Cerró';
words[0].start = 0.1;

const fix = (from, to) => {
  for (let i = 0; i <= words.length - from.length; i++) {
    if (from.every((f, k) => words[i + k].text === f)) {
      if (from.length === to.length) { to.forEach((t, k) => (words[i + k].text = t)); return; }
      const a = words[i].start, b = words[i + from.length - 1].end;
      const out = to.map((t, k) => ({ text: t, start: +(a + ((b - a) * k) / to.length).toFixed(3), end: +(a + ((b - a) * (k + 1)) / to.length).toFixed(3) }));
      words.splice(i, from.length, ...out);
      return;
    }
  }
  throw new Error('No se encontró: ' + from.join(' '));
};
// Puntuación: Whisper corta en oraciones lo que la voz dice de corrido.
fix(['online.', 'Partió'], ['online.', 'Partió']);
fs.writeFileSync(path.join(ROOT, '_transcript', 'final.json'), JSON.stringify(words, null, 1));
console.log(words.length, 'palabras');
console.log(words.map((w) => w.text + '@' + w.start.toFixed(2)).join(' '));
