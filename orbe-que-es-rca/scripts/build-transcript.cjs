// Une las dos transcripciones de Whisper en _transcript/final.json.
// Whisper se saltó los primeros 32 s: ese tramo (0 a 32,6 s) se transcribió aparte (parte1.json);
// el cierre (desde "En ORBE", 32,16 s) sale de la pasada completa (voz.json).
// "RCA" se dice letra por letra; los tiempos de cada letra se midieron con silencedetect.
const fs = require('fs');
const path = require('path');
const T = path.join(__dirname, '..', '_transcript');
const words = (f) => JSON.parse(fs.readFileSync(path.join(T, f), 'utf8')).segments.flatMap((s) => s.words.map((w) => ({ text: w.word.trim(), start: w.start, end: w.end })));
const a = words('parte1.json').filter((w) => w.start < 32.1);
const b = words('voz.json').filter((w) => w.start >= 32.1);
const all = [];
for (const w of a) {
  if (w.text === 'RCA.' && w.start < 6) {
    all.push({ text: 'R,', start: 4.23, end: 4.5 }, { text: 'C,', start: 4.81, end: 5.02 }, { text: 'A.', start: 5.4, end: 5.52 });
  } else all.push(w);
}
all.push(...b);
all.forEach((w) => { if (w.text === 'Chile,') w.text = 'Chile:'; });
fs.writeFileSync(path.join(T, 'final.json'), JSON.stringify(all, null, 1));
console.log(all.length, 'palabras;', all.map((w) => w.text).join(' '));
