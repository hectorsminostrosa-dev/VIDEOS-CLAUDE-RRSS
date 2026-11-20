// Genera lib/latam.js: países de Latinoamérica (Natural Earth 1:110m) proyectados a píxeles para el canvas 2D.
// Uso: node scripts/build-latam.cjs   (datos en D:\_descargas\natural-earth-world, módulos en D:\_descargas\geo-tools)
const fs = require('fs');
const path = require('path');
const topo = require('D:/_descargas/geo-tools/node_modules/topojson-client');
const world = require('D:/_descargas/natural-earth-world/countries-110m.json');
const LATAM = ['Mexico', 'Guatemala', 'Belize', 'Honduras', 'El Salvador', 'Nicaragua', 'Costa Rica', 'Panama', 'Cuba', 'Haiti', 'Dominican Rep.',
  'Puerto Rico', 'Jamaica', 'Bahamas', 'Trinidad and Tobago', 'Colombia', 'Venezuela', 'Guyana', 'Suriname', 'Ecuador', 'Peru', 'Brazil', 'Bolivia',
  'Paraguay', 'Chile', 'Argentina', 'Uruguay'];
const fc = topo.feature(world, world.objects.countries);
const LON0 = -118.5, LON1 = -33.5, LAT0 = 33.5, LAT1 = -56.5;
const K = Math.cos(14 * Math.PI / 180);
const W = 880;
const sc = W / ((LON1 - LON0) * K);
const H = Math.round((LAT0 - LAT1) * sc);
const P = ([lon, lat]) => [+(((lon - LON0) * K) * sc).toFixed(1), +((LAT0 - lat) * sc).toFixed(1)];
const out = {};
fc.features.forEach((f) => {
  const n = f.properties.name;
  if (!LATAM.includes(n)) return;
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  out[n] = polys.map((p) => p[0].map(P));
});
const miss = LATAM.filter((n) => !out[n]);
if (miss.length) console.log('faltan:', miss.join(', '));
fs.writeFileSync(path.join(__dirname, '..', 'lib', 'latam.js'), 'window.LATAM=' + JSON.stringify({ W, H, shapes: out }) + ';\n');
console.log('países:', Object.keys(out).length, 'tamaño', W, 'x', H);
