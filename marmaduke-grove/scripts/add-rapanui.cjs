// Agrega a lib/geo.js el contorno real de Rapa Nui (Natural Earth, regiones de Chile) y Valparaíso,
// con la misma proyección que build-geo.cjs (km desde 36° S, 71° O).
// Uso: node scripts/add-rapanui.cjs D:/_descargas/natural-earth-chile/admin1.geojson lib/geo.js
const fs = require('fs');
const [src, geoFile] = process.argv.slice(2);
const lat0 = -36, lon0 = -71;
const KX = 111.32 * Math.cos(lat0 * Math.PI / 180), KY = 110.57;
const proj = ([lon, lat]) => [+((lon - lon0) * KX).toFixed(1), +((lat - lat0) * KY).toFixed(1)];
const world = JSON.parse(fs.readFileSync(src, 'utf8'));
let ring = null;
for (const f of world.features) {
  if (f.properties.admin !== 'Chile') continue;
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  for (const p of polys) if (p[0].every(([lon]) => lon < -105)) ring = p[0];
}
if (!ring) throw new Error('No se encontró Rapa Nui');
let code = fs.readFileSync(geoFile, 'utf8');
const geo = JSON.parse(code.replace(/^window\.GEO=/, '').replace(/;\s*$/, ''));
geo.chile.rapanui = ring.map(proj);
geo.chile.cities.Valparaiso = proj([-71.6127, -33.0472]);
geo.chile.cities.HangaRoa = proj([-109.4333, -27.15]);
fs.writeFileSync(geoFile, 'window.GEO=' + JSON.stringify(geo) + ';\n');
console.log('Rapa Nui:', ring.length, 'puntos; centro aprox.', proj([-109.35, -27.12]));
