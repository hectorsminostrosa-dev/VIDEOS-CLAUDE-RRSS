// Transcripción de Whisper (con el guion como pista) -> _transcript/final.json (tiempos del audio original).
// Solo corrige la escritura (no el contenido): guiones, mayúsculas y "Rapa Nui".
// Uso: node scripts/build-transcript.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const raw = JSON.parse(fs.readFileSync(path.join(ROOT, '_transcript', 'narracion-original.json'), 'utf8'));
let out = raw.segments.flatMap((s) => s.words).map((w) => ({ text: w.word.trim().replace(/[“”"]/g, ''), start: +w.start.toFixed(3), end: +w.end.toFixed(3) }));
// La voz empieza en 0,37 s (silencedetect); Whisper pone la primera palabra en 0.
out[0].start = Math.max(out[0].start, 0.4);
for (let i = 0; i < out.length; i++) {
  const w = out[i], n = out[i + 1];
  if (w.text === 'centro' && n && n.text === '-derecha') { out.splice(i, 2, { text: 'centro-derecha', start: w.start, end: n.end }); continue; }
  if (w.text === 'Rapanui,') w.text = 'Rapa Nui,';
  if (w.text === 'estado') w.text = 'Estado';
  if (w.text === 'distancias') w.text = 'distancia';
  if (w.text === 'de' && n && n.text === 'la' && out[i + 2] && out[i + 2].text === 'cárcel') w.text = '«de';
  if (w.text === 'Senado.') w.text = 'Senado».';
}
fs.writeFileSync(path.join(ROOT, '_transcript', 'final.json'), JSON.stringify(out, null, 1));
console.log(out.map((w) => `${w.text}[${w.start.toFixed(2)}]`).join(' '));
