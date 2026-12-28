import { mundo, TOTAL } from './mundo.js'; import { textos } from './texto.js';
const tl = gsap.timeline({ paused: true, onUpdate: () => pinta(tl.time()) }); let W = null, T = null;
const pinta = (t) => { t = Math.min(TOTAL, Math.max(0, t)); if (W) W.render(t); if (T) T(t); }; tl.to({ a: 0 }, { a: 1, duration: TOTAL, ease: 'none' }, 0);
window.__timelines = window.__timelines || {}; window.__timelines.main = tl; window.pinta = pinta;
(async () => { await Promise.all(['400', '600', '700', '800'].map((w) => document.fonts.load(w + ' 50px Poppins'))); await document.fonts.load('800 50px Montserrat'); T = textos(document.getElementById('textos')); W = await mundo(document.getElementById('lienzo')); pinta(tl.time()); window.listo = true; })().catch((e) => { console.error(e.stack || e); window.fallo = String(e); });
