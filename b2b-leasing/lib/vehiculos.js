// Furgón y camioneta genéricos (sin marca) para Three.js: carrocería por secciones curvas, con ventanas, luces y
// junturas dibujadas en texturas de precisión y pasos de rueda recortados. Frente hacia +X, suelo en y = 0, metros.
(function () {
  const T = THREE, PX = 420, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  // curva suave monótona por puntos [x, y]
  function curve(P) {
    const n = P.length, d = [], m = [];
    for (let i = 0; i < n - 1; i++) d.push((P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0]));
    for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
    return (x) => { x = clamp(x, P[0][0], P[n - 1][0]); let i = 0; while (i < n - 2 && x > P[i + 1][0]) i++; const h = P[i + 1][0] - P[i][0], t = (x - P[i][0]) / h, t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * P[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * P[i + 1][1] + (t3 - t2) * h * m[i + 1]; };
  }
  // superficie por secciones: s = {x0,x1,top(x),bot(x),half(x),taper,belt,rt,rb,rf,rr,crown}
  function loft(s) {
    const NX = s.nx || 150, sec = [];
    const inset = (d, r) => (d >= r ? 0 : r - Math.sqrt(Math.max(0, r * r - (r - d) * (r - d))));
    const xs = []; for (let i = 0; i <= NX; i++) { const u = i / NX, e = 0.5 - 0.5 * Math.cos(Math.PI * u); xs.push(s.x0 + (s.x1 - s.x0) * (0.55 * u + 0.45 * e)); }
    const section = (x) => {
      const ir = inset(x - s.x0, s.rr), ifr = inset(s.x1 - x, s.rf), ins = Math.max(ir, ifr);
      const yT = s.top(x) - ins * (s.vi || 0.45), yB = s.bot(x) + ins * 0.35, W = s.half(x) - ins, pts = [];
      const rt = Math.min(s.rt, (yT - yB) * 0.45), rb = Math.min(s.rb, (yT - yB) * 0.3);
      const wAt = (y) => { const b = s.belt; let w = W; if (y > b) w -= (y - b) * s.taper; else { const k = (b - y) / Math.max(0.01, b - yB); w -= (s.tuck || 0.05) * k * k; } return w; };
      for (let i = 0; i <= 5; i++) pts.push([yB, (wAt(yB) - rb) * i / 5]);
      for (let i = 1; i <= 7; i++) { const a = i / 7 * Math.PI / 2; pts.push([yB + rb * (1 - Math.cos(a)), wAt(yB + rb) - rb + rb * Math.sin(a)]); }
      for (let i = 1; i < 26; i++) { const y = yB + rb + (yT - rt - yB - rb) * i / 26; pts.push([y, wAt(y)]); }
      for (let i = 0; i <= 11; i++) { const a = i / 11 * Math.PI / 2; pts.push([yT - rt + rt * Math.sin(a) - s.crown, wAt(yT - rt) - rt + rt * Math.cos(a)]); }
      const w1 = pts[pts.length - 1][1]; for (let i = 1; i <= 10; i++) { const w = w1 * (1 - i / 10); pts.push([yT - s.crown * Math.pow(w / w1, 2), w]); }
      return pts;
    };
    const pos = [], idx = [], add = (r) => { const o = pos.length / 3; r.forEach((p) => pos.push(...p)); return o; };
    xs.forEach((x) => { const p = section(x), full = p.map(([y, z]) => [x, y, z]); for (let i = p.length - 2; i > 0; i--) full.push([x, p[i][0], -p[i][1]]); sec.push(add(full)); });
    const M = (sec[1] - sec[0]);
    for (let i = 0; i < NX; i++) for (let j = 0; j < M; j++) { const a = sec[i] + j, b = sec[i] + (j + 1) % M, c = sec[i + 1] + j, d = sec[i + 1] + (j + 1) % M; idx.push(a, c, b, b, c, d); }
    // tapas delantera y trasera
    [[0, -1], [NX, 1]].forEach(([k, sg]) => { const o = sec[k]; let cy = 0; for (let j = 0; j < M; j++) cy += pos[(o + j) * 3 + 1]; const c = add([[xs[k] + sg * 0.0, cy / M, 0]]); for (let j = 0; j < M; j++) { const a = o + j, b = o + (j + 1) % M; sg < 0 ? idx.push(c, a, b) : idx.push(c, b, a); } });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  // reparte los triángulos en costado / frente / atrás / techo y asigna coordenadas de proyección
  function split(g, D) {
    const p = g.attributes.position, n = g.attributes.normal, ix = g.index.array, B = { side: [], front: [], rear: [], top: [] };
    const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), u = new T.Vector3();
    for (let i = 0; i < ix.length; i += 3) {
      a.fromBufferAttribute(p, ix[i]); b.fromBufferAttribute(p, ix[i + 1]); c.fromBufferAttribute(p, ix[i + 2]); u.copy(b).sub(a).cross(c.sub(a)); if (u.lengthSq() < 1e-24) continue; u.normalize();
      const k = Math.abs(u.z) > 0.72 ? 'side' : u.x > (D.fx || 0.28) ? 'front' : u.x < -0.4 ? 'rear' : 'top'; B[k].push(ix[i], ix[i + 1], ix[i + 2]);
    }
    const out = {};
    for (const k in B) {
      const q = new T.BufferGeometry(), P = [], N = [], U = [];
      B[k].forEach((v) => { const x = p.getX(v), y = p.getY(v), z = p.getZ(v); P.push(x, y, z); N.push(n.getX(v), n.getY(v), n.getZ(v)); k === 'side' ? U.push((x + D.L / 2 + 0.1) / (D.L + 0.2), y / D.H) : U.push((k === 'front' ? 1.15 - z : z + 1.15) / 2.3, y / D.H); });
      q.setAttribute('position', new T.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); q.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); out[k] = q;
    }
    return out;
  }
  // lienzos de color y de rugosidad/metal en metros
  function canvases(w, h, base) {
    const mk = () => { const c = document.createElement('canvas'); c.width = Math.round(w * PX); c.height = Math.round(h * PX); return c; }, C = mk(), R = mk(), E = mk(), c = C.getContext('2d'), r = R.getContext('2d'), e = E.getContext('2d'); e.fillStyle = '#000'; e.fillRect(0, 0, E.width, E.height);
    c.fillStyle = base; c.fillRect(0, 0, C.width, C.height); r.fillStyle = 'rgb(0,84,20)'; r.fillRect(0, 0, C.width, C.height);
    return { C, R, E, c, r, e };
  }
  function painter(K, w, h, x0) {
    const X = (x) => (x - x0) * PX, Y = (y) => (h - y) * PX;
    const trace = (q, P, rad) => { q.beginPath(); const n = P.length; for (let i = 0; i < n; i++) { const a = P[(i + n - 1) % n], b = P[i], c = P[(i + 1) % n], rr = (b[2] == null ? rad : b[2]) * PX; const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (!i) q.moveTo(X(m[0]), Y(m[1])); q.arcTo(X(b[0]), Y(b[1]), X((b[0] + c[0]) / 2), Y((b[1] + c[1]) / 2), rr); } q.closePath(); };
    const api = {
      X, Y,
      fill(P, col, rough = 0.33, metal = 0.08, rad = 0.05) { trace(K.c, P, rad); K.c.fillStyle = col; K.c.fill(); trace(K.r, P, rad); K.r.fillStyle = `rgb(0,${Math.round(rough * 255)},${Math.round(metal * 255)})`; K.r.fill(); },
      glass(P, rad = 0.06) { api.fill(P, '#0b0d10', 0.16, 0, rad); K.c.save(); trace(K.c, P, rad); K.c.clip(); const g = K.c.createLinearGradient(0, Y(h), 0, Y(0.9)); g.addColorStop(0, '#10151a'); g.addColorStop(1, '#05070a'); K.c.fillStyle = g; K.c.fillRect(0, 0, 9999, 9999); K.c.restore(); trace(K.r, P, rad); K.r.fillStyle = 'rgb(0,8,0)'; K.r.fill(); },
      seam(P, w2 = 0.008, col = 'rgba(12,13,15,0.92)') { [K.c, K.r].forEach((q, i) => { q.beginPath(); P.forEach((p, j) => (j ? q.lineTo(X(p[0]), Y(p[1])) : q.moveTo(X(p[0]), Y(p[1])))); q.lineWidth = w2 * PX; q.lineJoin = 'round'; q.strokeStyle = i ? 'rgb(0,220,0)' : col; q.stroke(); }); },
      hole(x, y, r) { K.c.save(); K.c.globalCompositeOperation = 'destination-out'; K.c.beginPath(); K.c.arc(X(x), Y(y), r * PX, 0, 7); K.c.fill(); K.c.fillRect(X(x - r), Y(y), 2 * r * PX, 9999); K.c.restore(); },
      line(P, col, w2) { api.seam(P, w2, col); }, c: K.c, r: K.r, e: K.e,
    };
    return api;
  }
  const tex = (c, srgb) => { const t = new T.CanvasTexture(c); if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
  function mat(K, env) { const rt = tex(K.R); return new T.MeshPhysicalMaterial({ map: tex(K.C, 1), roughnessMap: rt, metalnessMap: rt, roughness: 1, metalness: 1, clearcoat: 0.7, clearcoatRoughness: 0.06, alphaTest: 0.5, envMapIntensity: env, emissiveMap: tex(K.E, 1), emissive: 0xffffff, emissiveIntensity: 1 }); }
  // luces dibujadas: óptica con cromados internos
  function lamp(a, P, rad, kind) {
    a.fill(P, kind === 'r' ? '#7a0a0c' : '#14181d', 0.06, 0, rad); const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), c = a.c;
    c.save(); c.beginPath(); P.forEach((p, i) => (i ? c.lineTo(a.X(p[0]), a.Y(p[1])) : c.moveTo(a.X(p[0]), a.Y(p[1])))); c.clip();
    if (kind === 'r') { const g = c.createLinearGradient(a.X(x0), 0, a.X(x1), 0); g.addColorStop(0, '#c3161a'); g.addColorStop(0.5, '#ff4038'); g.addColorStop(1, '#a01014'); c.fillStyle = g; c.fillRect(a.X(x0), a.Y(y1), 9999, (y1 - y0) * PX * 0.62); c.fillStyle = '#ddd5cc'; c.fillRect(a.X(x0), a.Y(y0 + (y1 - y0) * 0.34), 9999, (y1 - y0) * PX * 0.14); }
    else { const n = 2, w = (x1 - x0) / n; for (let i = 0; i < n; i++) { const cx = a.X(x0 + w * (i + 0.5)), cy = a.Y((y0 + y1) / 2), r = Math.min(w, y1 - y0) * 0.42 * PX, g = c.createRadialGradient(cx - r * 0.2, cy - r * 0.2, 1, cx, cy, r); g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, '#cfd8e2'); g.addColorStop(0.72, '#59636e'); g.addColorStop(1, '#1a1f25'); c.fillStyle = g; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill(); } }
    c.restore();
    const q = a.e; q.save(); q.beginPath(); P.forEach((p, i) => (i ? q.lineTo(a.X(p[0]), a.Y(p[1])) : q.moveTo(a.X(p[0]), a.Y(p[1])))); q.clip();
    if (kind === 'r') { q.fillStyle = '#b01010'; q.fillRect(a.X(x0), a.Y(y1 - 0.03), 9999, 0.12 * PX); } else { q.fillStyle = '#fff2dc'; q.fillRect(a.X(x0), a.Y(a.led || y1 - 0.025), 9999, 0.02 * PX); if (!a.lado) { const rr = 0.052 * PX, cx = a.X(x0 < 0 ? x1 - 0.09 : x0 + 0.09), cy = a.Y((y0 + y1) / 2 - 0.02), g = q.createRadialGradient(cx, cy, 1, cx, cy, rr); g.addColorStop(0, '#fff'); g.addColorStop(0.7, '#ffe9c8'); g.addColorStop(1, '#000'); q.fillStyle = g; q.fillRect(cx - rr, cy - rr, 2 * rr, 2 * rr); } }
    q.restore();
  }
  function plate(a, x, y, w = 0.36, h = 0.13) {
    a.fill([[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]], '#1b1b1c', 0.4, 0, 0.012);
    a.c.font = `800 ${0.075 * PX}px Poppins`; a.c.textAlign = 'center'; a.c.textBaseline = 'middle'; a.c.fillStyle = '#fff'; a.c.fillText('B2B', a.X(x), a.Y(y + 0.018)); a.c.fillStyle = '#DD471E'; a.c.fillRect(a.X(x - 0.1), a.Y(y - 0.034), 0.2 * PX, 0.01 * PX);
  }
  /* ---------- rueda ---------- */
  const RUB = () => new T.MeshStandardMaterial({ color: 0x17181a, roughness: 0.88 }), ALU = () => new T.MeshStandardMaterial({ color: 0xb9bcc0, roughness: 0.3, metalness: 0.95 }), DK = () => new T.MeshStandardMaterial({ color: 0x0d0e10, roughness: 0.7, side: T.DoubleSide });
  function wheel(R, w, spokes) {
    const g = new T.Group(), ri = R * 0.66, k = 0.03, pr = [[ri, -w / 2 + 0.02], [R - 0.05, -w / 2], [R - 0.015, -w / 2 + 0.022], [R, -w / 2 + 0.05], [R, w / 2 - 0.05], [R - 0.015, w / 2 - 0.022], [R - 0.05, w / 2], [ri, w / 2 - 0.02]].map((q) => new T.Vector2(q[0], q[1]));
    const tyre = new T.Mesh(new T.LatheGeometry(pr, 56), RUB()); tyre.rotation.x = Math.PI / 2; g.add(tyre);
    const rim = new T.Mesh(new T.LatheGeometry([[ri + 0.004, -w / 2 + 0.015], [ri + 0.004, w / 2 - 0.012], [ri - 0.018, w / 2 - 0.012], [ri - 0.035, w / 2 - 0.05], [ri - 0.045, -w / 2 + 0.03]].map((q) => new T.Vector2(q[0], q[1])), 48), ALU()); rim.material.side = T.DoubleSide; rim.rotation.x = Math.PI / 2; g.add(rim);
    const back = new T.Mesh(new T.CircleGeometry(ri, 40), DK()); back.position.z = -0.01; g.add(back);
    const disc = new T.Mesh(new T.CylinderGeometry(ri * 0.62, ri * 0.62, 0.02, 36), new T.MeshStandardMaterial({ color: 0x77797c, metalness: 0.8, roughness: 0.4 })); disc.rotation.x = Math.PI / 2; disc.position.z = 0.02; g.add(disc);
    const sh = new T.Shape(), n = spokes; // plato con ventanas
    sh.absarc(0, 0, ri - 0.012, 0, Math.PI * 2);
    for (let i = 0; i < n; i++) { const a0 = i / n * Math.PI * 2, da = Math.PI / n, hw = da * (n > 7 ? 0.52 : 0.66), h = new T.Path(), r0 = ri * (n > 7 ? 0.58 : 0.36), r1 = ri * 0.88; h.absarc(0, 0, r1, a0 - hw, a0 + hw, false); h.absarc(0, 0, r0, a0 + hw * 0.62, a0 - hw * 0.62, true); h.closePath(); sh.holes.push(h); }
    const pl = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: 0.022, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.008, bevelSegments: 2, curveSegments: 36 }), ALU()); pl.position.z = w / 2 - 0.075; g.add(pl);
    const cap = new T.Mesh(new T.CylinderGeometry(ri * 0.17, ri * 0.2, 0.03, 28), new T.MeshStandardMaterial({ color: 0x26282b, roughness: 0.4, metalness: 0.4 })); cap.rotation.x = Math.PI / 2; cap.position.z = w / 2 - 0.038; g.add(cap);
    for (let i = 0; i < 5; i++) { const b = new T.Mesh(new T.CylinderGeometry(0.011, 0.011, 0.02, 10), DK()); const a = i / 5 * 6.283; b.rotation.x = Math.PI / 2; b.position.set(Math.cos(a) * ri * 0.27, Math.sin(a) * ri * 0.27, w / 2 - 0.045); g.add(b); }
    return g;
  }
  function finish(G, D, wheels) {
    const spin = [];
    wheels.forEach(([x, R, arch]) => [1, -1].forEach((sg) => {
      const w = wheel(R, D.tw, D.spokes), p = new T.Group(); p.add(w); if (sg < 0) p.rotation.y = Math.PI; p.position.set(x, R, sg * (D.track)); G.add(p); spin.push([w, sg, R]);
      const lip = new T.Mesh(new T.TorusGeometry(arch, 0.022, 10, 48, Math.PI * 1.16), D.lip); lip.rotation.z = -Math.PI * 0.08; lip.position.set(x, R + 0.02, sg * (D.W / 2 - 0.028)); lip.scale.z = 1.3; G.add(lip);
      const well = new T.Mesh(new T.CylinderGeometry(arch + 0.01, arch + 0.01, 0.36, 36, 1, true, Math.PI * 0.42, Math.PI * 1.16), DK()); well.rotation.x = Math.PI / 2; well.position.set(x, R + 0.02, sg * (D.W / 2 - 0.21)); G.add(well);
      const wall = new T.Mesh(new T.CircleGeometry(arch + 0.01, 36, -0.12, Math.PI + 0.24), DK()); wall.position.set(x, R + 0.02, sg * (D.W / 2 - 0.39)); G.add(wall);
    }));
    const under = new T.Mesh(new T.BoxGeometry(D.L * 0.74, 0.16, D.W - 0.7), DK()); under.position.y = D.under || 0.36; G.add(under);
    G.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    G.userData = { spin, D, roll(d) { spin.forEach(([w, sg, R]) => { w.rotation.z = -sg * d / R; }); } }; return G;
  }
  function mirror(G, x, y, z, mt, s = 1) { [1, -1].forEach((sg) => { const m = new T.Mesh(new T.RoundedBoxGeometry(0.12 * s, 0.21 * s, 0.17 * s, 5, 0.05), mt); m.rotation.y = -sg * 0.18; m.position.set(x, y, sg * (z + 0.11)); G.add(m); const a = new T.Mesh(new T.CylinderGeometry(0.022, 0.03, 0.16, 10), DK()); a.rotation.x = Math.PI / 2; a.position.set(x, y - 0.06, sg * (z + 0.02)); G.add(a); }); }
  function handle(G, x, y, z, col) { [1, -1].forEach((sg) => { const h = new T.Mesh(new T.CapsuleGeometry(0.013, 0.12, 4, 10), col); h.rotation.z = Math.PI / 2; h.position.set(x, y, sg * z); G.add(h); }); }
  function decal(G, tx, x, y, z, w, tilt) { if (!tx) return; const h = w * tx.image.height / tx.image.width; [1, -1].forEach((sg) => { const p = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: tx, transparent: true, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -4 })); p.position.set(x, y, sg * z); p.rotation.order = 'YXZ'; if (sg < 0) p.rotation.y = Math.PI; p.rotation.x = -tilt; G.add(p); }); }
  const PLAST = '#1c1e21';

  /* ---------- FURGÓN ---------- */
  function van(o = {}) {
    const col = o.color || '#f1f2f3', D = { L: 5.2, W: 1.98, H: 2.2, track: 0.86, tw: 0.215, spokes: 10, fx: 0.2, lip: new T.MeshStandardMaterial({ color: 0x17191c, roughness: 0.75 }) }, G = new T.Group(), h = D.L / 2;
    const top = curve([[-h, 1.93], [-h + 0.25, 1.985], [-0.6, 2.0], [0.55, 1.99], [0.95, 1.935], [1.32, 1.7], [1.72, 1.36], [1.95, 1.21], [2.25, 1.13], [2.5, 1.0], [h, 0.9]]), bot = curve([[-h, 0.33], [-1.9, 0.27], [1.6, 0.25], [2.3, 0.24], [h, 0.27]]);
    const g = split(loft({ x0: -h, x1: h, top, bot, half: curve([[-h, 0.96], [-1.8, 0.985], [1.2, 0.985], [2.0, 0.965], [h, 0.9]]), taper: 0.135, belt: 1.05, rt: 0.13, rb: 0.07, rf: 0.42, rr: 0.13, crown: 0.035, tuck: 0.05, vi: 0.3 }), D);
    const wF = 1.62, wR = -1.52, R = 0.335, A = 0.405;
    // costado
    const K = canvases(D.L + 0.2, D.H, col), a = painter(K, D.L + 0.2, D.H, -h - 0.1);
    a.lado = 1; a.led = 0.985; a.fill([[-h - 0.1, 0], [h + 0.1, 0], [h + 0.1, 0.64], [2.12, 0.64], [2.05, 0.5], [-2.2, 0.5], [-2.3, 0.62], [-h - 0.1, 0.62]], PLAST, 0.72, 0, 0.04);
    a.fill([[-1.05, 0.66], [1.02, 0.66], [1.02, 0.74], [-1.05, 0.74]], PLAST, 0.7, 0, 0.03);
    a.glass([[0.2, 1.2], [1.52, 1.2], [1.5, 1.32], [1.05, 1.74], [0.78, 1.85], [0.2, 1.85]], 0.05); a.glass([[1.6, 1.2], [1.8, 1.2], [1.6, 1.36]], 0.02);
    a.seam([[1.44, 0.5], [1.5, 0.72], [1.56, 1.16], [1.54, 1.34], [1.06, 1.8], [0.8, 1.9], [0.12, 1.9], [0.1, 0.5]]); a.seam([[0.02, 0.5], [0.02, 1.9], [-1.08, 1.9], [-1.08, 0.86], [-1.0, 0.5]]); a.seam([[-1.08, 1.32], [-2.4, 1.32]], 0.022, 'rgba(28,30,33,.95)'); a.seam([[-2.5, 0.6], [-2.5, 1.9]], 0.007);
    // relieve suave del panel de carga
    a.c.save(); a.c.filter = 'blur(7px)'; a.c.strokeStyle = 'rgba(0,0,0,.13)'; a.c.lineWidth = 9; [[-0.94, -0.12], [-2.36, -1.2]].forEach(([p, q]) => a.c.strokeRect(a.X(p), a.Y(1.8), (q - p) * PX, 0.42 * PX)); a.c.strokeStyle = 'rgba(255,255,255,.5)'; [[-0.94, -0.12], [-2.36, -1.2]].forEach(([p, q]) => a.c.strokeRect(a.X(p) + 5, a.Y(1.8) + 6, (q - p) * PX, 0.42 * PX)); a.c.restore();
    lamp(a, [[1.98, 0.93], [2.2, 0.8], [h + 0.1, 0.8], [h + 0.1, 1.0], [2.02, 1.01]], 0.03); lamp(a, [[-h - 0.05, 0.82], [-2.47, 0.82], [-2.47, 1.42], [-h - 0.05, 1.42]], 0.02, 'r');
    a.hole(wF, R + 0.02, A); a.hole(wR, R + 0.02, A);
    // frente
    const F = canvases(2.3, D.H, col), f = painter(F, 2.3, D.H, -1.15);
    f.glass([[-0.86, 1.2], [0.86, 1.2], [0.7, 1.86], [-0.7, 1.86]], 0.07); f.line([[-0.8, 1.21], [0.0, 1.235], [0.8, 1.21]], '#101214', 0.045); f.line([[-0.1, 1.22], [-0.66, 1.3]], '#050607', 0.014); f.line([[0.62, 1.22], [0.05, 1.3]], '#050607', 0.014);
    f.seam([[-0.84, 1.13], [-0.74, 0.96], [0, 0.93], [0.74, 0.96], [0.84, 1.13]], 0.008);
    f.led = 0.985; f.fill([[-1.15, 0], [1.15, 0], [1.15, 0.64], [0.72, 0.66], [-0.72, 0.66], [-1.15, 0.64]], PLAST, 0.7, 0, 0.05);
    f.fill([[-0.52, 0.7], [0.52, 0.7], [0.62, 0.9], [-0.62, 0.9]], '#0c0d0f', 0.35, 0.1, 0.04); [0.755, 0.81, 0.865].forEach((y) => f.fill([[-0.55, y - 0.009], [0.55, y - 0.009], [0.55, y + 0.009], [-0.55, y + 0.009]], '#c9ccd0', 0.2, 0.9, 0.006));
    f.fill([[-0.5, 0.3], [0.5, 0.3], [0.56, 0.47], [-0.56, 0.47]], '#08090a', 0.6, 0, 0.04); [-1, 1].forEach((sg) => { f.fill([[sg * 0.66, 0.37], [sg * 0.82, 0.37], [sg * 0.82, 0.5], [sg * 0.66, 0.5]], '#d8dde2', 0.1, 0.4, 0.05); lamp(f, sg > 0 ? [[0.64, 0.76], [0.8, 0.8], [1.15, 0.8], [1.15, 1.0], [0.8, 1.0], [0.68, 0.94]] : [[-1.15, 0.8], [-0.8, 0.8], [-0.64, 0.76], [-0.68, 0.94], [-0.8, 1.0], [-1.15, 1.0]], 0.03); }); plate(f, 0, 0.56);
    // atrás: dos puertas
    const B = canvases(2.3, D.H, col), b = painter(B, 2.3, D.H, -1.15);
    b.fill([[-1.15, 0], [1.15, 0], [1.15, 0.58], [-1.15, 0.58]], PLAST, 0.72, 0, 0.02); [-1, 1].forEach((sg) => { b.glass([[sg * 0.08, 1.26], [sg * 0.72, 1.26], [sg * 0.68, 1.74], [sg * 0.08, 1.74]], 0.05); lamp(b, [[sg * 0.86, 0.82], [sg * 1.15, 0.82], [sg * 1.15, 1.42], [sg * 0.86, 1.42]], 0.02, 'r'); }); b.seam([[-0.84, 0.6], [-0.84, 1.86], [0.84, 1.86], [0.84, 0.6]]); b.seam([[0, 0.6], [0, 1.86]]); b.fill([[-0.3, 0.98], [0.3, 0.98], [0.3, 1.13], [-0.3, 1.13]], '#17191c', 0.5, 0, 0.02); plate(b, 0, 1.055);
    if (o.open) { b.c.save(); b.c.globalCompositeOperation = 'destination-out'; b.c.fillRect(b.X(-0.83), b.Y(1.85), 1.66 * PX, 1.24 * PX); b.c.restore();
      const inn = new T.MeshStandardMaterial({ color: 0xb9bdc1, roughness: 0.75, side: T.BackSide }), box = new T.Mesh(new T.BoxGeometry(2.7, 1.28, 1.66), inn); box.position.set(-h + 1.4, 1.235, 0); G.add(box);
      const flr = new T.Mesh(new T.BoxGeometry(2.66, 0.02, 1.64), new T.MeshStandardMaterial({ color: 0x4a4038, roughness: 0.85 })); flr.position.set(-h + 1.42, 0.61, 0); G.add(flr);
      [1, -1].forEach((sg) => { const hg = new T.Group(), m = new T.MeshPhysicalMaterial({ color: col, roughness: 0.35, clearcoat: 0.6 }), d = new T.Mesh(new T.RoundedBoxGeometry(0.05, 1.26, 0.82, 4, 0.02), m); d.position.z = -sg * 0.41; hg.add(d); const w = new T.Mesh(new T.RoundedBoxGeometry(0.056, 0.46, 0.56, 4, 0.02), new T.MeshStandardMaterial({ color: 0x0b0d10, roughness: 0.08 })); w.position.set(0, 0.27, -sg * 0.42); hg.add(w); hg.position.set(-h + 0.03, 1.23, sg * 0.84); hg.rotation.y = -sg * 1.95; hg.name = 'puerta'; G.add(hg); }); }
    const T0 = canvases(0.2, 0.2, col); const ms = mat(K, 1), mf = mat(F, 1), mb = mat(B, 1), mt = mat(T0, 1);
    G.add(new T.Mesh(g.side, ms), new T.Mesh(g.front, mf), new T.Mesh(g.top, mt)); const rear = new T.Mesh(g.rear, mb); rear.name = 'atras'; G.add(rear);
    decal(G, o.logo, -1.75, 1.6, 0.922, 0.95, 0.134); mirror(G, 1.42, 1.3, 0.94, D.lip, 1.15); handle(G, 0.28, 1.02, 0.985, D.lip); handle(G, -0.92, 1.02, 0.985, D.lip);
    return finish(G, D, [[wF, R, A], [wR, R, A]]);
  }

  /* ---------- CAMIONETA DOBLE CABINA ---------- */
  function pickup(o = {}) {
    const col = o.color || '#f1f2f3', D = { L: 5.35, W: 1.9, H: 2.0, track: 0.83, tw: 0.255, spokes: 6, fx: 0.3, lip: new T.MeshStandardMaterial({ color: 0x1a1c1f, roughness: 0.7 }) }, G = new T.Group(), h = D.L / 2;
    const top = curve([[-h, 1.13], [-2.2, 1.15], [-0.6, 1.14], [0.95, 1.14], [1.25, 1.17], [1.9, 1.13], [2.4, 1.05], [h, 0.96]]), bot = curve([[-h, 0.56], [-2.2, 0.47], [1.4, 0.43], [2.3, 0.42], [h, 0.46]]);
    const g = split(loft({ x0: -h, x1: h, top, bot, half: curve([[-h, 0.925], [-1.5, 0.945], [1.2, 0.945], [2.1, 0.94], [h, 0.89]]), taper: 0.1, belt: 0.92, rt: 0.075, rb: 0.07, rf: 0.24, rr: 0.07, crown: 0.022, tuck: 0.05, vi: 0.35 }), D);
    const c0 = -0.98, c1 = 1.42, cab = split(loft({ nx: 90, x0: c0, x1: c1, top: curve([[c0, 1.3], [-0.86, 1.7], [-0.62, 1.79], [-0.1, 1.825], [0.3, 1.79], [0.62, 1.66], [1.0, 1.39], [c1, 1.1]]), bot: () => 1.02, half: curve([[c0, 0.9], [0.6, 0.905], [c1, 0.86]]), taper: 0.27, belt: 1.12, rt: 0.09, rb: 0.01, rf: 0.02, rr: 0.05, crown: 0.03, tuck: 0, vi: 0.1 }), Object.assign({}, D, { fx: 0.34 }));
    const wF = 1.66, wR = -1.46, R = 0.385, A = 0.475;
    const K = canvases(D.L + 0.2, D.H, col), a = painter(K, D.L + 0.2, D.H, -h - 0.1);
    a.lado = 1; a.led = 0.965; a.fill([[-h - 0.1, 0], [h + 0.1, 0], [h + 0.1, 0.68], [2.26, 0.66], [2.2, 0.53], [-2.2, 0.53], [-2.3, 0.64], [-h - 0.1, 0.66]], PLAST, 0.72, 0, 0.03);
    a.glass([[0.3, 1.18], [1.18, 1.18], [0.66, 1.6, 0.05], [0.3, 1.7]], 0.05); a.glass([[-0.62, 1.18], [0.22, 1.18], [0.22, 1.71], [-0.5, 1.69]], 0.05); a.glass([[-0.86, 1.24], [-0.7, 1.18], [-0.58, 1.66], [-0.76, 1.62]], 0.03);
    a.seam([[1.22, 0.55], [1.22, 1.14]]); a.seam([[0.26, 0.55], [0.26, 1.74]]); a.seam([[-0.92, 1.14], [-0.92, 0.92], [-0.72, 0.62], [-0.66, 0.55]]); a.seam([[-0.98, 0.5], [-0.98, 1.2]], 0.014);
    a.c.save(); a.c.filter = 'blur(8px)'; a.c.strokeStyle = 'rgba(0,0,0,.16)'; a.c.lineWidth = 11; a.c.beginPath(); a.c.moveTo(a.X(-2.6), a.Y(0.93)); a.c.lineTo(a.X(2.1), a.Y(0.96)); a.c.stroke(); a.c.beginPath(); a.c.moveTo(a.X(-0.9), a.Y(0.68)); a.c.lineTo(a.X(1.15), a.Y(0.68)); a.c.stroke(); a.c.restore();
    lamp(a, [[2.2, 0.9], [2.36, 0.82], [h + 0.1, 0.82], [h + 0.1, 0.98], [2.18, 0.985]], 0.02); lamp(a, [[-h - 0.05, 0.72], [-2.55, 0.72], [-2.55, 1.08], [-h - 0.05, 1.08]], 0.015, 'r');
    a.hole(wF, R + 0.02, A); a.hole(wR, R + 0.02, A);
    const F = canvases(2.3, D.H, col), f = painter(F, 2.3, D.H, -1.15);
    f.glass([[-0.8, 1.13], [0.8, 1.13], [0.66, 1.74], [-0.66, 1.74]], 0.06); f.line([[-0.74, 1.15], [0.74, 1.15]], '#0d0f11', 0.03);
    f.led = 0.965; f.fill([[-1.15, 0], [1.15, 0], [1.15, 0.68], [0.6, 0.66], [-0.6, 0.66], [-1.15, 0.68]], PLAST, 0.7, 0, 0.04); f.fill([[-0.6, 0.6], [0.6, 0.6], [0.66, 0.98], [-0.66, 0.98]], '#0a0b0d', 0.4, 0.1, 0.06); [0.72, 0.8, 0.88].forEach((y) => f.fill([[-0.62, y - 0.013], [0.62, y - 0.013], [0.62, y + 0.013], [-0.62, y + 0.013]], '#b9bdc2', 0.22, 0.9, 0.01));
    [-1, 1].forEach((sg) => { lamp(f, sg > 0 ? [[0.66, 0.8], [0.8, 0.82], [1.15, 0.82], [1.15, 0.98], [0.68, 0.97]] : [[-1.15, 0.82], [-0.8, 0.82], [-0.66, 0.8], [-0.68, 0.97], [-1.15, 0.98]], 0.02); f.fill([[sg * 0.68, 0.55], [sg * 0.8, 0.55], [sg * 0.8, 0.65], [sg * 0.68, 0.65]], '#d8dde2', 0.1, 0.4, 0.045); }); plate(f, 0, 0.55);
    const B = canvases(2.3, D.H, col), b = painter(B, 2.3, D.H, -1.15); b.glass([[-0.66, 1.24], [0.66, 1.24], [0.58, 1.66], [-0.58, 1.66]], 0.05); b.fill([[-1.15, 0], [1.15, 0], [1.15, 0.62], [-1.15, 0.62]], PLAST, 0.72, 0, 0.02); b.seam([[-0.76, 0.64], [-0.76, 1.12], [0.76, 1.12], [0.76, 0.64]]); b.fill([[-0.13, 0.94], [0.13, 0.94], [0.13, 1.0], [-0.13, 1.0]], '#17191c', 0.5, 0, 0.02); [-1, 1].forEach((sg) => lamp(b, [[sg * 0.78, 0.72], [sg * 1.15, 0.72], [sg * 1.15, 1.08], [sg * 0.78, 1.08]], 0.02, 'r')); plate(b, 0, 0.55);
    const T0 = canvases(0.2, 0.2, col), ms = mat(K, 1), mf = mat(F, 1), mb = mat(B, 1), mt = mat(T0, 1);
    [g, cab].forEach((q) => G.add(new T.Mesh(q.side, ms), new T.Mesh(q.front, mf), new T.Mesh(q.top, mt), new T.Mesh(q.rear, mb)));
    // lona rígida del pick-up y barra
    const lid = new T.Mesh(new T.RoundedBoxGeometry(1.52, 0.05, 1.62, 4, 0.022), new T.MeshStandardMaterial({ color: 0x15171a, roughness: 0.55 })); lid.position.set(-1.83, 1.145, 0); G.add(lid);
    const bar = new T.Mesh(new T.TorusGeometry(0.74, 0.032, 12, 40, Math.PI), D.lip); bar.scale.y = 0.62; bar.rotation.y = Math.PI / 2; bar.position.set(-1.14, 1.12, 0); G.add(bar);
    [1, -1].forEach((sg) => { const e = new T.Mesh(new T.CapsuleGeometry(0.04, 1.85, 6, 14), D.lip); e.rotation.z = Math.PI / 2; e.position.set(0.12, 0.43, sg * 0.95); G.add(e); });
    decal(G, o.logo, 0.74, 0.86, 0.952, 0.52, 0); mirror(G, 1.05, 1.2, 0.9, new T.MeshPhysicalMaterial({ color: col, roughness: 0.3, clearcoat: 0.7 })); handle(G, 0.4, 0.99, 0.945, D.lip); handle(G, -0.52, 0.99, 0.945, D.lip);
    return finish(G, D, [[wF, R, A], [wR, R, A]]);
  }
  window.VEH = { van, pickup, wheel, curve, loft };
})();
