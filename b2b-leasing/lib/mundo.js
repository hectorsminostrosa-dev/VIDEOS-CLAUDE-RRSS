// B2B Rental · Leasing operativo. Todo depende solo del tiempo t (segundos del video).
(function () {
  const T = THREE, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), pg = (t, a, b) => clamp((t - a) / (b - a)), io = (x) => x * x * x * (x * (x * 6 - 15) + 10), eo = (x) => 1 - Math.pow(1 - x, 3), mix = (a, b, k) => a + (b - a) * k;
  const NAR = 0xdd471e, AMA = 0xffd21b, GRA = 0x262626;
  const CUT = [0, 5.72, 10.52, 13.98, 17.82], TOTAL = 29.6; // cortes, en las pausas de la voz
  function rng(s) { return () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let r = Math.imul(s ^ (s >>> 15), 1 | s); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }
  const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
  const ctex = (c, s = 1) => { const t = new T.CanvasTexture(c); if (s) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };

  /* ---------- logo vectorial, redibujado del oficial (anillo #DD471E, disco #5F5B5C) ---------- */
  function drawLogo(q, x, y, w, dark) {
    const s = w / 220, R = 35.5, cx = [37, 110, 183], cy = 37; q.save(); q.translate(x, y); q.scale(s, s);
    q.fillStyle = '#DD471E'; cx.forEach((c) => { q.beginPath(); q.arc(c, cy, R + 1.5, 0, 7); q.fill(); });
    q.fillStyle = dark || '#fff'; cx.forEach((c) => { q.beginPath(); q.arc(c, cy, R - 1, 0, 7); q.fill(); });
    cx.forEach((c, i) => { q.fillStyle = '#5F5B5C'; q.beginPath(); q.arc(c, cy, R - 3.4, 0, 7); q.fill(); q.strokeStyle = '#DD471E'; q.lineWidth = 0.9; q.beginPath(); q.arc(c, cy, R - 7, 0, 7); q.stroke();
      q.strokeStyle = '#fff'; for (let k = 0; k < 48; k++) { const a = k / 48 * Math.PI * 2, l = k % 4 ? 2.6 : 5; q.lineWidth = k % 4 ? 0.8 : 1.4; q.beginPath(); q.moveTo(c + Math.cos(a) * (R - 8.6), cy + Math.sin(a) * (R - 8.6)); q.lineTo(c + Math.cos(a) * (R - 8.6 - l), cy + Math.sin(a) * (R - 8.6 - l)); q.stroke(); }
      q.fillStyle = '#fff'; q.font = '800 37px Poppins'; q.textAlign = 'center'; q.textBaseline = 'alphabetic'; q.fillText('B2B'[i], c, cy + 13); });
    q.fillStyle = '#DD471E'; q.fillRect(117, 82, 4.6, 21); q.fillStyle = dark ? '#fff' : '#5F5B5C'; q.font = '700 23px Poppins'; q.textAlign = 'left'; q.fillText('RENTAL', 127, 101); q.restore();
  }
  window.drawLogo = drawLogo;

  let R, cam, S = {}, U = {}, A = {}; // render, cámara, escenas, actores, recursos
  const W = 1080, H = 1920;
  const shadow = (l, r, near = 1, far = 60) => { l.castShadow = true; l.shadow.mapSize.set(2048, 2048); Object.assign(l.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near, far }); l.shadow.normalBias = 0.035; l.shadow.bias = -0.0004; l.shadow.radius = 5; return l; };
  const std = (c, r = 0.7, m = 0, o = {}) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: m }, o));
  const mesh = (g, m, x = 0, y = 0, z = 0, sh = 1) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); if (sh) { o.castShadow = o.receiveShadow = true; } return o; };
  const rbox = (w, h, d, r = 0.03) => new T.RoundedBoxGeometry(w, h, d, 4, r);
  const glowTex = () => ctex(cv(128, 128, (q) => { const g = q.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.18, 'rgba(255,255,255,.55)'); g.addColorStop(0.5, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = g; q.fillRect(0, 0, 128, 128); }));
  function glow(c, s, o = 1) { const p = new T.Sprite(new T.SpriteMaterial({ map: A.glow, color: c, transparent: true, opacity: o, blending: T.AdditiveBlending, depthWrite: false })); p.scale.set(s, s, 1); return p; }

  function ground(size, rep, col = 0x9c8c7e, wet = 0.9) {
    const m = new T.MeshStandardMaterial({ map: A.aCol, normalMap: A.aNor, roughnessMap: A.aRou, color: col, roughness: wet }); m.normalScale.set(0.7, 0.7); m.envMapIntensity = 0.55;
    const g = new T.PlaneGeometry(size, size, 1, 1), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * size / rep, u.getY(i) * size / rep);
    const p = mesh(g, m); p.rotation.x = -Math.PI / 2; p.castShadow = false; return p;
  }
  // cordillera en capas, con bruma
  function andes(sc, dist, w) {
    [[1.0, 0x6f7688, 9], [0.78, 0x565c6d, 6.2], [0.62, 0x3f4350, 3.6]].forEach(([k, c, hh], j) => {
      const r = rng(31 + j * 7), n = 150, ph = Array.from({ length: 7 }, () => r() * 9), sh = new T.Shape(); sh.moveTo(-w / 2, -3);
      for (let i = 0; i <= n; i++) { const x = -w / 2 + w * i / n, u = x / w * 12; let y = 0; for (let o = 0; o < 6; o++) y += Math.abs(Math.sin(u * Math.pow(1.9, o) * 0.55 + ph[o])) / Math.pow(1.75, o); sh.lineTo(x, y * hh * 0.42 + 0.4); }
      sh.lineTo(w / 2, -3); const m = new T.Mesh(new T.ShapeGeometry(sh), new T.MeshBasicMaterial({ color: c, fog: false })); m.position.z = -dist * k; sc.add(m);
    });
  }
  function contact(v, k = 1) { const D = v.userData.D, g = new T.Group(), m = (o) => new T.MeshBasicMaterial({ map: A.blob, transparent: true, opacity: o * k, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); const b = new T.Mesh(new T.PlaneGeometry(D.L * 1.12, D.W * 1.42), m(0.88)); b.rotation.x = -Math.PI / 2; b.position.y = 0.012; g.add(b); [1.64, -1.5].forEach((x) => [1, -1].forEach((sg) => { const w = new T.Mesh(new T.PlaneGeometry(0.72, 0.5), m(0.9)); w.rotation.x = -Math.PI / 2; w.position.set(x, 0.016, sg * D.track); g.add(w); })); v.add(g); return v; }
  const FLEET = {};
  function veh(kind, col, open) { const k = kind + col + (open ? 'o' : ''); if (!FLEET[k]) FLEET[k] = VEH[kind]({ color: col, open, logo: A.logoClaro }); const src = FLEET[k], g = src.clone(true); const spin = []; let i = 0; const S0 = []; src.traverse((o) => S0.push(o)); const map = new Map(); g.traverse((o) => map.set(S0[i++], o)); src.userData.spin.forEach(([w, sg, r]) => spin.push([map.get(w), sg, r])); g.userData = { D: src.userData.D, roll(d) { spin.forEach(([w, sg, r]) => { w.rotation.z = -sg * d / r; }); } }; return contact(g); }
  function lights(v, on = 1) { const van = v.userData.D.H > 2.1, x = v.userData.D.L / 2 - (van ? 0.12 : 0.05), y = van ? 0.87 : 0.9; [1, -1].forEach((s) => { const g = glow(0xffe3b8, 0.75 * on, 0.55); g.position.set(x + 0.06, y, s * (van ? 0.7 : 0.72)); v.add(g); }); }

  /* ---------- 1. patio corporativo al atardecer ---------- */
  function facade(sc, z, w) {
    const rib = ctex(cv(64, 8, (q) => { for (let i = 0; i < 64; i++) { const v = 128 + 90 * Math.sin(i / 64 * Math.PI * 2); q.fillStyle = `rgb(${v},${v},${v})`; q.fillRect(i, 0, 1, 8); } }), 0); rib.wrapS = rib.wrapT = T.RepeatWrapping; rib.repeat.set(w / 0.34, 1);
    const wall = mesh(new T.PlaneGeometry(w, 8), std(0x3a3c41, 0.62, 0.35, { bumpMap: rib, bumpScale: 5 }), 0, 4, z); sc.add(wall);
    sc.add(mesh(rbox(w, 0.75, 0.3, 0.04), std(NAR, 0.5, 0.1), 0, 6.6, z + 0.12)); sc.add(mesh(rbox(w, 0.3, 0.6, 0.04), std(0x1d1e21, 0.6), 0, 8.05, z + 0.1));
    for (let i = -3; i <= 3; i++) { const x = i * 5.4; sc.add(mesh(rbox(3.9, 4.1, 0.24, 0.04), std(0x18191b, 0.7), x, 2.05, z + 0.05)); const lit = i % 2 === 0;
      const d = mesh(new T.PlaneGeometry(3.5, 3.8), lit ? new T.MeshBasicMaterial({ color: 0xffb468, map: A.dock }) : std(0x9a9da1, 0.5, 0.4, { bumpMap: A.slat, bumpScale: 4 }), x, 1.95, z + 0.19); sc.add(d);
      const lamp = mesh(rbox(0.5, 0.1, 0.28), new T.MeshBasicMaterial({ color: 0xffe0b0 }), x, 4.75, z + 0.32, 0); sc.add(lamp); const g = glow(0xffc27a, 2.1, 0.75); g.position.set(x, 4.7, z + 0.6); sc.add(g); if (lit) { const pl = new T.PointLight(0xffb066, 26, 11, 2); pl.position.set(x, 3.2, z + 2.2); sc.add(pl); } }
  }
  function yard() {
    const s = new T.Scene(); s.background = A.sky; s.environment = A.env; s.backgroundRotationY = 0; s.fog = new T.Fog(0x8b8287, 30, 150);
    const sun = shadow(new T.DirectionalLight(0xffb27a, 2.6), 15); sun.position.set(-16, 9, 13); sun.target.position.set(0, 0, -2); s.add(sun, sun.target); s.add(new T.HemisphereLight(0xb9b4bd, 0x4a3a2e, 0.55));
    s.add(ground(160, 3.2)); andes(s, 120, 260); facade(s, -9, 44);
    const line = std(0xe8b90f, 0.7); for (let i = -5; i <= 5; i++) { const l = mesh(new T.PlaneGeometry(0.12, 6.2), line, i * 2.75 + 1.37, 0.006, -1.4, 0); l.rotation.x = -Math.PI / 2; l.receiveShadow = true; s.add(l); }
    U.fleet = []; [['pickup', '#e9eaeb'], ['van', '#eceded'], ['pickup', '#8d9196'], ['van', '#eceded'], ['pickup', '#e9eaeb'], ['van', '#8d9196'], ['pickup', '#e9eaeb'], ['van', '#eceded']].forEach(([k, c], i) => { const v = veh(k, c); v.rotation.y = -Math.PI / 2; v.position.set((i - 3.5) * 2.75, 0, -1.6 - (k === 'van' ? 0 : 0.05)); lights(v); s.add(v); U.fleet.push(v); });
    U.lead = veh('van', '#eceded'); lights(U.lead, 1.2); s.add(U.lead);
    A.barrier && [-9.8, 11.4].forEach((x) => { const b = A.barrier.clone(true); b.position.set(x, 0, 3.4); b.rotation.y = 0.2; s.add(b); });
    S.a = s;
  }

  /* ---------- 2. en ruta: la flota se renueva ---------- */
  function road() {
    const s = new T.Scene(); s.background = A.sky; s.environment = A.env; s.fog = new T.Fog(0x94868a, 45, 210);
    const sun = shadow(new T.DirectionalLight(0xffb888, 2.9), 9); sun.position.set(-7, 6.5, 9); U.rsun = sun; s.add(sun, sun.target); s.add(new T.HemisphereLight(0xb9b4bd, 0x4a3a2e, 0.6));
    const mv = new T.Group(); U.mv = mv; s.add(mv); const land = ground(420, 9, 0x6e6152, 1); land.position.y = -0.06; s.add(land);
    const rg = new T.PlaneGeometry(420, 8.4), u = rg.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 420 / 3.4, u.getY(i) * 8.4 / 3.4); const rm = new T.MeshStandardMaterial({ map: A.aCol2, normalMap: A.aNor2, roughnessMap: A.aRou2, color: 0x8c8078, roughness: 0.9 }); U.rm = rm; const rd = mesh(rg, rm); rd.rotation.x = -Math.PI / 2; rd.castShadow = false; s.add(rd);
    [[-3.75, 0xf2f2ee], [3.75, 0xf2f2ee]].forEach(([z, c]) => { const l = mesh(new T.PlaneGeometry(420, 0.13), std(c, 0.7), 0, 0.008, z, 0); l.rotation.x = -Math.PI / 2; l.receiveShadow = true; s.add(l); });
    for (let i = -12; i < 26; i++) { const l = mesh(new T.PlaneGeometry(3.4, 0.14), std(0xf0bf14, 0.7), i * 9, 0.009, 0, 0); l.rotation.x = -Math.PI / 2; l.receiveShadow = true; mv.add(l); }
    const rail = std(0xa9adb2, 0.35, 0.85), r1 = mesh(rbox(420, 0.3, 0.07, 0.03), rail, 0, 0.62, -5.1); s.add(r1);
    const r = rng(5); for (let i = -14; i < 30; i++) { mv.add(mesh(rbox(0.12, 0.72, 0.12, 0.02), rail, i * 9, 0.36, -5.17)); if (i % 3 === 0) { const x = i * 9 + 3, p = mesh(new T.CylinderGeometry(0.07, 0.11, 8.4, 14), std(0x3b3e43, 0.5, 0.5), x, 4.2, -6.6); mv.add(p); const arm = mesh(rbox(0.12, 0.09, 2, 0.03), std(0x3b3e43, 0.5, 0.5), x, 8.3, -5.7); mv.add(arm); const lm = mesh(rbox(0.34, 0.08, 0.7, 0.03), new T.MeshBasicMaterial({ color: 0xffdca8 }), x, 8.24, -4.95, 0); mv.add(lm); const g = glow(0xffc27a, 2.4, 0.8); g.position.set(x, 8.15, -4.9); mv.add(g); }
      for (let k = 0; k < 3; k++) { const b = mesh(new T.IcosahedronGeometry(0.35 + r() * 0.5, 3), std(new T.Color().setHSL(0.13 + r() * 0.07, 0.24, 0.17 + r() * 0.07), 1), i * 9 + r() * 9, 0.15, -8 - r() * 18); b.scale.y = 0.55; mv.add(b); } }
    const far = new T.Group(); U.far = far; andes(far, 170, 420); s.add(far);
    // galpones y luces de ciudad a media distancia
    for (let i = 0; i < 46; i++) { const w = 4 + r() * 11, h = 2 + r() * 6, b = mesh(new T.BoxGeometry(w, h, 6), std(new T.Color(0x35373d).multiplyScalar(0.7 + r() * 0.7), 0.9), -150 + i * 9 + r() * 5, h / 2, -52 - r() * 30, 0); far.add(b); for (let k = 0; k < 3; k++) { const g = glow(r() < 0.8 ? 0xffc987 : 0xffffff, 0.9 + r() * 1.1, 0.75); g.position.set(b.position.x + (r() - 0.5) * w, 0.8 + r() * h, b.position.z + 4); far.add(g); } }
    // camioneta vieja y nueva: un plano de corte recorre el vehículo
    U.pOld = new T.Plane(new T.Vector3(1, 0, 0), 0); U.pNew = new T.Plane(new T.Vector3(-1, 0, 0), 0);
    const mk = (c, pl, dull) => { const v = VEH.pickup({ color: c, logo: dull ? null : A.logoClaro }); v.traverse((o) => { if (o.isMesh) { o.material.clippingPlanes = [pl]; o.material.clipShadows = false; if (dull && o.material.clearcoat != null) { o.material.clearcoat = 0; o.material.envMapIntensity = 0.35; o.material.emissiveIntensity = 0.12; } } }); return v; };
    U.truck = new T.Group(); U.old = mk('#666a6c', U.pOld, 1); U.neu = mk('#eceded', U.pNew, 0); U.truck.add(U.old, U.neu); U.truck.userData.D = U.neu.userData.D; contact(U.truck); s.add(U.truck);
    U.scan = new T.Group(); const sm = new T.MeshBasicMaterial({ color: AMA, transparent: true, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending, map: A.scan }); const sp = new T.Mesh(new T.PlaneGeometry(3.4, 2.5), sm); sp.rotation.y = Math.PI / 2; sp.position.y = 1.15; U.scan.add(sp); s.add(U.scan); U.scanM = sm;
    U.beam = [1, -1].map((z) => { const g = glow(0xffe3b8, 1.0, 0.7); g.position.set(2.72, 0.9, z * 0.72); U.truck.add(g); return g; });
    const v2 = veh('van', '#eceded'); lights(v2); U.van2 = v2; s.add(v2);
    S.b = s;
  }

  /* ---------- 3. cabina: el ejecutivo revisa la tablet ---------- */
  function cabin() {
    const s = new T.Scene(); s.background = A.sky; s.environment = A.env; s.fog = new T.Fog(0x8b8287, 30, 130);
    const sun = shadow(new T.DirectionalLight(0xffb27a, 2.3), 3.2, 0.5, 20); sun.position.set(-3.6, 4.4, 4.2); s.add(sun); s.add(new T.HemisphereLight(0x9fb2d6, 0x40352c, 0.75));
    const g2 = ground(120, 3); g2.position.y = -0.85; s.add(g2); const city = new T.Group(); andes(city, 90, 220); city.position.y = -0.9; s.add(city); const r = rng(12); for (let i = 0; i < 60; i++) { const g = glow([0xffc27a, 0xffd21b, 0xffffff, 0xff8a5a][Math.floor(r() * 4)], 1 + r() * 1.6, 0.55); g.position.set(-32 + r() * 64, -0.2 + r() * 3.6, -34 - r() * 20); s.add(g); }
    [-7, 6.5].forEach((x, i) => { const v = veh(i ? 'pickup' : 'van', '#eceded'); v.position.set(x, -0.85, -13 - i * 2); v.rotation.y = i ? 0.5 : -0.35 + Math.PI; s.add(v); });
    const soft = std(0x26272a, 0.82), soft2 = std(0x33353a, 0.7), G = new T.Group(); s.add(G);
    // tablero: superficie curva
    const pr = [[-0.42, 0.3], [-0.5, 0.5], [-0.46, 0.66], [-0.36, 0.72], [-0.1, 0.75], [0.35, 0.72], [0.6, 0.66]], sh = new T.Shape(); new T.SplineCurve(pr.map((p) => new T.Vector2(p[0], p[1]))).getPoints(90).forEach((p, i) => (i ? sh.lineTo(p.x, p.y) : sh.moveTo(p.x, p.y))); sh.lineTo(0.6, 0.0); sh.lineTo(-0.3, 0.0);
    const dash = mesh(new T.ExtrudeGeometry(sh, { depth: 1.9, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 5 }), soft); dash.rotation.y = -Math.PI / 2; dash.rotation.order = 'YXZ'; dash.position.set(0.95, 0, -1.25); dash.scale.x = -1; dash.material.side = T.DoubleSide; G.add(dash);
    const wheel = new T.Group(); wheel.add(mesh(new T.TorusGeometry(0.19, 0.017, 16, 60), std(0x17181a, 0.6))); wheel.add(mesh(rbox(0.13, 0.1, 0.045, 0.02), soft2)); [0, Math.PI, -Math.PI / 2].forEach((a) => { const b = mesh(rbox(0.14, 0.035, 0.022, 0.01), std(0x8a8d91, 0.35, 0.8), Math.cos(a) * 0.11, Math.sin(a) * 0.11, 0); b.rotation.z = a; wheel.add(b); }); wheel.position.set(-0.36, 0.7, -0.66); wheel.rotation.x = -0.42; G.add(wheel);
    const cl = mesh(new T.PlaneGeometry(0.34, 0.13), new T.MeshBasicMaterial({ map: A.cluster }), -0.36, 0.86, -0.96, 0); cl.rotation.x = -0.3; G.add(cl); const hood = mesh(rbox(0.44, 0.04, 0.22, 0.02), soft, -0.36, 0.945, -0.95); G.add(hood);
    const scr = mesh(rbox(0.32, 0.19, 0.02, 0.012), std(0x090a0b, 0.12), 0.13, 0.86, -0.86); scr.rotation.x = -0.18; G.add(scr); const nav = mesh(new T.PlaneGeometry(0.29, 0.165), new T.MeshBasicMaterial({ map: A.nav }), 0.13, 0.862, -0.848, 0); nav.rotation.x = -0.18; G.add(nav); [0.0, 0.26].forEach((x) => G.add(mesh(rbox(0.1, 0.05, 0.03, 0.012), std(0x111214, 0.5), x, 0.71, -0.83)));
    // marco del parabrisas, techo, puerta y asiento
    [[-0.98, 0.34], [0.98, -0.34]].forEach(([x, a]) => { const p = mesh(rbox(0.09, 1.25, 0.12, 0.04), soft2, x * 0.96, 1.28, -0.92); p.rotation.x = -0.6; G.add(p); }); G.add(mesh(rbox(2.0, 0.12, 0.5, 0.05), soft2, 0, 1.76, -0.45)); const mir = mesh(rbox(0.26, 0.08, 0.04, 0.03), std(0x101113, 0.35), 0.02, 1.58, -0.72); G.add(mir);
    const door = mesh(rbox(0.12, 0.62, 1.5, 0.05), soft, -0.93, 0.55, -0.1); G.add(door); G.add(mesh(rbox(0.08, 0.05, 0.6, 0.02), std(0x4a4d52, 0.5), -0.84, 0.76, -0.15));
    const seat = std(0x2d2f33, 0.85); G.add(mesh(rbox(0.52, 0.16, 0.54, 0.07), seat, -0.36, 0.36, 0.12)); const back = mesh(rbox(0.5, 0.68, 0.16, 0.07), seat, -0.36, 0.74, 0.44); back.rotation.x = 0.16; G.add(back);
    G.add(mesh(rbox(2.0, 0.08, 2.4, 0.03), std(0x1b1c1e, 0.95), 0, 0.02, -0.2)); G.add(mesh(rbox(0.26, 0.42, 1.0, 0.06), soft2, 0.08, 0.26, -0.28)); const lev = mesh(new T.CapsuleGeometry(0.024, 0.1, 6, 14), std(0x9a9da1, 0.3, 0.8), 0.08, 0.55, -0.42); G.add(lev); G.add(mesh(rbox(0.52, 0.16, 0.54, 0.07), seat, 0.62, 0.36, 0.0));
    // persona de Mesh2Motion (CC0), animación «Sitting Writing»
    const p = A.person, m = p.scene; m.traverse((o) => { if (o.isSkinnedMesh) { o.frustumCulled = false; o.castShadow = o.receiveShadow = true; { const src = o.geometry, gg = new T.BufferGeometry(), de = (a, C, k, nz) => { const v = new C(a.count * k); for (let i = 0; i < a.count; i++) for (let j = 0; j < k; j++) v[i * k + j] = a[['getX', 'getY', 'getZ', 'getW'][j]](i); return new T.BufferAttribute(v, k); }; gg.setAttribute('position', de(src.attributes.position, Float32Array, 3)); gg.setAttribute('skinIndex', de(src.attributes.skinIndex, Uint16Array, 4)); gg.setAttribute('skinWeight', de(src.attributes.skinWeight, Float32Array, 4)); if (src.index) gg.setIndex(src.index); const mg = T.BGU.mergeVertices(gg, 1e-4); mg.computeVertexNormals(); o.geometry = mg; } const g = o.geometry, n = g.attributes.position.count, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, col = new Float32Array(n * 3), c = new T.Color(), names = o.skeleton.bones.map((b) => b.name.toLowerCase());
      U.bones = o.skeleton.bones; for (let i = 0; i < n; i++) { let b = 0, w = -1; for (let k = 0; k < 4; k++) { const G4 = ['getX', 'getY', 'getZ', 'getW'][k], v = sw[G4](i); if (v > w) { w = v; b = si[G4](i); } } const nm = names[b]; const z = g.attributes.position.getZ(i), y = g.attributes.position.getY(i);
        if (/thumb|index|middle|ring|pinky|hand/.test(nm)) c.set(0xb98263); else if (/head|neck/.test(nm)) c.set(/head/.test(nm) ? 0x2a1d16 : 0xb98263); else if (/thigh|calf|leg|foot|ball|toe|pelvis|hip/.test(nm)) c.set(0x23262c); else c.set(0x39424f); col.set([c.r, c.g, c.b], i * 3); }
      g.setAttribute('color', new T.BufferAttribute(col, 3)); o.material = std(0xffffff, 0.75, 0, { vertexColors: true }); } });
    m.scale.setScalar(1); m.rotation.y = Math.PI; m.position.set(-0.36, -0.08, 0.2); G.add(m); U.mix = new T.AnimationMixer(m); U.act = U.mix.clipAction(A.writing.animations[0]); U.act.play(); U.actD = A.writing.animations[0].duration;
    // tablet
    const tb = new T.Group(); tb.add(mesh(rbox(0.25, 0.345, 0.011, 0.005), std(0x17181a, 0.35, 0.6))); U.tabC = cv(800, 1120, () => {}); U.tabT = ctex(U.tabC); const sm = mesh(new T.PlaneGeometry(0.234, 0.3276), new T.MeshBasicMaterial({ map: U.tabT, toneMapped: false }), 0, 0, 0.0062, 0); tb.add(sm); U.tab = tb; G.add(tb); const tl = new T.PointLight(0xfff0dd, 0.35, 1.4, 2); tl.position.z = 0.25; tb.add(tl);
    S.c = s; U.cab = G;
  }
  function tablet(t) {
    const q = U.tabC.getContext('2d'), w = 800, h = 1120; q.fillStyle = '#F4F4F4'; q.fillRect(0, 0, w, h); q.fillStyle = '#262626'; q.fillRect(0, 0, w, 150); drawLogo(q, 40, 24, 205, '#262626'); q.fillStyle = '#FFD21B'; q.fillRect(0, 150, w, 8);
    q.textBaseline = 'alphabetic'; q.textAlign = 'left'; q.fillStyle = '#262626'; q.font = '800 60px Poppins'; q.fillText('LEASING', 50, 250); q.fillText('OPERATIVO', 50, 316);
    q.fillStyle = '#5F5B5C'; q.font = '600 38px Poppins'; q.fillText('Renta deducible como gasto', 50, 392);
    const k = io(pg(t, 11.15, 12.15)), cx = 400, cy = 690, r = 218; q.lineWidth = 62; q.strokeStyle = '#F6CDBB'; q.beginPath(); q.arc(cx, cy, r, 0, 7); q.stroke(); q.strokeStyle = '#DD471E'; q.lineCap = 'round'; q.beginPath(); q.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.max(0.0001, k) * Math.PI * 2); if (k > 0.004) q.stroke(); q.fillStyle = '#262626'; q.textAlign = 'center'; q.font = '800 138px Poppins'; q.fillText(Math.round(k * 100) + '%', cx, cy + 48);
    ['Vehículo renovado', 'Mantención incluida'].forEach((s, i) => { const y = 1000 + i * 66, a = pg(t, 12.3 + i * 0.35, 12.6 + i * 0.35); q.globalAlpha = 0.25 + 0.75 * a; q.textAlign = 'left'; q.strokeStyle = '#DD471E'; q.lineWidth = 9; q.beginPath(); q.moveTo(130, y - 14); q.lineTo(144, y + 1); q.lineTo(170, y - 30); q.stroke(); q.fillStyle = '#262626'; q.font = '600 40px Poppins'; q.fillText(s, 200, y); q.globalAlpha = 1; });
    U.tabT.needsUpdate = true;
  }

  /* ---------- 4. carga ordenada: el operario camina con Kimodo ---------- */
  function load() {
    const s = new T.Scene(); s.background = A.sky; s.environment = A.env; s.fog = new T.Fog(0x8b8287, 30, 150);
    const sun = shadow(new T.DirectionalLight(0xffb27a, 2.5), 7); sun.position.set(-8, 7, 8); s.add(sun); s.add(new T.HemisphereLight(0xb9b4bd, 0x4a3a2e, 0.6)); s.add(ground(120, 3.2)); facade(s, -8.5, 44); andes(s, 110, 240);
    const v = veh('van', '#eceded', 1); v.rotation.y = 0.5; v.position.set(1.45, 0, -2.3); s.add(v); U.lv = v; const il = new T.PointLight(0xfff0d8, 7, 4.5, 2); il.position.set(-1.6, 1.7, 0); v.add(il);
    const put = (x, y, z, r2, k = 1) => { const b = A.box.clone(true); b.position.set(x, y, z); b.rotation.y = r2; b.scale.multiplyScalar(k); return b; }; const B = A.boxS;
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) { if (i === 0 && j > 0) continue; if (i === 0 && k === 1) continue; v.add(put(-1.95 + i * 0.62, 0.62 + j * (B.y + 0.004), -0.5 + k * 0.5, Math.PI / 2 * ((i + j + k) % 2 ? 0 : 2), 1)); }
    const st = new T.Group(); [[0, 0, 0], [0.62, 0, 0.05], [0.3, 1, 0.02]].forEach(([x, y, z], i) => st.add(put(x, y * (B.y + 0.003), z, i * 0.12))); st.position.set(-2.55, 0, -3.1); s.add(st); if (A.truck) { const h = A.truck.clone(true); h.position.set(-3.5, 0, -2.9); h.rotation.y = 0.9; s.add(h); }
    // operario
    const O = A.op, g = new T.BufferGeometry(); U.opP = new Float32Array(O.nv * 3); g.setAttribute('position', new T.BufferAttribute(U.opP, 3)); g.setIndex(new T.BufferAttribute(O.F, 1)); const col = new Float32Array(O.nv * 3), C = { 0: 0xb98263, 1: NAR, 2: 0x3c434d, 3: 0x2a303a, 4: 0x4b382a, 5: 0x2b2c2f }, c = new T.Color();
    const bn = new T.BufferGeometry(); bn.setAttribute('position', new T.BufferAttribute(O.V.slice(), 3)); bn.setIndex(new T.BufferAttribute(O.F, 1)); bn.computeVertexNormals(); const N = bn.attributes.normal.array, inf = [0, 0.024, 0.017, 0.019, 0.016, 0.004];
    for (let i = 0; i < O.nv; i++) { const k = O.cls[i], y = O.V[i * 3 + 1]; c.set(C[k]); if (k === 1 && ((y > 1.06 && y < 1.115) || (y > 1.2 && y < 1.255))) c.set(0xf2ead0); col.set([c.r, c.g, c.b], i * 3); for (let a = 0; a < 3; a++) O.V[i * 3 + a] += N[i * 3 + a] * inf[k]; }
    g.setAttribute('color', new T.BufferAttribute(col, 3)); U.op = new T.Group(); const om = mesh(g, std(0xffffff, 0.8, 0, { vertexColors: true })); om.frustumCulled = false; U.op.add(om); U.opM = om;
    U.helm = new T.Group(); const hm = new T.MeshPhysicalMaterial({ color: AMA, roughness: 0.35, clearcoat: 0.5 }); const dome = mesh(new T.SphereGeometry(0.133, 36, 20, 0, 6.2832, 0, Math.PI * 0.5), hm); dome.scale.set(0.96, 1.12, 1.16); U.helm.add(dome); const brim = mesh(new T.CylinderGeometry(0.15, 0.156, 0.012, 40), hm, 0, 0, 0.018); brim.scale.set(0.86, 1, 1.1); U.helm.add(brim);  U.helm.matrixAutoUpdate = false; U.op.add(U.helm);
    U.carry = put(0, 0, 0, 0, 1); U.op.add(U.carry); s.add(U.op);
    S.d = s;
  }
  function operator(t) { // t en segundos de la caminata
    const O = A.op, f = clamp(t * O.fps, 0, O.frames - 1.001), i0 = Math.floor(f), k = f - i0, M = U.Mt || (U.Mt = new Float32Array(O.huesos * 12)), a = i0 * O.huesos * 12, n = O.huesos * 12; for (let i = 0; i < n; i++) M[i] = O.M[a + i] * (1 - k) + O.M[a + n + i] * k;
    const P = U.opP, V = O.V, Wt = O.W, I = O.I; for (let i = 0; i < O.nv; i++) { const x = V[i * 3], y = V[i * 3 + 1], z = V[i * 3 + 2]; let X = 0, Y = 0, Z = 0; for (let j = 0; j < 4; j++) { const w = Wt[i * 4 + j]; if (w < 0.004) continue; const b = I[i * 4 + j] * 12; X += w * (M[b] * x + M[b + 1] * y + M[b + 2] * z + M[b + 3]); Y += w * (M[b + 4] * x + M[b + 5] * y + M[b + 6] * z + M[b + 7]); Z += w * (M[b + 8] * x + M[b + 9] * y + M[b + 10] * z + M[b + 11]); } P[i * 3] = X; P[i * 3 + 1] = Y; P[i * 3 + 2] = Z; }
    const g = U.opM.geometry; g.attributes.position.needsUpdate = true; g.computeVertexNormals(); const h = O.cabeza * 12; U.helm.matrix.set(M[h], M[h + 1], M[h + 2], M[h + 3], M[h + 4], M[h + 5], M[h + 6], M[h + 7], M[h + 8], M[h + 9], M[h + 10], M[h + 11], 0, 0, 0, 1).multiply(new T.Matrix4().makeTranslation(0, 1.628, 0.02)); 
    const c = i0 * 3, B = O.caja; U.carry.position.set(mix(B[c], B[c + 3], k), mix(B[c + 1], B[c + 4], k) - A.boxS.y / 2, mix(B[c + 2], B[c + 5], k)); U.zw = U.carry.position.z;
  }

  /* ---------- 5. estudio grafito para el cierre ---------- */
  function studio() {
    const s = new T.Scene(); s.background = new T.Color(0x1b1b1b); s.environment = A.envS; s.fog = new T.Fog(0x1b1b1b, 16, 34);
    const fl = ground(80, 3.4, 0x34343a, 0.5); fl.material = new T.MeshStandardMaterial({ map: A.cCol, normalMap: A.cNor, color: 0x4a4a4e, roughness: 0.42, envMapIntensity: 0.25 }); s.add(fl);
    const k = shadow(new T.SpotLight(0xfff1e0, 420, 40, 0.62, 0.8, 2), 10); k.position.set(-5, 10, 8); k.target.position.set(0, 0, 0); s.add(k, k.target); const rim = new T.SpotLight(0xff7a45, 300, 40, 0.7, 0.9, 2); rim.position.set(9, 5, -8); s.add(rim, rim.target); const rim2 = new T.SpotLight(0xffc940, 160, 40, 0.7, 0.9, 2); rim2.position.set(-9, 4, -7); s.add(rim2, rim2.target); U.keyL = k;
    U.st = [['van', '#eceded', 0, 0.3], ['pickup', '#eceded', -2.75, -0.9], ['pickup', '#8d9196', 2.75, -0.9], ['van', '#8d9196', -5.3, -2.4], ['van', '#eceded', 5.3, -2.4]].map(([kd, c, x, z], i) => { const v = veh(kd, c); lights(v); v.rotation.y = -Math.PI / 2; s.add(v); return { v, x, z, i }; });
    { const h1 = glow(NAR, 20, 0.5); h1.position.set(0, 2.2, -11); s.add(h1); const h2 = glow(0xffb03a, 8, 0.3); h2.position.set(0, 1.0, -9); s.add(h2); U.halo = [h1, h2]; }
    U.bar = [].map((i) => { const b = mesh(rbox(0.09, 0.05, 11, 0.02), new T.MeshBasicMaterial({ color: 0xfff3e2 }), i * 3.6, 5.4, -4, 0); s.add(b); return b; });
    S.e = s;
  }

  async function init(canvas) {
    await Promise.all(['400', '600', '700', '800'].map((w) => document.fonts.load(w + ' 40px Poppins')));
    R = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true }); R.setPixelRatio(1); R.setSize(+(new URLSearchParams(location.search).get('w') || 1080), +(new URLSearchParams(location.search).get('w') || 1080) * 16 / 9, false);
    R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.ACESFilmicToneMapping; R.localClippingEnabled = true; cam = new T.PerspectiveCamera(40, W / H, 0.05, 500);
    const hd = (u) => new T.RGBELoader().loadAsync('assets/hdri/' + u), tl = new T.TextureLoader(), tx = async (n, s, rep) => { const t = await tl.loadAsync('assets/tex/' + n); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (s) t.colorSpace = T.SRGBColorSpace; return t; }, gl = new T.GLTFLoader().setMeshoptDecoder(T.MeshoptDecoder);
    const [sky, stu, a1, a2, a3, c1, c2, box, bar, truck, person, writing, oj, ob] = await Promise.all([hd('industrial_sunset_puresky.hdr'), hd('studio_small_09.hdr'), tx('asphalt_02_col.jpg', 1), tx('asphalt_02_nor.jpg'), tx('asphalt_02_rou.jpg'), tx('concrete_floor_worn_001_col.jpg', 1), tx('concrete_floor_worn_001_nor.jpg'), gl.loadAsync('assets/modelos/cardboard_box_01/cardboard_box_01.gltf'), gl.loadAsync('assets/modelos/concrete_road_barrier/concrete_road_barrier.gltf'), gl.loadAsync('assets/modelos/hand_truck/hand_truck.gltf'), gl.loadAsync('assets/modelos/persona.glb'), gl.loadAsync('assets/modelos/sitting-writing.glb'), fetch('assets/modelos/operario.json').then((r) => r.json()), fetch('assets/modelos/operario.bin').then((r) => r.arrayBuffer())]);
    const pm = new T.PMREMGenerator(R); [sky, stu].forEach((h) => (h.mapping = T.EquirectangularReflectionMapping)); A.sky = sky; A.env = pm.fromEquirectangular(sky).texture; A.envS = pm.fromEquirectangular(stu).texture;
    Object.assign(A, { aCol: a1, aNor: a2, aRou: a3, cCol: c1, cNor: c2, person, writing }); [['aCol2', a1], ['aNor2', a2], ['aRou2', a3]].forEach(([k, t]) => { A[k] = t.clone(); A[k].needsUpdate = true; });
    const prep = (g) => { const o = g.scene; o.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return o; }; A.box = new T.Group(); { const b = prep(box), bb = new T.Box3().setFromObject(b), sz = bb.getSize(new T.Vector3()), k = 0.46 / Math.max(sz.x, sz.z); b.scale.setScalar(k); b.position.set(-(bb.min.x + bb.max.x) / 2 * k, -bb.min.y * k, -(bb.min.z + bb.max.z) / 2 * k); A.box.add(b); A.boxS = sz.multiplyScalar(k); } A.barrier = prep(bar); A.truck = prep(truck);
    let o = 0; const take = (C, n) => { const v = new C(ob.slice(o, o + n * C.BYTES_PER_ELEMENT)); o += n * C.BYTES_PER_ELEMENT; return v; }; A.op = Object.assign(oj, { V: take(Float32Array, oj.nv * 3), W: take(Float32Array, oj.nv * 4), I: take(Uint8Array, oj.nv * 4), cls: take(Uint8Array, oj.nv), F: take(Uint16Array, oj.nf * 3), M: take(Float32Array, oj.frames * 77 * 12), caja: take(Float32Array, oj.frames * 3) });
    A.glow = glowTex(); A.blob = ctex(cv(256, 256, (q) => { const im = q.createImageData(256, 256); for (let i = 0; i < 65536; i++) { const x = Math.abs((i % 256) / 127.5 - 1), y = Math.abs(Math.floor(i / 256) / 127.5 - 1), d = Math.pow(Math.pow(x, 4) + Math.pow(y, 4), 0.25), k = clamp((1 - d) / 0.42); im.data[i * 4 + 3] = 255 * k * k * (3 - 2 * k); } q.putImageData(im, 0, 0); })); const lg = (d) => ctex(cv(880, 440, (q) => drawLogo(q, 4, 4, 872, d))); A.logoClaro = lg(''); A.logoOsc = lg('#262626');
    A.slat = ctex(cv(8, 256, (q) => { for (let i = 0; i < 256; i++) { const v = 90 + 120 * Math.abs(Math.sin(i / 256 * Math.PI * 14)); q.fillStyle = `rgb(${v},${v},${v})`; q.fillRect(0, i, 8, 1); } }), 0);
    A.dock = ctex(cv(256, 280, (q) => { const g = q.createLinearGradient(0, 0, 0, 280); g.addColorStop(0, '#fff'); g.addColorStop(1, '#8a5a30'); q.fillStyle = g; q.fillRect(0, 0, 256, 280); q.filter = 'blur(3px)'; const r = rng(4); for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { q.fillStyle = `rgba(${128 + r() * 50},${84 + r() * 34},46,.8)`; q.fillRect(8 + i * 50, 262 - j * 44 - r() * 6, 44, 38); } }));
    A.scan = ctex(cv(64, 256, (q) => { const g = q.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.2, 'rgba(255,255,255,.55)'); g.addColorStop(0.9, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,1)'); q.fillStyle = g; q.fillRect(0, 0, 64, 256); q.globalCompositeOperation = 'destination-in'; const h = q.createLinearGradient(0, 0, 64, 0); h.addColorStop(0, 'rgba(0,0,0,0)'); h.addColorStop(0.3, '#000'); h.addColorStop(0.7, '#000'); h.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = h; q.fillRect(0, 0, 64, 256); }));
    A.cluster = ctex(cv(512, 196, (q) => { q.fillStyle = '#08090a'; q.fillRect(0, 0, 512, 196); [130, 382].forEach((x) => { q.strokeStyle = '#e9e9e9'; q.lineWidth = 5; q.beginPath(); q.arc(x, 104, 72, 2.4, 7.0); q.stroke(); q.strokeStyle = '#DD471E'; q.lineWidth = 6; q.beginPath(); q.moveTo(x, 104); q.lineTo(x - 44, 138); q.stroke(); }); }));
    A.nav = ctex(cv(580, 330, (q) => { q.fillStyle = '#1d2026'; q.fillRect(0, 0, 580, 330); q.strokeStyle = '#3a3f48'; q.lineWidth = 12; for (let i = 0; i < 7; i++) { q.beginPath(); q.moveTo(i * 100 - 20, 0); q.lineTo(i * 100 + 50, 330); q.stroke(); q.beginPath(); q.moveTo(0, i * 64); q.lineTo(580, i * 64 + 26); q.stroke(); } q.strokeStyle = '#FFD21B'; q.lineWidth = 14; q.lineJoin = 'round'; q.beginPath(); q.moveTo(70, 330); q.lineTo(40, 210); q.lineTo(260, 220); q.lineTo(230, 90); q.lineTo(470, 102); q.stroke(); q.fillStyle = '#DD471E'; q.beginPath(); q.arc(470, 102, 20, 0, 7); q.fill(); }));
    yard(); road(); cabin(); load(); studio();
  }
  const look = (p, q, fov) => { cam.position.set(p[0], p[1], p[2]); cam.fov = fov; cam.updateProjectionMatrix(); cam.lookAt(q[0], q[1], q[2]); };
  const v3 = (a, b, k) => a.map((x, i) => mix(x, b[i], k));
  function draw(t) {
    t = clamp(t, 0, TOTAL); let i = CUT.length - 1; while (t < CUT[i]) i--; const u = t - CUT[i];
    if (i === 0) { R.toneMappingExposure = 0.62; const k = u / 5.72, e = mix(k, io(k), 0.35); look(v3([-6.4, 1.15, 10.2], [-2.2, 1.55, 11.4], e), v3([-1.9, 0.72, -1.6], [0.6, 0.85, -1.6], e), 47); const d = -15 + 9.2 * eo(clamp(u / 4.6)); U.lead.position.set(mix(9.5, 1.7, eo(clamp(u / 4.6))), 0, 4.0); U.lead.rotation.y = Math.PI + 0.0; U.lead.userData.roll(-U.lead.position.x + d * 0); R.render(S.a, cam); }
    else if (i === 1) { R.toneMappingExposure = 0.66; const sp = 17, d = u * sp; U.mv.position.x = -(d % 27); U.far.position.x = -d * 0.12; [A.aCol2, A.aNor2, A.aRou2].forEach((x) => (x.offset.x = (d / 3.4) % 1)); const bob = 0.006 * Math.sin(t * 17) + 0.004 * Math.sin(t * 27 + 1); U.truck.position.set(0.2 * Math.sin(u * 0.8), bob, 1.85); U.old.userData.roll(d); U.neu.userData.roll(d);
      const w = io(pg(t, 7.75, 9.05)), px = U.truck.position.x + mix(3.0, -3.0, w); U.pOld.set(new T.Vector3(-1, 0, 0), px); U.pNew.set(new T.Vector3(1, 0, 0), -px); U.scan.position.set(px, 0, 1.85); U.scanM.opacity = 0.42 * Math.min(1, pg(t, 7.72, 7.95), 1 - pg(t, 8.9, 9.1)); U.scan.visible = U.scanM.opacity > 0.001; U.beam.forEach((b) => (b.material.opacity = 0.75 * pg(t, 7.9, 8.3)));
      U.van2.position.set(-11.5 + u * 0.75, 0.004 * Math.sin(t * 21), 1.7); U.van2.userData.roll(d); const k = u / 4.8; look(v3([9.4, 0.95, 5.9], [10.6, 1.7, 3.6], io(k) * 0.6 + k * 0.4), v3([0.0, 1.0, 1.7], [-0.6, 0.95, 1.6], k), 40); R.render(S.b, cam); }
    else if (i === 2) { R.toneMappingExposure = 1.12; U.mix.setTime((0.4 + u * 0.55) % U.actD); const k = u / 3.46, e = io(k) * 0.5 + k * 0.5; tablet(t); U.cab.updateMatrixWorld(true); const H2 = U.tabPos || [-0.40, 0.735, -0.335]; U.tab.position.set(H2[0], H2[1] + 0.003 * Math.sin(t * 1.7), H2[2]); U.tab.rotation.set(-0.86 + 0.01 * Math.sin(t * 1.3), 0.1, 0.03); look(v3([0.12, 1.42, 0.3], [-0.08, 1.33, 0.16], e), v3([-0.38, 0.8, -0.5], [-0.42, 0.735, -0.38], e), 50); R.render(S.c, cam); }
    else if (i === 3) { R.toneMappingExposure = 0.66; operator(0.35 + u * 0.93); const a = 0.5 + Math.PI / 2, dir = new T.Vector3(Math.sin(a), 0, Math.cos(a)); U.op.rotation.y = a; const end = new T.Vector3(-1.72, 0, -0.52), z1 = 3.2; U.op.position.copy(end).addScaledVector(dir, -z1); const k = u / 3.84; look(v3([-5.2, 1.5, 5.6], [-4.7, 1.62, 4.5], io(k) * 0.5 + k * 0.5), v3([-1.55, 1.02, -0.9], [-0.9, 1.08, -1.2], k), 44); R.render(S.d, cam); }
    else { const k = eo(pg(t, 17.82, 21.2)), z = io(pg(t, 22.2, 23.6)); R.toneMappingExposure = mix(0.95, 0.72, z) * (0.35 + 0.65 * pg(t, 17.82, 18.5)); U.st.forEach(({ v, x, z: zz, i: n }) => { const a = eo(pg(t, 17.6 + n * 0.12, 19.6 + n * 0.16)), zi = zz - (1 - a) * 9; v.position.set(x, 0, zi); v.userData.roll(zi); }); U.bar.forEach((b, n) => { b.material.color.setHex(0xfff3e2).multiplyScalar(0.15 + 0.85 * pg(t, 17.9 + n * 0.22, 18.3 + n * 0.22)); }); const p = v3([1.9, 1.5, 9.4], [0.4, 2.0, 11.6], k); const dr = (t - 21) * 0.045; look([p[0] - dr, p[1] + z * 0.35, p[2] + z * 0.9], [0, mix(1.6, 1.72, z), -0.6], 46); U.halo.forEach((h, n) => (h.material.opacity = [0.5, 0.3][n] * pg(t, 18, 19.6))); R.render(S.e, cam); }
  }
  // compone en un lienzo 2D; en la ruta promedia varias muestras del obturador
  let out2, big;
  async function start(cv2d) { big = document.createElement('canvas'); await init(big); out2 = cv2d.getContext('2d'); }
  function frame(t) { const n = t >= CUT[1] && t < CUT[2] ? 4 : 1, sh = 0.9 / 60; for (let i = 0; i < n; i++) { draw(clamp(t + i * sh / n, 0, n > 1 ? CUT[2] - 1e-4 : TOTAL)); out2.globalAlpha = 1 / (i + 1); out2.drawImage(big, 0, 0, W, H); } out2.globalAlpha = 1; }
  window.MUNDO = { init, draw, start, frame, CUT, TOTAL, U, S, io, eo, pg, clamp, mix };
})();
