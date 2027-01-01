// Une la transcripción de Whisper (con el guion como pista) con dos tramos que se saltó y se transcribieron aparte sin pista:
//   parte1: "Santiago tiene una nueva banda ... pero es real." (0 a 8,4 s)
//   parte3: "varias mujeres denuncian ... sin darse cuenta. En el barrio" (8,3 a 14,5 s)
// Uso: node scripts/build-transcript.cjs  ->  _transcript/final.json (tiempos del audio original)
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const read = (f, off = 0) => JSON.parse(fs.readFileSync(path.join(ROOT, '_transcript', f), 'utf8')).segments.flatMap((s) => s.words).map((w) => ({ text: w.word.trim(), start: +(w.start + off).toFixed(3), end: +(w.end + off).toFixed(3) }));
const p1 = read('parte1.json').filter((w) => w.start < 8.3);
const p3 = read('parte3.json', 8.3).filter((w) => w.start < 13.4);
const main = read('voz-original.json').filter((w) => w.start >= 13.5);
const out = [...p1, ...p3, ...main];
// Correcciones de tiempos (Whisper pone el inicio en el silencio previo, medido con silencedetect).
const fix = (txt, s, e) => { const w = out.find((x) => x.text === txt); if (w) { if (s != null) w.start = s; if (e != null) w.end = e; } };
fix('Santiago', 0.75);
fix('varias', 8.74);
fix('cuenta', null, 12.47);
fix('en', 13.06, 13.18);
for (const w of out) {
  if (w.text === 'cuenta') w.text = 'cuenta.';
  if (w.text === 'varias') w.text = 'Varias';
  if (w.text === 'en' && w.start > 13 && w.start < 13.2) w.text = 'En';
  if (w.text === 'makes') w.text = 'Meiggs,';
}
fs.writeFileSync(path.join(ROOT, '_transcript', 'final.json'), JSON.stringify(out, null, 1));
console.log(out.map((w) => `${w.text}[${w.start.toFixed(2)}]`).join(' '));
