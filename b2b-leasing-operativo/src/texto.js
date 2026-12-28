// Textos en pantalla: entran palabra por palabra con la voz (solo opacidad y un leve ascenso) y salen con fundido
import { TOTAL, CORTES } from './mundo.js'; import { logoSVG } from './logo.js';
const V = 0.35, cl = (x) => Math.min(1, Math.max(0, x)), es = (x) => { x = cl(x); return x * x * (3 - 2 * x); };
// [inicio, fin (tiempo de la voz), líneas: [clase, [[palabra, segundo]...]]]
export const BLOQUES = [
  [0, 1.55, [['chico', [['Optimizar', 0], ['la', .6]]], ['gigante am', [['FLOTA', .74]]], ['chico', [['de', 1.02], ['tu', 1.12], ['empresa', 1.22]]]]],
  [1.62, 4.2, [['chico', [['no', 1.62], ['debería', 1.88], ['comprometer', 2.44], ['tu', 2.94]]], ['grande am', [['CAPITAL', 3.12]]], ['grande', [['DE', 3.46], ['TRABAJO', 3.64]]]]],
  [4.5, 8.42, [['chico', [['Al', 4.5], ['elegir', 4.66], ['el', 5]]], ['grande', [['LEASING', 5.08]]], ['grande am', [['OPERATIVO', 5.32]]], ['chico', [['renuevas', 6.3], ['tus', 6.64], ['vehículos', 6.82], ['constantemente', 7.24]]]]],
  [8.7, 11.1, [['chico', [['Deduces', 8.7], ['el', 9.08]]], ['cifra am', [['#', 9.18]]], ['chico', [['de', 9.88], ['la', 10.12], ['renta', 10.2], ['como', 10.5], ['gasto', 10.66, 'b']]]]],
  [11.28, 14.05, [['chico', [['y', 11.28], ['te', 11.44], ['olvidas', 11.58], ['de', 12.04], ['los', 12.12], ['costos', 12.22], ['de', 12.54]]], ['grande tacha', [['MANTENCIÓN', 12.64]]], ['grande tacha', [['DEPRECIACIÓN', 13.26]]]]],
  [14.42, 18.25, [['chico', [['En', 14.42], ['B2B', 14.56, 'b'], ['Rental', 15, 'b'], ['diseñamos', 15.3]]], ['grande', [['SOLUCIONES', 16.08]]], ['grande am', [['A', 16.62], ['LA', 16.92], ['MEDIDA', 17.04]]], ['chico', [['de', 17.44], ['tu', 17.64], ['operación', 17.76]]]]],
];
export function textos(root) {
  const B = BLOQUES.map(([a, b, L]) => { const d = document.createElement('div'); d.className = 'bloque'; const W = []; L.forEach(([c, ps]) => { const l = document.createElement('div'); l.className = 'linea ' + c; ps.forEach(([w, t, k]) => { const s = document.createElement('span'); s.textContent = w === '#' ? '0%' : w; if (k) s.className = k; l.appendChild(s); W.push({ s, t, cifra: w === '#' }); }); if (/tacha/.test(c)) { const r = document.createElement('i'); l.appendChild(r); W.push({ r, t: ps[0][1] + .42 }); } d.appendChild(l); }); root.appendChild(d); return { d, a, b, W }; });
  const esq = document.getElementById('esquina'), fin = document.getElementById('fin'); esq.innerHTML = logoSVG(); document.getElementById('logofin').innerHTML = logoSVG();
  const F = [...fin.querySelectorAll('[data-t]')], marco = document.querySelector('#marco rect');
  return (t) => {
    const u = t - V; B.forEach(({ d, a, b, W }) => { const on = (a === 0 || u > a - .15) && u < b + .3; d.style.display = on ? 'block' : 'none'; if (!on) return; d.style.opacity = 1 - es((u - b) / .22); W.forEach(({ s, r, t: w, cifra }) => { if (r) { r.style.transform = `translateY(-50%) scaleX(${es((u - w) / .3)})`; return; } const k = a === 0 ? 1 : es((u - w + .08) / .2); /* el primer bloque ya está completo en el cuadro inicial */ s.style.opacity = k; s.style.transform = `translateY(${(1 - k) * 14}px)`; if (cifra) s.textContent = Math.round((1 - Math.pow(1 - cl((u - 9.0) / .95), 3)) * 100) + '%'; }); });
    esq.style.opacity = es((t + .3) / .3) * (1 - es((u - 18.2) / .35)); const o = 1 - es((t - TOTAL + .45) / .4); fin.style.display = u > 18.3 ? 'block' : 'none'; fin.style.opacity = o;
    F.forEach((e) => { const k = es((u - +e.dataset.t) / .4); e.style.opacity = k; if (e.dataset.sube) e.style.transform = `translateY(${(1 - k) * 18}px)`; }); const bt = document.getElementById('boton'), p = u - 21.4; bt.style.boxShadow = `0 0 ${30 + 34 * (p > 0 ? .5 + .5 * Math.sin(p * 4) : 0)}px rgba(255,210,27,${p > 0 ? .45 : .2})`;
  };
}
