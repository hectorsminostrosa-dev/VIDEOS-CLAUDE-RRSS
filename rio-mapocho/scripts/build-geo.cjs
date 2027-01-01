// Genera lib/stgo.js: relieve real (tiles Terrarium z10 de AWS, en D:\_descargas\terrarium-stgo),
// ríos y comunas de OpenStreetMap (D:\_descargas\osm-santiago, bajados con Overpass), en km locales.
// Uso: node scripts/build-geo.cjs
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const OSM = 'D:\\_descargas\\osm-santiago';
const TER = 'D:\\_descargas\\terrarium-stgo';

const LAT0 = -33.29, LON0 = -70.47;
const KX = 111.32 * Math.cos((LAT0 * Math.PI) / 180), KZ = 110.57;
const toXZ = (lat, lon) => [+((lon - LON0) * KX).toFixed(3), +(-(lat - LAT0) * KZ).toFixed(3)];

// ---------- Relieve ----------
const Z = 10, TX = [310, 312], TY = [611, 613];
const W = (TX[1] - TX[0] + 1) * 256, H = (TY[1] - TY[0] + 1) * 256;
const elev = new Float32Array(W * H);
for (let tx = TX[0]; tx <= TX[1]; tx++) for (let ty = TY[0]; ty <= TY[1]; ty++) {
  const buf = execFileSync('ffmpeg', ['-v', 'error', '-i', path.join(TER, `${tx}-${ty}.png`), '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1 << 24 });
  for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) {
    const o = (j * 256 + i) * 3;
    elev[((ty - TY[0]) * 256 + j) * W + (tx - TX[0]) * 256 + i] = buf[o] * 256 + buf[o + 1] + buf[o + 2] / 256 - 32768;
  }
}
const N = 1024 * 256;
function heightAt(lat, lon) {
  const px = ((lon + 180) / 360) * N - TX[0] * 256;
  const s = Math.sin((lat * Math.PI) / 180);
  const py = (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * N - TY[0] * 256;
  const x0 = Math.max(0, Math.min(W - 2, Math.floor(px))), y0 = Math.max(0, Math.min(H - 2, Math.floor(py)));
  const fx = px - x0, fy = py - y0;
  const e = (x, y) => elev[y * W + x];
  return (e(x0, y0) * (1 - fx) + e(x0 + 1, y0) * fx) * (1 - fy) + (e(x0, y0 + 1) * (1 - fx) + e(x0 + 1, y0 + 1) * fx) * fy;
}
// Grilla en km: x de -26 a 26, z de -22 a 24 (norte arriba = -z).
const GX = [-26, 26], GZ = [-22, 24], NX = 209, NZ = 185;
const grid = [];
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
  const x = GX[0] + ((GX[1] - GX[0]) * i) / (NX - 1), z = GZ[0] + ((GZ[1] - GZ[0]) * j) / (NZ - 1);
  const lat = LAT0 - z / KZ, lon = LON0 + x / KX;
  grid.push(Math.round(heightAt(lat, lon)));
}

// ---------- Simplificación ----------
function dp(pts, tol) {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const st = [[0, pts.length - 1]];
  while (st.length) {
    const [a, b] = st.pop();
    let md = 0, mi = -1;
    const [ax, az] = pts[a], [bx, bz] = pts[b], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1e-9;
    for (let i = a + 1; i < b; i++) { const d = Math.abs((pts[i][0] - ax) * dz - (pts[i][1] - az) * dx) / L; if (d > md) { md = d; mi = i; } }
    if (md > tol) { keep[mi] = 1; st.push([a, mi], [mi, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}

// ---------- Ríos: une los tramos por nombre siguiendo el sentido del agua ----------
const rios = JSON.parse(fs.readFileSync(path.join(OSM, 'rios.json'), 'utf8')).elements;
const sf = JSON.parse(fs.readFileSync(path.join(OSM, 'sanfco.json'), 'utf8')).elements;
const byId = new Map();
[...rios, ...sf].forEach((w) => byId.set(w.id, w));
const chain = (ids) => {
  const out = [];
  ids.forEach((id) => { const g = byId.get(id).geometry.map((p) => toXZ(p.lat, p.lon)); out.push(...(out.length ? g.slice(1) : g)); });
  return out;
};
// San Francisco desde su nacimiento bajo Los Bronces hasta la junta con el Molina (donde nace el Mapocho).
const RIVERS = {
  sanfrancisco: dp(chain([313831154, 1475158182, 1475158183, 1475158184, 1475158185, 1475158186, 1475158181, 313857378, 313444756, 313444754]), 0.04),
  molina: dp(chain([313718495]), 0.05),
  yerbaloca: dp(chain([313615555, 313616892, 313575276]), 0.05),
  mapocho: dp(chain([313436483, 1557777157, 1146079769, 32920812]), 0.05),
  arrayan: dp(chain([1474268476, 1570218981]), 0.05),
};
// Comprueba la continuidad de cada cadena.
for (const [k, pts] of Object.entries(RIVERS)) {
  let gap = 0;
  for (let i = 1; i < pts.length; i++) gap = Math.max(gap, Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  console.log('río', k, pts.length, 'puntos · tramo máx', gap.toFixed(2), 'km · ini', pts[0], 'fin', pts[pts.length - 1]);
}

// ---------- Comunas: arma los anillos exteriores uniendo tramos por sus extremos ----------
const com = JSON.parse(fs.readFileSync(path.join(OSM, 'comunas.json'), 'utf8')).elements;
const key = (p) => p.lat.toFixed(7) + ',' + p.lon.toFixed(7);
function rings(rel) {
  const segs = rel.members.filter((m) => m.type === 'way' && m.role === 'outer' && m.geometry).map((m) => m.geometry.slice());
  const out = [];
  while (segs.length) {
    let ring = segs.shift();
    let guard = 0;
    while (key(ring[0]) !== key(ring[ring.length - 1]) && guard++ < 5000) {
      const end = key(ring[ring.length - 1]);
      let i = segs.findIndex((s) => key(s[0]) === end);
      if (i >= 0) { ring = ring.concat(segs.splice(i, 1)[0].slice(1)); continue; }
      i = segs.findIndex((s) => key(s[s.length - 1]) === end);
      if (i >= 0) { ring = ring.concat(segs.splice(i, 1)[0].reverse().slice(1)); continue; }
      break;
    }
    if (ring.length > 3) out.push(ring);
  }
  return out;
}
const COMUNAS = {};
com.forEach((rel) => {
  // Un anillo cerrado se simplifica en dos mitades (si no, el primer y último punto coinciden y se pierde todo).
  const dpRing = (r) => { const h = Math.floor(r.length / 2); return dp(r.slice(0, h + 1), 0.06).concat(dp(r.slice(h), 0.06).slice(1)); };
  const rs = rings(rel).map((r) => dpRing(r.map((p) => toXZ(p.lat, p.lon)))).filter((r) => r.length > 3);
  rs.sort((a, b) => b.length - a.length);
  COMUNAS[rel.tags.name] = rs;
});
console.log('comunas:', Object.keys(COMUNAS).length, '| anillos de Lo Barnechea:', COMUNAS['Lo Barnechea'].length);

// ---------- Puntos ----------
const PTS = {
  losbronces: toXZ(-33.152, -70.283), // rajo de la mina (aprox., Wikipedia 33°09′S 70°17′O)
  santiago: toXZ(-33.4378, -70.6504), // Plaza de Armas
  junta: RIVERS.sanfrancisco[RIVERS.sanfrancisco.length - 1],
};

const js = `// Generado por scripts/build-geo.cjs. Relieve: Terrarium (AWS, z10). Ríos y comunas: © OpenStreetMap (ODbL).
window.STGO = ${JSON.stringify({ lat0: LAT0, lon0: LON0, grid: { x: GX, z: GZ, nx: NX, nz: NZ, h: grid }, rivers: RIVERS, comunas: COMUNAS, pts: PTS })};
`;
fs.writeFileSync(path.join(ROOT, 'lib', 'stgo.js'), js);
let mn = 1e9, mx = -1e9; grid.forEach((h) => { mn = Math.min(mn, h); mx = Math.max(mx, h); });
console.log('lib/stgo.js', (js.length / 1024).toFixed(0), 'KB · altura', mn, 'a', mx, 'm · Los Bronces', PTS.losbronces, Math.round(heightAt(-33.152, -70.283)), 'm');
