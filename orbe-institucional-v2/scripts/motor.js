      const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)], cl = (x) => Math.max(0, Math.min(1, x)), mix = (a, b, k) => a + (b - a) * k;
      const io = (x) => { x = cl(x); return x * x * (3 - 2 * x); }, out = (x) => 1 - Math.pow(1 - cl(x), 4), TOTAL = 70;
      const rnd = (n) => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };
      const c = $("#w-canvas").getContext("2d");
      const sh = SHOTS.map((s, i) => [$("#s" + i), $("#v" + i)]), gh = GH.map((s, i) => [$("#g" + i), $("#gv" + i)]), bn = WI.map((s, i) => [$("#b" + i), $("#b" + i + " .bm")]), ca = CA.map((s, i) => $("#c" + i));
      const tx = TX.map((s, i) => { const e = $("#t" + i); return { e, ch: [...e.querySelectorAll("i")], bar: e.querySelector(".bar"), esc: e.querySelector(".esc") }; });
      const li = $$(".li"), es = $$(".es"), st = $$(".st"), pl = [0, 1, 2, 3].map((i) => $("#p" + i)), et = [0, 1, 2, 3].map((i) => $("#et" + i));
      const BAND = 620, xw = (t, T) => mix(-20, 1920 + BAND + 20, io((t - T + W2) / (2 * W2)) * 0.6 + cl((t - T + W2) / (2 * W2)) * 0.4);
      // curvas de nivel sobre las tomas: [mapa, entra, sale, opacidad, zoom inicial, zoom final, giro inicial (grados), dx, dy]
      const TO = [["andes", -0.6, 4.3, 0.42, 1.25, 1.0, -3, 0, 0], ["elqui", 7.8, 12.8, 0.55, 1.3, 1.02, 4, 0, 0], ["salar", 16.1, 18.6, 0.34, 1.35, 1.05, -4, 60, 0], ["andes", 21.9, 24.6, 0.32, 1.3, 1.02, 3, -40, 30], ["elqui", 28.1, 30.4, 0.34, 1.3, 1.1, -3, 0, 0], ["salar", 32.4, 35.2, 0.34, 1.35, 1.05, 3, 0, 0], ["andes", 37.1, 39.4, 0.32, 1.3, 1.02, -3, 0, 0], ["elqui", 45.1, 47.8, 0.34, 1.35, 1.05, 3, 0, 0], ["salar", 54.1, 56.3, 0.3, 1.3, 1.02, -3, 0, 0]];
      function visor(t) { // marco del visor cartográfico
        const k = io((t - 0.2) / 0.6) * (1 - io((t - 59.3) / 0.5)); if (k <= 0) return; c.save(); c.globalAlpha = 0.75 * k; c.strokeStyle = "#fff"; c.fillStyle = "#fff"; c.lineWidth = 2;
        const m = 30, L = (a, b, x, y) => { c.beginPath(); c.moveTo(a, b); c.lineTo(x, y); c.stroke(); };
        for (const [x, y, sx, sy] of [[m, m, 1, 1], [1920 - m, m, -1, 1], [m, 1080 - m, 1, -1], [1920 - m, 1080 - m, -1, -1]]) { L(x, y, x + 44 * sx, y); L(x, y, x, y + 44 * sy); }
        c.globalAlpha = 0.5 * k; const d = (t * 14) % 120; for (let x = 120 + d; x < 1810; x += 120) { L(x, m, x, m + 10); L(x, 1080 - m, x, 1080 - m - 10); } for (let y = 120 + d * 0.5; y < 960; y += 120) { L(m, y, m + 10, y); L(1920 - m, y, 1920 - m - 10, y); }
        c.globalAlpha = 0.32 * k; for (let x = 360; x < 1900; x += 400) for (let y = 230; y < 1000; y += 310) { L(x - 11, y, x + 11, y); L(x, y - 11, x, y + 11); }
        c.restore(); }
      function celdas(t) { // clasificación por celdas y polígono de estudio sobre las tomas cenitales
        const k = io((t - 8.35) / 0.3) * (1 - io((t - 12.4) / 0.3)); if (k <= 0) return; c.save(); const S = 120, paso = Math.floor(t * 4);
        for (let i = 0; i < 16; i++) for (let j = 0; j < 9; j++) { const q = rnd(i * 13 + j * 71 + Math.floor((paso + i) / 4) * 7); if (q < 0.22) { c.globalAlpha = k * (0.16 + q); c.fillStyle = q < 0.07 ? "#edef8e" : q < 0.15 ? "#2ec4a5" : "#00927a"; c.fillRect(i * S + 1, j * S + 1, S - 2, S - 2); } }
        c.globalAlpha = 0.16 * k; c.strokeStyle = "#fff"; c.lineWidth = 1; for (let i = 0; i <= 16; i++) { c.beginPath(); c.moveTo(i * S, 0); c.lineTo(i * S, 1080); c.stroke(); } for (let j = 0; j <= 9; j++) { c.beginPath(); c.moveTo(0, j * S); c.lineTo(1920, j * S); c.stroke(); }
        const P = [[820, 170], [1290, 110], [1660, 300], [1720, 640], [1380, 790], [960, 610]], p = io((t - 8.6) / 1.1); let len = 0; const Q = P.concat([P[0]]); for (let i = 1; i < Q.length; i++) len += Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]);
        c.globalAlpha = k; c.strokeStyle = "#edef8e"; c.lineWidth = 5; c.setLineDash([len * p, len]); c.beginPath(); Q.forEach((v, i) => (i ? c.lineTo(v[0], v[1]) : c.moveTo(v[0], v[1]))); c.stroke(); c.setLineDash([]);
        c.globalAlpha = 0.14 * k * p; c.fillStyle = "#edef8e"; c.beginPath(); P.forEach((v, i) => (i ? c.lineTo(v[0], v[1]) : c.moveTo(v[0], v[1]))); c.fill(); P.forEach((v, i) => { const z = out((t - 8.6 - i * 0.17) / 0.3); if (z <= 0) return; c.globalAlpha = k; c.fillStyle = "#0f3d2e"; c.strokeStyle = "#edef8e"; c.lineWidth = 4; c.beginPath(); c.rect(v[0] - 10 * z, v[1] - 10 * z, 20 * z, 20 * z); c.fill(); c.stroke(); });
        c.restore(); }
      function renderAt(t) {
        t = Math.max(0, Math.min(TOTAL, t));
        SHOTS.forEach(([n, a, b, k, z0, z1, , , T], i) => { const [w, m] = sh[i], on = t >= a && t < b; w.style.visibility = on ? "visible" : "hidden"; if (!on) return;
          if (k === "w") { const x = xw(t, T) - BAND / 2; w.style.clipPath = "inset(0 " + Math.max(0, 1920 - x).toFixed(1) + "px 0 0)"; } else w.style.opacity = a === 0 ? 1 : io((t - a) / (n === "lidar-logo" ? 0.45 : 0.22));
          if (m && n !== "@capas") m.style.transform = "scale(" + mix(z0, z1, (t - a) / (b - a)).toFixed(5) + ")"; });
        GH.forEach(([, a, b, , al, , z0, z1], i) => { const [w, m] = gh[i], on = t >= a && t < b; w.style.visibility = on ? "visible" : "hidden"; if (!on) return; w.style.opacity = al * io((t - a) / 0.25) * (1 - io((t - b + 0.32) / 0.31)); m.style.transform = "scale(" + mix(z0, z1, (t - a) / (b - a)).toFixed(5) + ")"; });
        // capas isométricas
        if (t > 13.7 && t < 16.6) { const o = out((t - 13.95) / 0.8), gi = mix(0, 1, o); $("#iso").style.transform = "perspective(3200px) translateY(" + (gi * 60).toFixed(1) + "px) rotateX(" + (58 * gi).toFixed(2) + "deg) rotateZ(" + (-34 * gi - (t - 14) * 2.2).toFixed(2) + "deg) scale(" + mix(1.75, 0.86, gi).toFixed(4) + ")";
          pl.forEach((e, i) => { const h = out((t - 14.05 - i * 0.09) / 0.7); e.style.transform = "translateZ(" + (i * 168 * h - 170 * gi).toFixed(1) + "px)"; e.style.opacity = i ? h : 1; }); et.forEach((e, i) => { const h = io((t - 14.7 + i * 0.09) / 0.25); e.style.opacity = h; e.style.transform = "translateX(" + (30 * (1 - h)).toFixed(1) + "px)"; }); }
        const topo = {}; for (const [n, a, b, al, z0, z1, g, dx, dy] of TO) { if (t < a || t > b) continue; const k = out((t - a) / 2.2); topo[n] = [al * io((t - a) / 0.4) * (1 - io((t - b + 0.4) / 0.4)), mix(z0, z1, k) + (t - a) * 0.008, g * (1 - k), dx * k, dy * k]; }
        for (const n of ["andes", "elqui", "salar"]) { const e = $("#topo-" + n), v = topo[n]; e.style.opacity = v ? v[0].toFixed(3) : 0; if (v) e.style.transform = "translate(" + v[3].toFixed(1) + "px," + v[4].toFixed(1) + "px) rotate(" + v[2].toFixed(3) + "deg) scale(" + v[1].toFixed(5) + ")"; }
        // barridos con mapa
        let ray = -1; WI.forEach(([T], i) => { const [w, m] = bn[i], on = t > T - W2 && t < T + W2; w.style.visibility = on ? "visible" : "hidden"; if (!on) return; const x = xw(t, T); ray = x; w.style.clipPath = "inset(0 " + Math.max(0, 1920 - x).toFixed(1) + "px 0 " + Math.max(0, x - BAND).toFixed(1) + "px)"; m.style.transform = "scale(" + (1.05 + (t - T) * 0.12).toFixed(4) + ")"; });
        const ry = $("#raya"); ry.style.visibility = ray >= 0 && ray < 1925 ? "visible" : "hidden"; ry.style.transform = "translateX(" + ray.toFixed(1) + "px)";
        ca.forEach((e, i) => { const a = CA[i][1], q = out((t - a) / 0.45), f = 1 - io((t - CA[i][2] + 0.1) / 0.28); e.style.opacity = io((t - a) / 0.22) * f; e.style.transform = "translateY(" + (46 * (1 - q)).toFixed(1) + "px)"; });
        let s = 0; TX.forEach(([a, b], i) => { const o = tx[i], v = t >= a - 0.4 && t < b + 0.35; o.e.style.visibility = v ? "visible" : "hidden"; if (!v) return; s = Math.max(s, io((t - a + 0.4) / 0.5) * (1 - io((t - b) / 0.35))); o.e.style.opacity = 1 - io((t - b) / 0.26); const n = o.ch.length;
          o.ch.forEach((e, j) => { const d = rnd(i * 31 + j) * 0.2 + j / n * 0.22, u = out((t - a - d) / 0.42); e.style.opacity = io((t - a - d) / 0.22).toFixed(3); e.style.transform = "translateY(" + ((1 - u) * 34).toFixed(2) + "px)"; e.style.filter = u < 0.96 ? "blur(" + ((1 - u) * 6).toFixed(2) + "px)" : "none"; });
          o.bar.style.transform = "scaleY(" + out((t - a + 0.1) / 0.5).toFixed(4) + ")"; o.esc.style.transform = "scaleX(" + out((t - a - 0.35) / 0.6).toFixed(4) + ")"; });
        s = Math.max(s, io((t - 53.95) / 0.5) * (1 - io((t - 56.35) / 0.35))); $("#som").style.opacity = s;
        $("#som2").style.opacity = 1 - io((t - 59.6) / 0.4); $("#tinte").style.opacity = 0.5 * (1 - io((t - 59.6) / 0.3)); $("#marca").style.opacity = io((t - 0.3) / 0.5) * (1 - io((t - 59.4) / 0.35)) * (1 - (io((t - 49.8) / 0.3) - io((t - 54.1) / 0.3)));
        // panel de capas: se encienden con las tomas
        const P = $("#panel"); P.style.opacity = Math.max(io((t - 28.2) / 0.4) * (1 - io((t - 35.75) / 0.35)), io((t - 37.4) / 0.4) * (1 - io((t - 41.1) / 0.35)), io((t - 45.3) / 0.4) * (1 - io((t - 49.55) / 0.3))); let sc = 0; LA.forEach((a, i) => { if (i >= 5) sc += 62 * out((t - a + 0.15) / 0.5); });
        li.forEach((e, i) => { const y = 12 + i * 62 - sc; e.style.transform = "translateY(" + y.toFixed(1) + "px)"; e.style.opacity = io((t - LA[i] + 0.15) / 0.3) * (y < -70 ? 0 : 1); e.querySelector(".ck").style.strokeDashoffset = 1 - io((t - LA[i] - 0.05) / 0.3); });
        $("#velo").style.opacity = io((t - 50.3) / 0.4) * (1 - io((t - 53.55) / 0.3)); const E = $("#esp"), ev = t > 50 && t < 54.4; E.style.visibility = ev ? "visible" : "hidden"; if (ev) es.forEach((e, i) => { const a = 50.35 + (i % 7) * 0.07 + Math.floor(i / 7) * 0.22, u = out((t - a) / 0.45); e.style.opacity = io((t - a) / 0.25) * (1 - io((t - 53.6) / 0.3)); e.style.transform = "translateX(" + (-36 * (1 - u)).toFixed(1) + "px)"; e.querySelector(".ck").style.strokeDashoffset = 1 - io((t - a - 0.2) / 0.3); });
        const Q = $("#stats"), sv = t > 54 && t < 57; Q.style.visibility = sv ? "visible" : "hidden"; if (sv) st.forEach((e, i) => { const a = 54.3 + i * 0.3, u = out((t - a) / 0.9), v = Math.round(ST[i] * u); e.style.opacity = io((t - a) / 0.25) * (1 - io((t - 56.3) / 0.28)); e.children[0].style.transform = "scaleY(" + out((t - a) / 0.5).toFixed(4) + ")"; e.children[1].textContent = v >= 1000 ? "1.000" : String(v); });
        c.clearRect(0, 0, 1920, 1080); celdas(t); visor(t);
        // cierre: los puntos forman el logo (clip lidar-logo) y al calzar se expande una onda de curvas de nivel
        const L0 = 64.05, L = $("#logo"); L.style.opacity = io((t - L0 + 0.15) / 0.4); const O = $("#onda"), r = 1700 * out((t - L0) / 2.4), oa = t > L0 ? 0.3 * (1 - 0.45 * io((t - L0 - 1) / 2)) : 0; O.style.opacity = oa.toFixed(3); if (oa) { const g = "radial-gradient(circle " + Math.max(1, r).toFixed(0) + "px at 1200px 580px, transparent 24%, #000 62%, #000 92%, transparent 100%)"; O.style.webkitMaskImage = g; O.style.maskImage = g; O.style.transform = "scale(" + (1 + (t - L0) * 0.006).toFixed(4) + ")"; }
        const le = $("#lema"), q1 = out((t - 64.6) / 0.6); le.style.opacity = io((t - 64.6) / 0.4); le.style.transform = "translateY(" + (22 * (1 - q1)).toFixed(1) + "px)"; const pi = $("#pil"), q2 = out((t - 66.05) / 0.6); pi.style.opacity = io((t - 66.05) / 0.35); pi.style.transform = "translateY(" + (22 * (1 - q2)).toFixed(1) + "px)";
      }
      let lastT = 0; const tl = gsap.timeline({ paused: true, onUpdate: () => { lastT = tl.time(); renderAt(lastT); } });
      tl.set({}, {}, TOTAL); window.__timelines["world"] = tl;
      window.addEventListener("hf-seek", (e) => { lastT = e.detail.time; renderAt(lastT); });
      Promise.all([300, 500, 700, 800].map((w) => document.fonts.load(w + " 60px Mont").catch(() => null))).then(() => renderAt(lastT));
      renderAt(0);
