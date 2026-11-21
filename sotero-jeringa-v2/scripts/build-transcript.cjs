// Genera _transcript/final.json (palabras con tiempos) desde la salida de Whisper.
// Uso: node scripts/build-transcript.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const raw = JSON.parse(fs.readFileSync(path.join(ROOT, '_transcript', 'voz.json'), 'utf8'));
let words = raw.segments.flatMap((s) => s.words.map((w) => ({ text: w.word.trim(), start: w.start, end: w.end })));
// La voz parte a los 0,58 s (silencedetect): Whisper suele poner la primera palabra en 0.
if (words[0].start < 0.5) words[0].start = 0.6;
// Ortografía: Whisper escribe "Sotero" y "primer juzgado civil" en minúsculas.
const FIX = { Sotero: 'Sótero', primer: 'Primer', juzgado: 'Juzgado', civil: 'Civil' };
words.forEach((w, i) => { if (FIX[w.text] && (w.text !== 'primer' || words[i + 1].text === 'juzgado')) w.text = FIX[w.text]; });
fs.writeFileSync(path.join(ROOT, '_transcript', 'final.json'), JSON.stringify(words, null, 1));
console.log(words.length, 'palabras');
console.log(words.map((w) => w.start.toFixed(2) + ' ' + w.text).join('\n'));
