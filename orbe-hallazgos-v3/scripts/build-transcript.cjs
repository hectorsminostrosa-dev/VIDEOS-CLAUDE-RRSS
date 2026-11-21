// Une las dos transcripciones de Whisper en _transcript/final.json.
// Whisper (con el guion como pista) se saltó los primeros 30 s: ese tramo se transcribió aparte (parte1.json).
const fs = require('fs');
const path = require('path');
const T = path.join(__dirname, '..', '_transcript');
const words = (f) => JSON.parse(fs.readFileSync(path.join(T, f), 'utf8')).segments.flatMap((s) => s.words.map((w) => ({ text: w.word.trim(), start: w.start, end: w.end })));
const CUT = 29.9;
const a = words('parte1.json').filter((w) => w.end <= CUT && w.end > w.start); // descarta el "se" de duración cero (26,96 s)
const b = words('voz.json').filter((w) => w.start >= CUT);
const all = [...a, ...b];
fs.writeFileSync(path.join(T, 'final.json'), JSON.stringify(all, null, 1));
console.log(all.length, 'palabras;', all.map((w) => w.text).join(' '));
