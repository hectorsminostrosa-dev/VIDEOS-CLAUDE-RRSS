// Une las dos transcripciones de Whisper en _transcript/final.json.
// Whisper se saltó los primeros 28 s en la pasada completa (voz.json): ese tramo (0 a 30,4 s) se transcribió
// aparte y sin el guion como pista (parte1.json, desde _src/parte1.wav); el resto sale de voz.json.
const fs = require('fs');
const path = require('path');
const T = path.join(__dirname, '..', '_transcript');
const words = (f) => JSON.parse(fs.readFileSync(path.join(T, f), 'utf8')).segments.flatMap((s) => s.words.map((w) => ({ text: w.word.trim(), start: w.start, end: w.end })));
const a = words('parte1.json').filter((w) => w.start < 30.1 && w.text !== 'Sí,'); // "Sí," es un sonido breve de 0,14 s antes de "es el rescate"
const b = words('voz.json').filter((w) => w.start >= 30.1);
const FIX = { 'embalación': 'evaluación', Orbe: 'ORBE', servicio: 'Servicio', 'agrícola': 'Agrícola', 'ganadero.': 'Ganadero.' };
const all = [...a, ...b].map((w) => ({ ...w, text: FIX[w.text] || w.text }));
fs.writeFileSync(path.join(T, 'final.json'), JSON.stringify(all, null, 1));
console.log(all.length, 'palabras;', all.map((w) => w.text).join(' '));
