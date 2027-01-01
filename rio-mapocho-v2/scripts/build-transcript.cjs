// Transcripción de Whisper (con el guion como pista), con el inicio de la primera palabra corregido con silencedetect.
// Uso: node scripts/build-transcript.cjs  ->  _transcript/final.json (tiempos del audio original)
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const out = JSON.parse(fs.readFileSync(path.join(ROOT, '_transcript', 'voz-original.json'), 'utf8')).segments.flatMap((s) => s.words).map((w) => ({ text: w.word.trim(), start: +w.start.toFixed(3), end: +w.end.toFixed(3) }));
out[0].start = 0.4;
fs.writeFileSync(path.join(ROOT, '_transcript', 'final.json'), JSON.stringify(out, null, 1));
console.log(out.map((w) => `${w.text}[${w.start.toFixed(2)}]`).join(' '));
