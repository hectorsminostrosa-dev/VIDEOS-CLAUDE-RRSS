// Arma compositions/world.html: world.src.html + piezas comunes de ORBE (líneas "//@@ a-b" de orbe-rescate-fauna).
// Uso: node scripts/build-world.cjs
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
const base = fs.readFileSync(path.join(R, '..', 'orbe-rescate-fauna', 'compositions', 'world.html'), 'utf8').split(/\r?\n/);
const src = fs.readFileSync(path.join(__dirname, 'world.src.html'), 'utf8').split(/\r?\n/);
const out = src.flatMap((l) => { const m = l.match(/^\/\/@@ (\d+)-(\d+)/); return m ? base.slice(m[1] - 1, +m[2]) : [l]; }).join('\n');
fs.writeFileSync(path.join(R, 'compositions', 'world.html'), out);
const js = out.match(/<script>([\s\S]*)<\/script>/)[1];
new (require('vm').Script)(js, { filename: 'world.js' });
console.log('world.html', out.split('\n').length, 'líneas');
