// Planos técnicos dibujados en canvas (1920x1080). Las cotas y rótulos son decorativos, no datos.
window.PLANOS = (() => {
  let c, P, W;
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const st = (w = 2) => { c.lineWidth = w * W; };
  // línea que se dibuja: a = retardo relativo (0 a 0,7)
  function L(pts, w = 2, a = 0, close = false) {
    const p = clamp((P - a) / 0.3); if (p <= 0) return;
    let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    st(w); c.beginPath(); pts.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])));
    if (close && p >= 1) c.closePath();
    c.setLineDash(p < 1 ? [len * p, len + 10] : []); c.stroke(); c.setLineDash([]);
  }
  function C(x, y, r, w = 2, a = 0) { const p = clamp((P - a) / 0.3); if (p <= 0) return; st(w); c.beginPath(); c.arc(x, y, r, -1.57, -1.57 + 6.2832 * p); c.stroke(); }
  function T(s, x, y, z = 24, a = 0.4, al = "center") { const p = clamp((P - a) / 0.15); if (p <= 0) return; const g = c.globalAlpha; c.globalAlpha = g * p; c.font = `400 ${z}px Lexend`; c.textAlign = al; c.fillText(s, x, y); c.globalAlpha = g; }
  function D(x1, y1, x2, y2, s, a = 0.3) { // cota
    const an = Math.atan2(y2 - y1, x2 - x1), nx = -Math.sin(an) * 12, ny = Math.cos(an) * 12;
    L([[x1, y1], [x2, y2]], 1.4, a);
    L([[x1 - nx * 1.6, y1 - ny * 1.6], [x1 + nx * 1.6, y1 + ny * 1.6]], 1.4, a); L([[x2 - nx * 1.6, y2 - ny * 1.6], [x2 + nx * 1.6, y2 + ny * 1.6]], 1.4, a);
    const p = clamp((P - a - 0.15) / 0.15); if (p <= 0) return;
    c.save(); c.translate((x1 + x2) / 2, (y1 + y2) / 2); c.rotate(an < -1.6 || an > 1.6 ? an + Math.PI : an); const g = c.globalAlpha; c.globalAlpha = g * p; c.font = "400 26px Lexend"; c.textAlign = "center"; c.fillText(s, 0, -12); c.restore();
  }
  const valve = (x, y, s, a) => { L([[x - s, y - s * 0.6], [x - s, y + s * 0.6], [x + s, y - s * 0.6], [x + s, y + s * 0.6], [x - s, y - s * 0.6]], 2.5, a); L([[x, y], [x, y - s * 1.3]], 2, a); L([[x - s * 0.6, y - s * 1.3], [x + s * 0.6, y - s * 1.3]], 3, a); };
  const pipe = (pts, d, a) => { // tubería: dos líneas paralelas (tramos ortogonales)
    for (const s of [-d, d]) { const o = pts.map((q, i) => { const A = pts[i - 1] || null, B = pts[i + 1] || null; let nx = 0, ny = 0;
      if (A) { const l = Math.hypot(q[0] - A[0], q[1] - A[1]); nx += -(q[1] - A[1]) / l; ny += (q[0] - A[0]) / l; }
      if (B) { const l = Math.hypot(B[0] - q[0], B[1] - q[1]); nx += -(B[1] - q[1]) / l; ny += (B[0] - q[0]) / l; }
      return [q[0] + nx * s, q[1] + ny * s]; }); L(o, 2.5, a); } };

  function tuberias() {
    pipe([[-100, 760], [420, 760], [420, 300], [980, 300], [980, 620], [1500, 620], [1500, 260], [2050, 260]], 20, 0);
    pipe([[980, 620], [980, 1200]], 14, 0.2); pipe([[420, 300], [420, -80]], 14, 0.2);
    valve(700, 300, 44, 0.3); valve(1240, 620, 44, 0.35); valve(200, 760, 44, 0.3);
    C(980, 860, 74, 3, 0.35); L([[930, 806], [1054, 860], [930, 914]], 2, 0.4);
    L([[1620, 420], [1620, 900], [1840, 900], [1840, 420]], 3, 0.25); L([[1620, 420], [1660, 370], [1800, 370], [1840, 420], [1620, 420]], 3, 0.3);
    for (let i = 0; i < 5; i++) L([[1620, 500 + i * 80], [1840, 500 + i * 80]], 1, 0.45);
    for (const [x, y] of [[420, 300], [980, 300], [980, 620], [1500, 620], [1500, 260], [420, 760]]) { C(x, y, 34, 1.4, 0.35); }
    D(420, 190, 980, 190, "2275"); D(1080, 300, 1080, 620, "1320"); D(980, 720, 1500, 720, "2150", 0.4); D(320, 300, 320, 760, "1840", 0.35); D(1620, 960, 1840, 960, "Ø 900", 0.45);
    [["P-101", 1090, 900], ["TK-02", 1730, 340], ["V-14", 700, 390], ["V-15", 1240, 540]].forEach(([s, x, y]) => T(s, x, y, 26, 0.5));
  }
  function torre(x = 1390, k = 1) {
    const w = (y) => (y < 420 ? 34 + (y - 60) * 0.03 : 45 + (y - 420) * 0.36), ys = [60, 130, 200, 270, 345, 420, 510, 620, 760, 940];
    L(ys.map((y) => [x - w(y), y]), 3, 0); L(ys.map((y) => [x + w(y), y]), 3, 0); L([[x - 34, 60], [x, 10], [x + 34, 60]], 3, 0.1);
    for (let i = 0; i < ys.length; i++) { const a = 0.1 + i * 0.035, y = ys[i], n = ys[i + 1]; L([[x - w(y), y], [x + w(y), y]], 1.8, a); if (n) { L([[x - w(y), y], [x + w(n), n]], 1.8, a); L([[x + w(y), y], [x - w(n), n]], 1.8, a); } }
    [[130, 250], [270, 330], [420, 270]].forEach(([y, b], i) => { for (const s of [-1, 1]) {
      L([[x + s * w(y), y - 34], [x + s * b, y], [x + s * w(y), y]], 2.2, 0.25); L([[x + s * (b * 0.6), y - 16], [x + s * (b * 0.6), y]], 1.4, 0.3);
      for (let j = 0; j < 5; j++) L([[x + s * b - 9, y + 10 + j * 11], [x + s * b + 9, y + 10 + j * 11]], 2, 0.35);
      const e = []; for (let q = 0; q <= 24; q++) { const u = q / 24; e.push([x + s * b + s * u * 1500, y + 66 + 150 * (u * u - u) * 1.6 + 60 * u * u]); } L(e, 1.8, 0.3); } });
    D(x - 420, 60, x - 420, 940, "42 000"); D(x - 238, 1010, x + 238, 1010, "11 400", 0.35); D(x - 330, 190, x + 330, 190, "15 800", 0.4);
    L([[x - 700, 940], [x + 700, 940]], 2, 0.1);
    // unilineal
    const u = 330; L([[u, 120], [u, 900]], 2.4, 0.15); L([[u - 200, 250], [u + 200, 250]], 5, 0.2); L([[u - 200, 760], [u + 200, 760]], 5, 0.3); C(u, 470, 52, 2.6, 0.3); C(u, 540, 52, 2.6, 0.35);
    L([[u - 24, 330], [u + 24, 330], [u + 24, 378], [u - 24, 378], [u - 24, 330]], 2.4, 0.3); L([[u - 24, 640], [u + 24, 640], [u + 24, 688], [u - 24, 688], [u - 24, 640]], 2.4, 0.35);
    T("220 kV", u + 230, 258, 26, 0.45, "left"); T("33 kV", u + 230, 768, 26, 0.5, "left"); T("52-A", u + 50, 362, 22, 0.5, "left");
  }
  function solar() {
    for (let r = 0; r < 4; r++) { const y = 150 + r * 215, x0 = 140 + r * 60; for (let m = 0; m < 9; m++) { const x = x0 + m * 180; L([[x, y], [x + 168, y], [x + 192, y + 120], [x + 24, y + 120], [x, y]], 2, 0.05 + m * 0.03 + r * 0.05);
      for (let j = 1; j < 4; j++) L([[x + j * 42, y], [x + 24 + j * 42, y + 120]], 1, 0.3 + r * 0.05); L([[x + 12, y + 60], [x + 180, y + 60]], 1, 0.35); }
      L([[x0 - 40, y + 60], [x0 + 1680, y + 60]], 3, 0.1); }
    D(140, 100, 308, 100, "2 278"); D(100, 150, 160, 365, "6 500"); C(1010, 540, 120, 1.4, 0.4); L([[860, 540], [1160, 540]], 1, 0.4); L([[1010, 390], [1010, 690]], 1, 0.4);
  }
  const blob = (cx, cy, rx, ry, k, ph) => { const o = []; for (let i = 0; i <= 90; i++) { const a = i / 90 * 6.2832; const r = 1 + 0.1 * Math.sin(3 * a + ph) + 0.06 * Math.sin(5 * a + ph * 2) + 0.03 * Math.sin(9 * a + k * 0.4); o.push([cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r]); } return o; };
  function rajo() {
    for (let i = 0; i < 13; i++) { const s = 1 - i * 0.068; L(blob(1120 + i * 9, 480 - i * 5, 900 * s, 470 * s, i, 0.8), i % 4 ? 1.4 : 3, i * 0.035); if (i % 4 === 0) T(String(2840 - i * 15), 1120 + i * 9 - 900 * s * 0.97, 470, 24, 0.4 + i * 0.02); }
    // rampa
    const e = []; for (let i = 0; i <= 80; i++) { const u = i / 80, a = 0.6 + u * 8; const s = 0.98 - u * 0.75; e.push([1130 + Math.cos(a) * 850 * s, 475 + Math.sin(a) * 440 * s]); } L(e, 5, 0.3);
    // perfil A-A'
    const q = [[60, 930]]; let x = 220, y = 930; for (let i = 0; i < 6; i++) { q.push([x, y]); q.push([x + 34, y + 34]); x += 100; y += 34; } q.push([x + 160, y]); for (let i = 0; i < 6; i++) { q.push([x + 160 + i * 100, y]); y -= 34; q.push([x + 194 + i * 100, y]); } q.push([1750, y]); q.push([1900, y]); L(q, 3, 0.25);
    T("A", 90, 905, 34, 0.5); T("A'", 1860, 905, 34, 0.5); D(220, 1005, 320, 1005, "15 m", 0.5); D(820, 920, 980, 920, "BANCO", 0.5);
    L([[60, 480], [1900, 480]], 1.2, 0.45);
  }
  const road = (u) => { const x = -100 + u * 2120; return [x, 700 - 430 * Math.pow(Math.sin(u * 2.2 - 0.35), 2) * (0.5 + u * 0.6) + 60 * Math.sin(u * 7)]; };
  function vial() {
    const N = 90, M = [], A = [], B = [], E1 = [], E2 = [];
    for (let i = 0; i <= N; i++) { const u = i / N, a = road(u), b = road(u + 0.004), l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; M.push(a); A.push([a[0] + nx * 44, a[1] + ny * 44]); B.push([a[0] - nx * 44, a[1] - ny * 44]); E1.push([a[0] + nx * 84, a[1] + ny * 84]); E2.push([a[0] - nx * 84, a[1] - ny * 84]);
      if (i % 6 === 3) { L([[a[0] + nx * 100, a[1] + ny * 100], [a[0] - nx * 100, a[1] - ny * 100]], 1.6, 0.2 + u * 0.3); if (i % 12 === 3) T("Km " + Math.floor(i / 6) + "+" + ((i * 50) % 1000 + "").padStart(3, "0"), a[0] - nx * 150, a[1] - ny * 150, 24, 0.3 + u * 0.3); } }
    L(M, 1.6, 0.05); L(A, 3.4, 0); L(B, 3.4, 0); L(E1, 1.4, 0.12); L(E2, 1.4, 0.12);
    for (let k = 0; k < 9; k++) { const o = []; for (let i = 0; i <= 60; i++) { const x = -60 + i * 34; o.push([x, 40 + k * 26 + 60 * Math.sin(x * 0.004 + k * 0.22) + 26 * Math.sin(x * 0.011 + k * 0.4)]); } L(o, k % 4 ? 1 : 2.2, 0.1 + k * 0.03); }
    // sección tipo
    L([[620, 950], [760, 890], [1160, 878], [1560, 890], [1700, 950]], 3, 0.3); L([[760, 906], [1160, 894], [1560, 906]], 1.6, 0.35); L([[760, 926], [1160, 914], [1560, 926]], 1.6, 0.4); L([[1160, 850], [1160, 960]], 1.4, 0.4);
    D(760, 1000, 1160, 1000, "3,50", 0.45); D(1160, 1000, 1560, 1000, "3,50", 0.5); T("2 %", 960, 870, 24, 0.55); T("2 %", 1360, 870, 24, 0.55);
  }
  function chile() { // Chile real (Natural Earth, lib/geo.js) acostado: norte a la izquierda
    const G = window.GEO.regions, k = 0.40, f = ([x, y]) => [960 - y * k + -30, 330 - x * k];
    let i = 0; for (const r of Object.values(G)) { i++; for (const p of r) if (p.length > 24) L(p.map(f).concat([f(p[0])]), 2.2, 0.02 + i * 0.03); }
    for (let x = 100; x <= 1820; x += 172) L([[x, 130], [x, 560]], 0.8, 0.3);
    for (let y = 150; y <= 560; y += 100) L([[60, y], [1860, y]], 0.8, 0.3);
  }
  const fns = { tuberias, torre, solar, rajo, vial, chile };
  return { draw(ctx, name, p, w = 1) { c = ctx; P = p; W = w; c.lineJoin = "round"; c.lineCap = "butt"; fns[name](); } };
})();
