// Genera las capas gráficas de los clips (PNG 1080x1920 con fondo transparente) usando el diseño de ORBE:
// título en BandaTitular verde, rótulo con nombre y cargo, y tarjeta de cierre con logo y píldora.
// Uso: node scripts/overlays.cjs   (lee scripts/clips.json y escribe en _overlays/)
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..');
const CLIPS = JSON.parse(fs.readFileSync(path.join(__dirname, 'clips.json'), 'utf8'));
const OUT = path.join(ROOT, '_overlays');
fs.mkdirSync(OUT, { recursive: true });
const font = (f) => 'file://' + path.join(ROOT, 'assets/fonts', f);
const logo = 'file://' + path.join(ROOT, 'assets/img/logo-orbe-blanco.png');

const base = (body, bg = 'transparent') => `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: "MontX"; src: url("${font('Montserrat.ttf')}"); font-weight: 100 900; }
@font-face { font-family: "BarlowC"; src: url("${font('BarlowCondensed-SemiBold.ttf')}"); }
html, body { margin: 0; width: 1080px; height: 1920px; background: ${bg}; overflow: hidden; }
.banda { position: absolute; left: 0; top: 210px; max-width: 820px; background: #00927a; color: #fff; border-radius: 0 56px 56px 0;
  padding: 20px 46px 24px 40px; font-family: MontX; text-transform: uppercase; font-size: 40px; line-height: 47px; letter-spacing: .02em;
  box-shadow: 0 10px 30px rgba(15,61,46,.35); }
.banda span { font-weight: 300; display: block; } .banda b { font-weight: 800; color: #edef8e; display: block; }
.logo { position: absolute; right: 44px; top: 96px; width: 190px; filter: drop-shadow(0 2px 8px rgba(0,0,0,.45)); }
.tag { position: absolute; left: 48px; top: 1130px; background: rgba(15,61,46,.9); border: 2px solid #7fcdb2; border-radius: 22px; padding: 16px 30px 14px; }
.tag b { display: block; font-family: MontX; font-weight: 800; font-size: 40px; line-height: 46px; color: #fff; letter-spacing: .03em; }
.tag span { display: block; font-family: BarlowC; font-size: 32px; line-height: 38px; color: #edef8e; }
.fin { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 70px;
  background: radial-gradient(ellipse at 50% 42%, #145240 0%, #0f3d2e 55%, #071d16 100%); }
.fin img { width: 620px; }
.pil { background: #edef8e; color: #0f3d2e; border-radius: 999px; padding: 24px 60px; font-family: MontX; font-weight: 800; font-size: 46px; letter-spacing: .04em; }
</style></head><body>${body}</body></html>`;

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  const shot = async (html, file, transparent = true) => {
    const hf = path.join(OUT, '_capa.html');
    fs.writeFileSync(hf, html);
    await p.goto('file://' + hf, { waitUntil: 'load' });
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(150);
    await p.screenshot({ path: path.join(OUT, file), omitBackground: transparent });
  };
  for (const c of CLIPS) {
    const [l1, l2] = c.titulo;
    await shot(base(`<div class="banda"><span>${l1}</span><b>${l2}</b></div>`), `${c.id}-titulo.png`);
  }
  // v2: el logo va en su propia capa (todo el clip) y el título solo al inicio
  await shot(base(`<img class="logo" src="${logo}">`), 'logo.png');
  await shot(base(`<div class="tag"><b>JUAN CARLOS OLCAY</b><span>Gerente Soluciones Integrales de RCA · ORBE</span></div>`), 'rotulo.png');
  await shot(base(`<div class="fin"><img src="${logo}"><div class="pil">ORBECONSULTORES.COM</div></div>`, '#0f3d2e'), 'cierre.png', false);
  fs.unlinkSync(path.join(OUT, '_capa.html'));
  await b.close();
  console.log('capas listas en _overlays/');
})();
