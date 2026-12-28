// Uso: node scripts/render.cjs fotos <carpeta> t1 t2 ...   |   node scripts/render.cjs tramo <salida.mp4> <cuadroInicial> <cuadroFinal> [fps]
const http = require('http'), fs = require('fs'), path = require('path'), { spawn } = require('child_process'), { chromium } = require('playwright');
const RAIZ = path.join(__dirname, '..'), TIPO = { '.html': 'text/html', '.js': 'text/javascript', '.jpg': 'image/jpeg', '.ttf': 'font/ttf' };
(async () => {
  const s = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURI(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', TIPO[path.extname(f)] || 'application/octet-stream'); r.end(d); }); }).listen(0);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } }); p.setDefaultTimeout(0);
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/ReadPixels|favicon|404/.test(m.text()) && console.log(m.text().slice(0, 1500))); p.on('pageerror', (e) => console.log('ERROR', e.message));
  await p.goto(`http://localhost:${s.address().port}/index.html`); await p.waitForFunction('window.listo||window.fallo'); const cuadro = async (t, o) => { await p.evaluate((t) => { pinta(t); const g = document.getElementById('lienzo').getContext('webgl2'); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); }, t); return p.screenshot(o); };
  const [modo, sal, ...a] = process.argv.slice(2);
  if (modo === 'fotos') { fs.mkdirSync(sal, { recursive: true }); for (const t of a) { const k = Date.now(); await cuadro(+t, { path: `${sal}/${(+t).toFixed(2).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 92 }); console.log(t, Date.now() - k, 'ms'); } }
  else { const [i, f, fps = 30] = a.map(Number); const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', fps, '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '12', '-pix_fmt', 'yuv420p', '-r', fps, sal], { stdio: ['pipe', 'inherit', 'inherit'] }); for (let n = i; n < f; n++) { const o = await cuadro(n / fps, { type: 'jpeg', quality: 97 }); if (!ff.stdin.write(o)) await new Promise((r) => ff.stdin.once('drain', r)); if (n % 20 === 0) console.log(n); } ff.stdin.end(); await new Promise((r) => ff.on('close', r)); console.log('listo', sal); }
  await b.close(); s.close();
})();
