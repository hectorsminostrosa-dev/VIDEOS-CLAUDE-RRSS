      const $ = (s) => document.querySelector(s), cl = (x) => Math.max(0, Math.min(1, x)), mix = (a, b, k) => a + (b - a) * k;
      const io = (x) => { x = cl(x); return x * x * (3 - 2 * x); }, out = (x) => 1 - Math.pow(1 - cl(x), 4);
      const c = $("#w-canvas").getContext("2d");
      const sh = SHOTS.map((s, i) => [$("#s" + i), $("#v" + i)]);
      const gh = GH.map((s, i) => [$("#g" + i), $("#gv" + i)]);
      const tx = TX.map((s, i) => { const e = $("#t" + i); return { e, ch: [...e.querySelectorAll("i")], co: e.querySelector(".cota"), su: e.querySelector(".sub") }; });
      const url = [...document.querySelectorAll("#url i")];
      const rnd = (n) => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };
      // planos: [nombre, entra, sale, opacidad, zoom inicial, zoom final, giro inicial, dx, dy]
      const PL = [
        ["tuberias", -1.7, 3.5, 0.62, 1.5, 1.12, -0.05, 60, -40], ["vial", 2.8, 6.6, 0.5, 1.9, 1.15, 0.09, 0, -60],
        ["torre", 6.05, 9.7, 0.62, 1.8, 1.08, -0.07, 60, 0], ["solar", 9.3, 12.9, 0.46, 1.7, 1.1, 0.06, 120, -80],
        ["rajo", 12.3, 16.95, 0.62, 1.9, 1.06, -0.1, 60, -40], ["vial", 16.3, 21.2, 0.62, 1.8, 1.05, 0.08, 60, -40],
        ["vial", 21.6, 25.5, 0.45, 2.3, 1.7, -0.12, -200, 60], ["tuberias", 25.0, 28.8, 0.66, 1.9, 1.08, 0.07, 100, -30],
        ["rajo", 28.2, 30.3, 0.4, 1.7, 1.25, 0.06, 0, 0], ["torre", 29.8, 31.9, 0.42, 1.5, 1.1, -0.05, 60, 0], ["tuberias", 31.4, 33.5, 0.42, 1.6, 1.15, 0.05, 160, -60], ["vial", 33.0, 35.1, 0.42, 1.6, 1.1, -0.06, 60, 0],
        ["chile", 34.5, 38.2, 0.95, 1.25, 1.02, 0.03, 0, 0],
      ];
      // velo de papel en los cambios de tema: [centro, máximo, ancho]
      const VE = [[0, 0.12, 0.5], [3.14, 0.5, 0.24], [6.34, 0.55, 0.26], [12.66, 0.55, 0.26], [16.62, 0.55, 0.26], [25.3, 0.52, 0.26], [28.46, 0.4, 0.2], [30.03, 0.2, 0.14], [31.62, 0.2, 0.14], [33.2, 0.2, 0.14], [34.78, 0.5, 0.26]];
      const veil = (t) => Math.max(...VE.map(([a, m, w]) => m * Math.exp(-Math.pow((t - a) / w, 2))));
      // arcos translúcidos (el arco del logo): pasan pegados al borde de abajo y, en espejo, al borde de arriba. [inicio, duración, sentido, color, borde, grosor]
      const CE = "63,169,245", AZ = "26,56,94", AR = [];
      [[-0.45, 1.9, 1], [2.45, 1.35, 1], [5.7, 1.6, -1], [9.2, 1.6, 1], [12.0, 1.6, -1], [15.95, 1.6, 1], [20.4, 1.6, -1], [24.6, 1.6, 1], [27.8, 1.5, -1], [30.95, 1.5, 1], [34.1, 1.6, -1], [37.1, 1.7, 1]].forEach(([a, d, s], i) => {
        AR.push([a, d, s, i % 2 ? AZ : CE, "ab", 96], [a + 0.18, d, -s, i % 2 ? CE : AZ, "ar", 84]); });
      function arcos(t) {
        const r = 560;
        for (const [a, d, s, col, bor, w] of AR) { const u = (t - a) / d; if (u <= 0 || u >= 1) continue;
          const k = io(u) * 0.35 + u * 0.65, x = mix(-620, 2540, s > 0 ? k : 1 - k), y = bor === "ab" ? 930 + r : 130 - r;
          c.save(); c.globalAlpha = 0.6 * Math.min(1, Math.sin(Math.PI * u) * 2); c.strokeStyle = "rgb(" + col + ")"; c.lineWidth = w; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.stroke(); c.restore(); }
      }
      function grilla(t) { // fondo blanco final: grilla que se endereza y túnel en perspectiva
        const a = io((t - 37.5) / 0.7); if (a <= 0) return; const k = out((t - 37.5) / 2.2), z = mix(3.2, 1, k) * (1 + (t - 37.5) * 0.006);
        c.save(); c.translate(960, 540); c.rotate(mix(-0.16, 0, k)); c.scale(z, z); c.strokeStyle = "#3f7fc4";
        c.lineWidth = 1.2 / z;
        const V = (x1, y1, x2, y2, al) => { c.globalAlpha = al * a; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
        for (let i = -9; i <= 9; i++) { const f = 0.24 * (1 - Math.abs(i) / 14); V(i * 128, -640, i * 128, 640, f * 0.75); if (Math.abs(i) < 6) V(-1200, i * 108, 1200, i * 108, f * 0.75); }
        for (let i = 0; i < 28; i++) { const q = i / 28 * 6.2832 + 0.05; V(Math.cos(q) * 330, Math.sin(q) * 190, Math.cos(q) * 1500, Math.sin(q) * 1100, 0.2); }
        c.lineWidth = 2 / z; for (const [x, y] of [[-768, -324], [768, -324], [-768, 324], [768, 324], [-512, 432], [512, -432]]) { V(x - 14, y, x + 14, y, 0.6); V(x, y - 14, x, y + 14, 0.6); }
        c.restore();
      }
      const LP = window.LOGO.paths.map((q) => { let l = 0; for (let i = 0; i < q.p.length; i++) { const n = q.p[(i + 1) % q.p.length]; l += Math.hypot(n[0] - q.p[i][0], n[1] - q.p[i][1]); } return { c: q.c, p: q.p, l, x: Math.min(...q.p.map((v) => v[0])) }; });
      function trazo(t) { // el logo se traza como un plano durante el silencio de la música y se llena en el golpe (39,5 s)
        const T0 = 37.95; if (t < T0) return; const f = 1 - io((t - 39.5) / 0.9); if (f <= 0) return; const s = 980 / window.LOGO.w;
        c.save(); c.translate(470 - 240 * io((t - 40.1) / 0.75), 262); c.scale(s, s); c.globalAlpha = f;
        c.strokeStyle = "#3f7fc4"; c.lineWidth = 1.2; const p = io((t - T0) / 1.0);
        for (const [y, r] of [[325, 325], [334, 298]]) { c.beginPath(); c.arc(717, y, r, -Math.PI / 2 - Math.PI * p, -Math.PI / 2 + Math.PI * p); c.stroke(); }
        const H = (y) => { c.beginPath(); c.moveTo(504 - 700 * p, y); c.lineTo(504 + 700 * p, y); c.stroke(); }, U = (x) => { c.beginPath(); c.moveTo(x, 198 - 330 * p); c.lineTo(x, 198 + 330 * p); c.stroke(); };
        c.globalAlpha = f * 0.6; [0, 100, 291, 340, 393].forEach(H); [0, 462, 717, 1008].forEach(U);
        c.globalAlpha = f; c.lineWidth = 2.6; c.lineJoin = "round";
        for (const q of LP) { const u = io((t - T0 - 0.15 - q.x / window.LOGO.w * 0.45) / 0.85); if (u <= 0) continue; c.strokeStyle = q.c ? "#3fa9f5" : "#1a385e"; c.setLineDash([q.l * u, q.l + 5]); c.beginPath(); q.p.forEach((v, i) => (i ? c.lineTo(v[0], v[1]) : c.moveTo(v[0], v[1]))); c.closePath(); c.stroke(); }
        c.setLineDash([]); c.restore();
      }
      function renderAt(t) {
        t = Math.max(0, Math.min(45, t));
        // tomas: cada una entra en fundido sobre la anterior (doble exposición)
        SHOTS.forEach(([, a, b, f, z0, z1], i) => { const [w, m] = sh[i], on = t >= a && t < b && t < 38.3; w.style.visibility = on ? "visible" : "hidden"; if (!on) return;
          w.style.opacity = f ? io((t - a) / f) : 1; m.style.transform = "scale(" + mix(z0, z1, (t - a) / (b - a)).toFixed(5) + ")"; });
        // doble exposición
        GH.forEach(([, a, b, , , al, , z0, z1, , dx], i) => { const [w, m] = gh[i], on = t >= a && t < b; w.style.visibility = on ? "visible" : "hidden"; if (!on) return;
          w.style.opacity = al * io((t - a) / 0.35) * (1 - io((t - b + 0.4) / 0.39)); m.style.transform = (dx ? "translateX(" + dx + "px) " : "") + "scale(" + mix(z0, z1, (t - a) / (b - a)).toFixed(5) + ")"; });
        let bl = 0, tr = 0;
        TX.forEach(([a, b, pos], i) => { const o = tx[i], vis = t >= a - 0.4 && t < b + 0.35; o.e.style.visibility = vis ? "visible" : "hidden"; if (!vis) return;
          const k = io((t - a + 0.4) / 0.6) * (1 - io((t - b) / 0.35)); if (pos === "bl") bl = Math.max(bl, k); else tr = Math.max(tr, k);
          o.e.style.opacity = 1 - io((t - b) / 0.3); const n = o.ch.length;
          o.ch.forEach((e, j) => { const d = rnd(i * 31 + j) * 0.32 + j / n * 0.12, u = out((t - a - d) / 0.5); e.style.opacity = io((t - a - d) / 0.28).toFixed(3); e.style.transform = "translateX(" + ((1 - u) * (rnd(i * 17 + j * 3) - 0.5) * 150).toFixed(2) + "px)"; e.style.filter = u < 0.97 ? "blur(" + ((1 - u) * 7).toFixed(2) + "px)" : "none"; });
          o.co.style.transform = "scaleX(" + out((t - a - 0.25) / 0.7).toFixed(4) + ")"; o.co.style.opacity = io((t - a - 0.2) / 0.2);
          if (o.su) o.su.style.opacity = io((t - a - 0.55) / 0.4); });
        $("#so-bl").style.opacity = bl; $("#so-tr").style.opacity = tr;
        // canvas: velo de papel, arcos y planos
        c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, 1920, 1080);
        const fin = io((t - 37.45) / 0.6), v = veil(t) * (1 - fin);
        if (v > 0.003) { c.fillStyle = "rgba(232,239,248," + v.toFixed(3) + ")"; c.fillRect(0, 0, 1920, 1080); }
        arcos(t);
        if (fin > 0) { c.fillStyle = "rgba(252,253,255," + fin.toFixed(3) + ")"; c.fillRect(0, 0, 1920, 1080); }
        const ink = io(v * 1.9 + fin), col = [mix(222, 26, ink), mix(238, 56, ink), mix(255, 94, ink)].map(Math.round).join(",");
        for (const [n, a, b, al, z0, z1, g, dx, dy] of PL) { if (t < a || t >= b) continue;
          const k = out((t - a) / 1.7), z = mix(z0, z1, k) + (t - a) * 0.012; c.save(); c.globalAlpha = al * io((t - a) / 0.35) * (1 - io((t - b + 0.55) / 0.55));
          c.translate(960 + dx * k, 540 + dy * k); c.rotate(g * (1 - k) + (t - a) * 0.0025); c.scale(z, z); c.translate(-960, -540); c.strokeStyle = c.fillStyle = "rgb(" + col + ")";
          PLANOS.draw(c, n, cl((t - a) / 1.5), 1.15); c.restore(); }
        // el logo de la puerta de la camioneta queda siempre limpio
        { const q = io((t - 3.3) / 0.4) * (1 - io((t - 4.35) / 0.25)); if (q > 0.01) { c.save(); c.globalCompositeOperation = "destination-out"; c.translate(525, 865); c.scale(1.5, 1); const g = c.createRadialGradient(0, 0, 130, 0, 0, 220); g.addColorStop(0, "rgba(0,0,0," + q + ")"); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(-400, -400, 800, 800); c.restore(); } }
        // los planos se atenúan detrás de los textos
        for (const [k, x, y] of [[bl, 480, 900], [tr, 1500, 260]]) { const q = k * 0.8 * (1 - Math.min(1, ink * 1.4)); if (q < 0.01) continue; c.save(); c.globalCompositeOperation = "destination-out"; c.translate(x, y); c.scale(1.9, 1); const g = c.createRadialGradient(0, 0, 120, 0, 0, 430); g.addColorStop(0, "rgba(0,0,0," + q + ")"); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(-1100, -1100, 2200, 2200); c.restore(); }
        grilla(t); trazo(t);
        const L = $("#logo"), e = io((t - 39.42) / 0.3); L.style.opacity = e; const sx = -240 * io((t - 40.1) / 0.75); L.style.transform = "translateX(" + sx.toFixed(2) + "px) scale(" + ((1 + 0.035 * (1 - out((t - 39.42) / 0.9))) * (1 + Math.max(0, t - 39.5) * 0.0022)).toFixed(5) + ")";
        const U = $("#url"); U.style.opacity = io((t - 41.0) / 0.35); U.style.transform = "translateX(" + sx.toFixed(2) + "px)";
        const El = $("#ele"), q = out((t - 40.3) / 0.9); El.style.opacity = io((t - 40.3) / 0.35); El.style.transform = "translateX(" + ((1 - q) * 190).toFixed(2) + "px)";
        url.forEach((el, j) => { const d = rnd(j + 5) * 0.3, u = out((t - 41.1 - d) / 0.5); el.style.opacity = io((t - 41.1 - d) / 0.25).toFixed(3); el.style.transform = "translateX(" + ((1 - u) * (rnd(j * 3 + 1) - 0.5) * 60).toFixed(2) + "px)"; });
      }
      let lastT = 0; const tl = gsap.timeline({ paused: true, onUpdate: () => { lastT = tl.time(); renderAt(lastT); } });
      tl.set({}, {}, 45); window.__timelines["world"] = tl;
      window.addEventListener("hf-seek", (e) => { lastT = e.detail.time; renderAt(lastT); });
      Promise.all(["400 60px Anton", "400 30px Lexend", "600 30px Lexend"].map((f) => document.fonts.load(f).catch(() => null))).then(() => renderAt(lastT));
      renderAt(0);
