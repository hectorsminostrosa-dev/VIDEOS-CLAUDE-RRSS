// Une la transcripción de Whisper en _transcript/final.json (palabras con tiempos, en segundos de assets/voz.wav).
// Whisper se saltó los primeros 14,8 s y duplicó el final con el guion como pista: el inicio (a.json, 0–15 s)
// y el final (c.json, desde 24,5 s) se transcribieron aparte, sin pista. La voz parte a los 0,3 s (silencio agregado).
const fs = require('fs');
const path = require('path');
const T = path.join(__dirname, '..', '_transcript');
const read = (f, off = 0) => JSON.parse(fs.readFileSync(path.join(T, f), 'utf8')).segments.flatMap((s) => s.words.map((w) => ({ text: w.word.trim(), start: w.start + off, end: w.end + off })));
const a = read('a.json').filter((w) => w.start < 14.6);
const b = read('voz.json').filter((w) => w.start >= 14.6 && w.start < 24.85);
const c = read('c.json', 24.5);
const all = [...a, ...b, ...c];
if (all[0].start < 0.3) all[0].start = 0.3;
const FIX = { 'chefs,': 'Chef,', pequeños: 'Pequeños', arte: 'Arte', 'creatividad,': 'Creatividad,', experimentos: 'Experimentos', 'ciencia,': 'Ciencia,', universo: 'Universo', 'espacio.': 'Espacio.', 'Lauca,': 'Lauca' };
const out = all.map((w) => ({ ...w, text: FIX[w.text] || w.text }));
fs.writeFileSync(path.join(T, 'final.json'), JSON.stringify(out, null, 1));
console.log(out.length, 'palabras;', out.map((w) => w.text + '@' + w.start.toFixed(2)).join(' '));
