// Pasa la transcripción de Whisper (_transcript/voz-v2-original.json) a _transcript/final.json (palabras con tiempos).
// La voz arranca a los 0,49 s (silencedetect); Whisper pone la primera palabra en 0 s: se corrige.
const fs = require('fs');
const path = require('path');
const T = path.join(__dirname, '..', '_transcript');
let words = JSON.parse(fs.readFileSync(path.join(T, 'voz-v2-original.json'), 'utf8')).segments.flatMap((s) => s.words.map((w) => ({ text: w.word.trim(), start: w.start, end: w.end })));
if (words[0].start < 0.49) words[0].start = 0.49;
// Whisper separa "17" y ".288."
const merged = [];
words.forEach((w) => { const prev = merged[merged.length - 1]; if (prev && /^\./.test(w.text) && /^\d+$/.test(prev.text)) { prev.text += w.text; prev.end = w.end; } else merged.push({ ...w }); });
const FIX = { Orbe: 'ORBE', 'Orbe,': 'ORBE,', ruta: 'Ruta' };
const all = merged.map((w) => ({ ...w, text: FIX[w.text] || w.text }));
fs.writeFileSync(path.join(T, 'final.json'), JSON.stringify(all, null, 1));
console.log(all.length, 'palabras;', all.map((w) => w.text).join(' '));
