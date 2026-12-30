      const $ = (s) => document.querySelector(s), cl = (x) => Math.max(0, Math.min(1, x)), mix = (a, b, k) => a + (b - a) * k, io = (x) => { x = cl(x); return x * x * (3 - 2 * x); }, out = (x) => 1 - Math.pow(1 - cl(x), 4), eio = (x) => { x = cl(x); return x < 0.5 ? 8 * x ** 4 : 1 - Math.pow(-2 * x + 2, 4) / 2; };
      const ins = IN.map((q, i) => { const e = $("#i" + i); return [e, e.querySelector(".mv"), e.querySelector(".tag,.big")]; }), sb = SB.map((q, i) => $("#s" + i)), D = 0.26;
      // tramos continuos en pantalla dividida
      const SP = []; IN.forEach(([a, b, m]) => { if (m !== "S") return; const l = SP[SP.length - 1]; if (l && Math.abs(l[1] - a) < 0.01) l[1] = b; else SP.push([a, b]); });
      const cont = (t, k) => IN.some((q) => Math.abs(q[k === "a" ? 1 : 0] - t) < 0.01);
      function renderAt(t) {
        t = Math.max(0, Math.min(TOTAL, t)); const u = t - I;
        let sp = 0; for (const [a, b] of SP) sp = Math.max(sp, eio((u - a + D / 2) / D) * (1 - eio((u - b + D / 2) / D)));
        // Pablo: pantalla completa con acercamientos, o mitad de abajo
        let z = 1; for (const [a, b, z0, z1] of ZO) if (u >= a && u < b) z = mix(z0, z1, (u - a) / (b - a)); z = mix(z, 1.0, sp);
        const P = $("#pab"); P.style.clipPath = "inset(" + (960 * sp).toFixed(1) + "px 0 0 0)"; const tr = "translateY(" + (400 * sp).toFixed(1) + "px) scale(" + z.toFixed(5) + ")"; $("#pabv").style.transform = tr; const pf = $("#pabf"); pf.style.transform = tr; pf.style.visibility = u < 0.02 ? "visible" : "hidden";
        const fullIn = IN.some(([a, b, m]) => m === "F" && u >= a && u < b);
        $("#cab").style.opacity = fullIn ? 0 : io((u - 0.15) / 0.3) * (1 - sp) * (1 - io((u - 55.6) / 0.25)); $("#cab").style.transform = "translateY(" + (-20 * sp).toFixed(1) + "px)";
        const ro = $("#rot"), rk = out((u - 0.25) / 0.5) * (1 - io((u - 2.0) / 0.25)); ro.style.opacity = u > 0.2 && u < 2.28 ? 1 : 0; ro.style.transform = "translateX(" + (-110 * (1 - rk)).toFixed(2) + "%)";
        IN.forEach(([a, b, m, big], i) => { const [e, v, g] = ins[i], on = u >= a - (m === "S" && !cont(a, "a") ? D / 2 : 0) && u < b + (m === "S" && !cont(b, "b") ? D / 2 : 0.0); e.style.visibility = on ? "visible" : "hidden"; e.style.opacity = on ? 1 : 0; if (!on) return; const k = (u - a) / (b - a);
          if (m === "S") { const s0 = SP.find((q) => a >= q[0] - 0.01 && b <= q[1] + 0.01), y = eio((u - s0[0] + D / 2) / D) * (1 - eio((u - s0[1] + D / 2) / D)); e.style.transform = "translateY(" + (-960 * (1 - y)).toFixed(1) + "px)"; }
          const q = out((u - a) / 0.32); v.style.transform = "scale(" + (mix(1.02, 1.08, k) + 0.12 * (1 - q)).toFixed(5) + ")"; g.style.opacity = io((u - a) / 0.16); g.style.transform = big ? "scale(" + mix(0.9, 1, q).toFixed(4) + ")" : "translateX(" + (-70 * (1 - q)).toFixed(1) + "px)"; });
        const li = $("#linea"); li.style.opacity = sp > 0.02 ? 1 : 0; li.style.transform = "translateY(" + (-960 * (1 - sp)).toFixed(1) + "px)";
        SB.forEach(([a, b], i) => { const e = sb[i], on = u >= a - 0.02 && u < b - 0.02; e.style.visibility = on ? "visible" : "hidden"; if (!on) return; const q = out((u - a + 0.02) / 0.22); e.style.opacity = io((u - a + 0.05) / 0.12); const big = IN.some((n) => n[3] && u >= n[0] && u < n[1]); e.style.transform = "translateY(" + (mix(0, -500, sp) + (big ? -60 : 0) + 16 * (1 - q)).toFixed(1) + "px) scale(" + mix(0.94, 1, q).toFixed(4) + ")"; });
        // intro y cierre: dos mitades (PROSIGA arriba, ORBE abajo) que se abren y se vuelven a juntar
        const ab = eio((t - I + 0.45) / 0.7), ce = eio((t - O + 0.35) / 0.6), en = t < I + 1, y = en ? ab : 1 - ce, vis = en ? ab < 1 : ce > 0;
        for (const [k, s] of [["p", -1], ["g", 1]]) { const a = $("#i" + k), b = $("#o" + k); a.style.visibility = en && vis ? "visible" : "hidden"; b.style.visibility = !en && vis ? "visible" : "hidden"; (en ? a : b).style.transform = "translateY(" + (s * 1080 * y).toFixed(1) + "px)"; const L = (en ? a : b).querySelector(".lg"), w = (en ? t + 0.6 : t - O) / 1, h = en ? 1 : io((w - 0.05) / 0.3); L.style.opacity = h; L.style.transform = "scale(" + (0.94 + 0.012 * Math.min(w, 9)).toFixed(4) + ")"; const V = $("#" + (en ? "i" : "o") + k + "v"); V.style.transform = "scale(" + (1.12 - 0.012 * Math.min(w, 8)).toFixed(4) + ")"; }
        const un = $("#union"); un.style.opacity = vis ? 1 - y : 0; un.style.transform = "rotate(-9.98deg) scaleX(" + (en ? 1 : out((t - O + 0.05) / 0.5)).toFixed(4) + ")";
        // año: 2026 pasa a 2027 en el golpe de la canción (1,69 s)
        const A = $("#anio"), g = eio((t - 1.45) / 0.42), a1 = en ? 1 - io((t - I + 0.5) / 0.25) : io((t - O - 0.05) / 0.25) * (1 - io((t - O - 2.65) / 0.3)); A.style.opacity = a1; $("#dig").querySelectorAll("i").forEach((e) => (e.style.transform = "translateY(" + (-320 * (en ? g : 1)).toFixed(1) + "px)")); const pu = en ? Math.max(0, 1 - Math.abs(t - 1.72) / 0.22) : 1 - out((t - O) / 0.5); A.style.transform = "scale(" + (1 + 0.09 * io(pu) * (en ? 1 : 2)).toFixed(4) + ")";
        const S = $("#sal"); S.style.opacity = en ? 0 : io((t - O - 0.35) / 0.3) * (1 - io((t - O - 2.65) / 0.3)); S.style.transform = "translateY(" + (20 * (1 - out((t - O - 0.35) / 0.5))).toFixed(1) + "px)";
        const F = $("#fin"), f = out((t - O - 2.95) / 0.6); F.style.opacity = io((t - O - 2.95) / 0.35); F.style.transform = "translateY(" + (26 * (1 - f)).toFixed(1) + "px)"; [1, 2].forEach((n) => ($("#w" + n).style.opacity = io((t - O - 3.5 - n * 0.12) / 0.35)));
      }
      let lastT = 0; const tl = gsap.timeline({ paused: true, onUpdate: () => { lastT = tl.time(); renderAt(lastT); } });
      tl.set({}, {}, TOTAL); window.__timelines["world"] = tl;
      window.addEventListener("hf-seek", (e) => { lastT = e.detail.time; renderAt(lastT); });
      Promise.all([500, 700, 800].map((w) => document.fonts.load(w + " 60px Mont").catch(() => null))).then(() => renderAt(lastT));
      renderAt(0);
