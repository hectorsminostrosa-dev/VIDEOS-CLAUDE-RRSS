// Une las dos transcripciones de Whisper en _transcript/final.json.
// voz.json se saltó los primeros 12 s: ese tramo sale de parte1.json (0 a 23 s, sin el guion como pista).
// Whisper inventó "Si hoy llueve fuerte..." entre 29,48 y 29,80 s (hay silencio): se descarta.
const fs = require('fs'), path = require('path');
const T = path.join(__dirname, '..', '_transcript');
const words = (f) => JSON.parse(fs.readFileSync(path.join(T, f), 'utf8')).segments.flatMap((s) => s.words.map((w) => ({ text: w.word.trim(), start: w.start, end: w.end })));
const a = words('parte1.json').filter((w) => w.start < 12.0);
const b = words('voz.json').filter((w) => w.start >= 12.0 && !(w.start >= 29.45 && w.end <= 29.81));
const FIX = { Orbe: 'ORBE', ley: 'Ley' };
const all = [...a, ...b].map((w) => ({ ...w, text: FIX[w.text] || w.text }));
const i = all.findIndex((w) => w.text === '21'); all[i].text = '21.202,'; all[i].end = all[i + 1].end; all.splice(i + 1, 1);
all[0].start = 0.47; all.find((w) => w.text === 'y').start = 2.95; // medidos con silencedetect
fs.writeFileSync(path.join(T, 'final.json'), JSON.stringify(all, null, 1));
console.log(all.length, 'palabras;', all.map((w) => w.text).join(' '));
