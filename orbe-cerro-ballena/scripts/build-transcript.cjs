// Pasa la transcripción de Whisper (_transcript/voz.json) a _transcript/final.json (palabras con tiempos).
// La voz arranca a los 0,75 s; Whisper pone la primera palabra en 0 s: se corrige con silencedetect.
const fs = require('fs');
const path = require('path');
const T = path.join(__dirname, '..', '_transcript');
const words = JSON.parse(fs.readFileSync(path.join(T, 'voz.json'), 'utf8')).segments.flatMap((s) => s.words.map((w) => ({ text: w.word.trim(), start: w.start, end: w.end })));
if (words[0].start < 0.75) words[0].start = 0.75;
const FIX = { Orbe: 'ORBE', Conaf: 'CONAF', 'Conaf,': 'CONAF,' };
const all = words.map((w) => ({ ...w, text: FIX[w.text] || w.text }));
fs.writeFileSync(path.join(T, 'final.json'), JSON.stringify(all, null, 1));
console.log(all.length, 'palabras;', all.map((w) => w.text).join(' '));
