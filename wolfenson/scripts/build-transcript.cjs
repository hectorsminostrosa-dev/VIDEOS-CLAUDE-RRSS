// Une las palabras de Whisper (_transcript/voz.json) en _transcript/final.json, con las correcciones de texto.
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const j = JSON.parse(fs.readFileSync(path.join(ROOT, '_transcript', 'voz.json'), 'utf8'));
const words = [];
j.segments.forEach((s) => s.words.forEach((w) => words.push({ text: w.word.trim(), start: w.start, end: w.end })));
// Whisper escribe "aprobó"; por el sentido y el guion es "probó" (no probó el accidente)
words.forEach((w, i) => {
  if (w.text === 'aprobó.') w.text = 'probó.';
  if (w.text === 'colegio' && words[i + 2] && /^abogados/.test(words[i + 2].text)) { w.text = 'Colegio'; words[i + 2].text = words[i + 2].text.replace('abogados', 'Abogados'); }
  if (w.text === 'fiscalía') w.text = 'Fiscalía';
});
fs.writeFileSync(path.join(ROOT, '_transcript', 'final.json'), JSON.stringify(words, null, 1));
const last = words[words.length - 1];
console.log('palabras:', words.length, '| primera:', words[0].start, '| última termina:', last.end);
