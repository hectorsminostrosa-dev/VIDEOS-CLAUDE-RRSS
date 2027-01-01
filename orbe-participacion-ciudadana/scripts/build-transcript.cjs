// Pasa la transcripción de Whisper (_transcript/voz.json, una sola pasada completa) a _transcript/final.json.
// "y rechazan" -> "ni rechazan": confirmado al transcribir ese tramo aparte.
const fs = require('fs');
const path = require('path');
const T = path.join(__dirname, '..', '_transcript');
const FIX = { Orbe: 'ORBE', estudio: 'Estudio', 'declaración': 'Declaración' };
const w = JSON.parse(fs.readFileSync(path.join(T, 'voz.json'), 'utf8')).segments.flatMap((s) => s.words).map((x) => ({ text: x.word.trim(), start: x.start, end: x.end }));
w.forEach((x, i) => { x.text = FIX[x.text] || x.text; if (x.text === 'y' && w[i + 1] && w[i + 1].text === 'rechazan') x.text = 'ni'; });
fs.writeFileSync(path.join(T, 'final.json'), JSON.stringify(w, null, 1));
console.log(w.length, 'palabras;', w.map((x) => x.text).join(' '));
