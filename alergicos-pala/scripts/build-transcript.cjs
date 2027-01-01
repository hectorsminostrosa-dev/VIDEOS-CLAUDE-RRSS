// Une la transcripción de Whisper (con el guion como pista) con el tramo "no le eches la culpa al Grinch. Eso es...",
// que se saltó ("Grinch") y se transcribió aparte (parteB, desde 49,5 s del original).
// Quita el "Aló." del inicio (0,40 a 0,62 s, queda fuera del recorte).
// Uso: node scripts/build-transcript.cjs  ->  _transcript/final.json (tiempos del audio original)
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const read = (f, off = 0) => JSON.parse(fs.readFileSync(path.join(ROOT, '_transcript', f), 'utf8')).segments.flatMap((s) => s.words).map((w) => ({ text: w.word.trim(), start: +(w.start + off).toFixed(3), end: +(w.end + off).toFixed(3) }));
const main = read('voz-original.json');
const pB = read('parteB.json', 49.5).filter((w) => w.start > 50.0);
const out = [...main.filter((w) => w.start > 2.7 && w.start < 50.8), ...pB, ...main.filter((w) => w.start > 55.2)];
const fix = (txt, near, s, e, newText) => {
  const w = out.find((x) => x.text === txt && Math.abs(x.start - near) < 0.6);
  if (!w) throw new Error('No encuentro ' + txt + ' @' + near);
  if (s != null) w.start = s; if (e != null) w.end = e; if (newText) w.text = newText;
};
// Tiempos medidos con el volumen cada 50 ms y silencedetect.
fix('Atención,', 2.82, 2.65);
fix('Chile.', 3.36, null, null, 'Chile:');
fix('y', 26.7, null, null, 'Y');
fix('mol.', 32.34, null, null, 'mall.');
fix('¿Pero', 33.1, 33.12);
fix('navidad', 41.62, null, null, 'Navidad');
fix('no', 50.16, 50.86, 50.92);
fix('Grinch.', 51.8, null, 51.98);
fix('Eso', 52.62, 52.45);
fix('pala.', 54.54, null, 54.65);
fix('¿Y', 55.32, 55.27);
fix('navidad,', 58.28, null, 58.59, 'Navidad,');
fs.writeFileSync(path.join(ROOT, '_transcript', 'final.json'), JSON.stringify(out, null, 1));
console.log(out.map((w) => `${w.text}[${w.start.toFixed(2)}]`).join(' '));
