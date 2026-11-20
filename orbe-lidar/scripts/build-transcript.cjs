// Pasa la transcripción de Whisper (_transcript/voz.json) a _transcript/final.json.
// Correcciones medidas con silencedetect: "¿Cómo" empieza a los 0,55 s (Whisper marca 0) y "Así" a los 25,2 s.
const fs = require('fs');
const path = require('path');
const T = path.join(__dirname, '..', '_transcript');
const all = JSON.parse(fs.readFileSync(path.join(T, 'voz.json'), 'utf8')).segments.flatMap((s) => s.words.map((w) => ({ text: w.word.trim(), start: w.start, end: w.end })));
const fix = { '¿Cómo': 0.55, 'Así': 25.2 };
all.forEach((w) => { if (fix[w.text] != null) w.start = fix[w.text]; });
fs.writeFileSync(path.join(T, 'final.json'), JSON.stringify(all, null, 1));
console.log(all.length, 'palabras;', all.map((w) => w.text).join(' '));
