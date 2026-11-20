// Genera _transcript/final.json (palabras con tiempos) desde la salida de Whisper, con las correcciones de lo que dice la voz.
// Uso: node scripts/build-transcript.cjs
// Whisper escribe "Jing Yang You": la serie es "Yin Yang Yo!" (así suena en la voz). "NED" se escribe "Ned".
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const raw = JSON.parse(fs.readFileSync(path.join(ROOT, '_transcript', 'voz.json'), 'utf8'));
let words = raw.segments.flatMap((s) => s.words.map((w) => ({ text: w.word.trim(), start: w.start, end: w.end })));
// La voz parte a los 0,35 s (silencedetect): Whisper pone la primera palabra en 0.
words[0].start = 0.36;

const fix = (from, to) => {
  for (let i = 0; i <= words.length - from.length; i++) {
    if (from.every((f, k) => words[i + k].text === f)) {
      to.forEach((t, k) => (words[i + k].text = t));
      return;
    }
  }
  throw new Error('No se encontró: ' + from.join(' '));
};
fix(['Jing', 'Yang', 'You,'], ['Yin', 'Yang', 'Yo!,']);
fix(['NED,'], ['Ned,']);
fs.writeFileSync(path.join(ROOT, '_transcript', 'final.json'), JSON.stringify(words, null, 1));
console.log(words.length, 'palabras');
