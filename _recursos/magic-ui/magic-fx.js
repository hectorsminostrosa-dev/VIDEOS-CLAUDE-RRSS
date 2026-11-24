// Magic FX: efectos inspirados en Magic UI (magicui.design, licencia MIT, ver LICENSE-magicui.md),
// rehechos en canvas 2D para HyperFrames. Script clásico, sin React ni librerías.
//
// Regla de oro: cada función dibuja UN cuadro y depende solo de sus argumentos (sobre todo `t`, en
// segundos). Nada de Math.random, Date.now ni requestAnimationFrame: así el render es exacto y el
// motion blur por muestras funciona. Lo "aleatorio" sale de una semilla (`seed`).
//
// Uso:  <script src="lib/magic-fx.js"></script>   →   MFX.borderBeam(ctx, {...})
// Colores por defecto: los de CERO ANESTESIA (magenta #CA3390, rosa #ee8ccb, blanco).
(function () {
  const MAG = "#CA3390", PINK = "#ee8ccb";
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const fract = (v) => v - Math.floor(v);
  const lerp = (a, b, k) => a + (b - a) * k;
  const ease = {
    linear: (k) => k,
    inOut: (k) => k * k * (3 - 2 * k),
    outExpo: (k) => (k >= 1 ? 1 : 1 - Math.pow(2, -10 * k)),
    inOutSine: (k) => 0.5 - 0.5 * Math.cos(Math.PI * k),
  };
  // Generador pseudoaleatorio con semilla (mulberry32).
  function rng(seed) {
    let a = (seed >>> 0) || 1;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let r = Math.imul(a ^ (a >>> 15), 1 | a);
      r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }
  // "#rrggbb" + alfa → rgba()
  function rgba(hex, a) {
    if (hex.startsWith("rgb")) return hex;
    const h = hex.replace("#", "");
    const n = parseInt(h.length === 3 ? h.replace(/./g, "$&$&") : h, 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  }
  function mixHex(c1, c2, k) {
    const p = (h) => { const n = parseInt(h.replace("#", ""), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
    const a = p(c1), b = p(c2);
    return "#" + a.map((v, i) => Math.round(lerp(v, b[i], k)).toString(16).padStart(2, "0")).join("");
  }
  // Ventana de aparición: 0 antes de `start`, sube en `fadeIn`, baja en `fadeOut` antes de `end`.
  function life(t, start, end, fadeIn, fadeOut) {
    if (start == null) return 1;
    const a = clamp((t - start) / (fadeIn || 0.35), 0, 1);
    const b = end == null ? 1 : clamp((end - t) / (fadeOut || 0.28), 0, 1);
    return Math.min(a, b);
  }

  // ---- Rectángulo redondeado: punto a una distancia s del perímetro (desde arriba a la izquierda, horario)
  function rrect(x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    const sw = w - 2 * r, sh = h - 2 * r, arc = (Math.PI / 2) * r;
    const segs = [sw, arc, sh, arc, sw, arc, sh, arc];
    const total = segs.reduce((s, v) => s + v, 0);
    function at(s) {
      s = fract(s / total) * total;
      let i = 0;
      while (i < 7 && s > segs[i]) { s -= segs[i]; i++; }
      const k = segs[i] ? s / segs[i] : 0;
      switch (i) {
        case 0: return [x + r + sw * k, y];
        case 1: { const a = -Math.PI / 2 + k * Math.PI / 2; return [x + w - r + r * Math.cos(a), y + r + r * Math.sin(a)]; }
        case 2: return [x + w, y + r + sh * k];
        case 3: { const a = k * Math.PI / 2; return [x + w - r + r * Math.cos(a), y + h - r + r * Math.sin(a)]; }
        case 4: return [x + w - r - sw * k, y + h];
        case 5: { const a = Math.PI / 2 + k * Math.PI / 2; return [x + r + r * Math.cos(a), y + h - r + r * Math.sin(a)]; }
        case 6: return [x, y + h - r - sh * k];
        default: { const a = Math.PI + k * Math.PI / 2; return [x + r + r * Math.cos(a), y + r + r * Math.sin(a)]; }
      }
    }
    return { at, total };
  }

  // Dibuja una polilínea con un degradado a lo largo: colorAt(k) → [color, alfa] para k de 0 (cola) a 1 (cabeza).
  function strokeAlong(ctx, pts, width, colorAt, glow) {
    ctx.save();
    ctx.lineCap = "round"; ctx.lineWidth = width;
    if (glow) ctx.shadowBlur = glow;
    for (let i = 1; i < pts.length; i++) {
      const k = i / (pts.length - 1);
      const [c, a] = colorAt(k);
      if (a <= 0.004) continue;
      ctx.strokeStyle = rgba(c, a);
      if (glow) ctx.shadowColor = rgba(c, a);
      ctx.beginPath(); ctx.moveTo(pts[i - 1][0], pts[i - 1][1]); ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke();
    }
    ctx.restore();
  }

  const MFX = {
    ease, rng, life, rgba,

    // 1. BORDER BEAM: un destello que recorre el borde de una tarjeta.
    // {x,y,w,h,r, t, duration=4 (s por vuelta), size=0.18 (fracción del perímetro), width=2.5,
    //  colorFrom=MAG, colorTo=PINK, offset=0 (0..1), reverse, glow=10, alpha=1}
    borderBeam(ctx, o) {
      const R = rrect(o.x, o.y, o.w, o.h, o.r == null ? 12 : o.r);
      const dur = o.duration || 4, size = (o.size || 0.18) * R.total;
      let head = fract((o.offset || 0) + o.t / dur) * R.total;
      if (o.reverse) head = R.total - head;
      const N = 48, pts = [];
      for (let i = 0; i <= N; i++) pts.push(R.at(head + (o.reverse ? 1 : -1) * size * (1 - i / N)));
      const A = o.alpha == null ? 1 : o.alpha, c1 = o.colorFrom || MAG, c2 = o.colorTo || PINK;
      strokeAlong(ctx, pts, o.width || 2.5, (k) => [mixHex(c1, c2, k), A * Math.pow(k, 1.6)], o.glow == null ? 10 : o.glow);
    },

    // 2. SHINE BORDER: el borde completo con un brillo que gira alrededor.
    // {x,y,w,h,r, t, duration=8, width=2, colors=[MAG,PINK,"#ffffff"], base=0.25 (brillo mínimo), alpha}
    shineBorder(ctx, o) {
      const cx = o.x + o.w / 2, cy = o.y + o.h / 2;
      const ang = (o.t / (o.duration || 8)) * Math.PI * 2;
      const cols = o.colors || [MAG, PINK, "#ffffff"], base = o.base == null ? 0.25 : o.base;
      const g = ctx.createConicGradient(ang, cx, cy);
      g.addColorStop(0, rgba(cols[0], base));
      g.addColorStop(0.25, rgba(cols[0], base));
      g.addColorStop(0.4, rgba(cols[1], 0.9));
      g.addColorStop(0.47, rgba(cols[2] || cols[1], 1));
      g.addColorStop(0.55, rgba(cols[1], 0.9));
      g.addColorStop(0.7, rgba(cols[0], base));
      g.addColorStop(1, rgba(cols[0], base));
      ctx.save();
      ctx.globalAlpha *= o.alpha == null ? 1 : o.alpha;
      ctx.strokeStyle = g; ctx.lineWidth = o.width || 2;
      ctx.beginPath(); ctx.roundRect(o.x, o.y, o.w, o.h, o.r == null ? 12 : o.r); ctx.stroke();
      ctx.restore();
    },

    // 3. ANIMATED BEAM: una línea curva entre dos puntos por la que viaja un pulso de luz.
    // {x1,y1,x2,y2, curvature=0 (px hacia arriba), t, start=0, duration=2.2, repeat=true, gap=0.6,
    //  width=3, pathColor="#ffffff", pathOpacity=0.15, colorFrom=MAG, colorTo=PINK, length=0.35, reverse, glow=12}
    // Devuelve el avance 0..1 del pulso (útil para encender el nodo de llegada).
    animatedBeam(ctx, o) {
      const cx = (o.x1 + o.x2) / 2, cy = (o.y1 + o.y2) / 2 - (o.curvature || 0);
      const P = (k) => { const u = 1 - k; return [u * u * o.x1 + 2 * u * k * cx + k * k * o.x2, u * u * o.y1 + 2 * u * k * cy + k * k * o.y2]; };
      const N = 90, all = [];
      for (let i = 0; i <= N; i++) all.push(P(i / N));
      const w = o.width || 3;
      ctx.save();
      ctx.lineCap = "round"; ctx.lineWidth = w;
      ctx.strokeStyle = rgba(o.pathColor || "#ffffff", o.pathOpacity == null ? 0.15 : o.pathOpacity);
      ctx.beginPath(); all.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke();
      ctx.restore();
      const dur = o.duration || 2.2, gap = o.gap == null ? 0.6 : o.gap;
      let tt = o.t - (o.start || 0);
      if (tt < 0) return 0;
      if (o.repeat !== false) tt = tt % (dur + gap);
      if (tt > dur) return 1;
      const len = o.length || 0.35;
      let headK = ease.outExpo(tt / dur) * (1 + len);
      const pts = [];
      for (let i = 0; i <= 40; i++) {
        let k = headK - len + (len * i) / 40;
        if (o.reverse) k = 1 - k;
        if (k < 0 || k > 1) { pts.push(null); continue; }
        pts.push(P(k));
      }
      const c1 = o.colorFrom || MAG, c2 = o.colorTo || PINK;
      const seg = pts.map((p, i) => [p, i]).filter((v) => v[0]);
      if (seg.length > 1) strokeAlong(ctx, seg.map((v) => v[0]), w, (k) => {
        const kk = seg[Math.round(k * (seg.length - 1))][1] / 40;
        return [mixHex(c1, c2, kk), Math.sin(Math.PI * kk) * (o.alpha == null ? 1 : o.alpha)];
      }, o.glow == null ? 12 : o.glow);
      return clamp(tt / dur, 0, 1);
    },

    // 4. METEORS: estrellas fugaces con cola, en diagonal.
    // {t, x=0,y=0,w,h, count=14, angle=215, minDur=2, maxDur=6, maxDelay=4, tail=120, color="#ffffff", head=2, seed=1, alpha}
    meteors(ctx, o) {
      const r = rng(o.seed || 1), n = o.count || 14, W = o.w, H = o.h;
      const a = ((o.angle == null ? 215 : o.angle) * Math.PI) / 180, dx = Math.cos(a), dy = -Math.sin(a);
      const travel = Math.hypot(W, H) * 1.1, tail = o.tail || 120, col = o.color || "#ffffff";
      ctx.save();
      ctx.globalAlpha *= o.alpha == null ? 1 : o.alpha;
      ctx.lineCap = "round";
      for (let i = 0; i < n; i++) {
        const x0 = (o.x || 0) + r() * W * 1.3, y0 = (o.y || 0) - 0.05 * H;
        const dur = lerp(o.minDur || 2, o.maxDur || 6, r()), delay = r() * (o.maxDelay || 4);
        const tt = o.t - delay;
        if (tt < 0) continue;
        const k = fract(tt / dur);
        const fade = Math.min(1, k / 0.1) * (1 - Math.max(0, (k - 0.7) / 0.3));
        const hx = x0 + dx * travel * k, hy = y0 + dy * travel * k;
        const g = ctx.createLinearGradient(hx, hy, hx - dx * tail, hy - dy * tail);
        g.addColorStop(0, rgba(col, 0.9 * fade)); g.addColorStop(1, rgba(col, 0));
        ctx.strokeStyle = g; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx - dx * tail, hy - dy * tail); ctx.stroke();
        ctx.fillStyle = rgba(col, fade);
        ctx.beginPath(); ctx.arc(hx, hy, o.head || 2, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    },

    // 5. LIGHT RAYS: haces de luz suaves que caen desde arriba y se balancean.
    // {t, x=0,y=0,w,h, count=7, color=MAG, intensity=0.35, blur=36, speed=14 (s por ciclo), length=0.75 (fracción de h), seed=3, alpha}
    lightRays(ctx, o) {
      const r = rng(o.seed || 3), n = o.count || 7, W = o.w, H = o.h, cyc = o.speed || 14;
      const col = o.color || MAG, I = o.intensity == null ? 0.35 : o.intensity;
      ctx.save();
      ctx.globalAlpha *= o.alpha == null ? 1 : o.alpha;
      ctx.globalCompositeOperation = "screen";
      ctx.filter = `blur(${o.blur == null ? 36 : o.blur}px)`;
      for (let i = 0; i < n; i++) {
        const left = 0.08 + r() * 0.84, rot = -28 + r() * 56, wid = (160 + r() * 160) * (W / 1080);
        const swing = 0.8 + r() * 1.8, delay = r() * cyc, dur = cyc * (0.75 + r() * 0.5), inten = 0.6 + r() * 0.5;
        const k = fract((o.t + delay) / (dur * 1.1)) * 1.1;
        if (k > 1) continue;
        const op = Math.sin(Math.PI * k) * inten * I;
        const ang = ((rot + swing * Math.sin(Math.PI * 2 * k)) * Math.PI) / 180;
        const L = H * (o.length || 0.75), px = (o.x || 0) + left * W, py = (o.y || 0) - 0.12 * H;
        ctx.save();
        ctx.translate(px, py); ctx.rotate(ang);
        const g = ctx.createLinearGradient(0, 0, 0, L);
        g.addColorStop(0, rgba(col, op)); g.addColorStop(1, rgba(col, 0));
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.roundRect(-wid / 2, 0, wid, L, wid / 2); ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    },

    // 6. RIPPLE: anillos concéntricos que laten (radar, señal, alerta).
    // {x,y,t, rings=7, base=110 (radio px), step=60, opacity=0.24, color=MAG, period=3.4, fill=true, alpha}
    ripple(ctx, o) {
      const n = o.rings || 7, col = o.color || MAG, per = o.period || 3.4;
      ctx.save();
      ctx.globalAlpha *= o.alpha == null ? 1 : o.alpha;
      for (let i = n - 1; i >= 0; i--) {
        const ph = fract((o.t - i * 0.06) / per);
        const s = 1 - 0.1 * Math.sin(Math.PI * ph);
        const rad = ((o.base || 110) + i * (o.step || 60)) * s;
        const op = Math.max(0, (o.opacity || 0.24) - i * 0.03);
        ctx.beginPath(); ctx.arc(o.x, o.y, rad, 0, Math.PI * 2);
        if (o.fill !== false) { ctx.fillStyle = rgba(col, op * 0.35); ctx.fill(); }
        ctx.strokeStyle = rgba(col, op * 1.6); ctx.lineWidth = 1.5; ctx.stroke();
      }
      ctx.restore();
    },

    // 7. SHINY TEXT: un reflejo de luz que cruza un texto ya visible (no es una entrada: el texto
    // sigue entrando y saliendo con fade, según CLAUDE.md).
    // {x,y, t, font="700 96px Montserrat", align="center", color="#ffffff", shine="#ffffff", base=0.75,
    //  duration=2.6 (s por pasada), gap=1.4, width=0.25 (fracción del ancho del texto), alpha}
    shinyText(ctx, text, o) {
      ctx.save();
      ctx.font = o.font || "700 96px Montserrat";
      ctx.textAlign = o.align || "center"; ctx.textBaseline = "middle";
      ctx.globalAlpha *= o.alpha == null ? 1 : o.alpha;
      const tw = ctx.measureText(text).width;
      const x0 = ctx.textAlign === "center" ? o.x - tw / 2 : ctx.textAlign === "right" ? o.x - tw : o.x;
      const dur = o.duration || 2.6, gap = o.gap == null ? 1.4 : o.gap;
      const k = ((o.t % (dur + gap)) + dur + gap) % (dur + gap) / dur;
      const bw = tw * (o.width || 0.25), cx = lerp(x0 - bw, x0 + tw + bw, ease.inOutSine(clamp(k, 0, 1)));
      const base = o.base == null ? 0.75 : o.base, col = o.color || "#ffffff", sh = o.shine || "#ffffff";
      const g = ctx.createLinearGradient(cx - bw, 0, cx + bw, 0);
      g.addColorStop(0, rgba(col, base)); g.addColorStop(0.5, rgba(sh, 1)); g.addColorStop(1, rgba(col, base));
      ctx.fillStyle = k <= 1 ? g : rgba(col, base);
      ctx.fillText(text, o.x, o.y);
      ctx.restore();
    },

    // 8. MARQUEE: cinta que se desplaza en bucle (titulares, logos, cifras).
    // {t, x=0, y, w, speed=120 (px/s), gap=40, widths=[...] (ancho de cada pieza), reverse, fade=80 (px de desvanecido en bordes)}
    // drawItem(ctx, i, px, y): dibuja la pieza i con su borde izquierdo en px.
    marquee(ctx, o, drawItem) {
      const ws = o.widths, gap = o.gap == null ? 40 : o.gap;
      const total = ws.reduce((s, v) => s + v + gap, 0);
      let off = fract((o.t * (o.speed || 120)) / total) * total;
      if (o.reverse) off = total - off;
      const X = o.x || 0, W = o.w;
      ctx.save();
      ctx.beginPath(); ctx.rect(X, o.y - 2000, W, 4000); ctx.clip();
      for (let px = X - off; px < X + W; px += total) {
        let cur = px;
        ws.forEach((wi, i) => {
          if (cur + wi > X && cur < X + W) {
            const f = o.fade == null ? 80 : o.fade;
            const mid = cur + wi / 2, edge = Math.min(mid - X, X + W - mid);
            ctx.save(); ctx.globalAlpha *= f ? clamp(edge / f, 0, 1) : 1;
            drawItem(ctx, i, cur, o.y);
            ctx.restore();
          }
          cur += wi + gap;
        });
      }
      ctx.restore();
    },

    // 9. SPARKLES: destellos de cuatro puntas que titilan alrededor de algo.
    // {t, x,y,w,h, count=10, color="#ffffff", size=18, period=1.6, seed=7, alpha}
    sparkles(ctx, o) {
      const r = rng(o.seed || 7), n = o.count || 10, col = o.color || "#ffffff";
      ctx.save();
      ctx.globalAlpha *= o.alpha == null ? 1 : o.alpha;
      ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 8;
      for (let i = 0; i < n; i++) {
        const per = (o.period || 1.6) * (0.7 + r() * 0.6), ph = r(), cyc = Math.floor(o.t / per + ph);
        const rr = rng((o.seed || 7) * 977 + i * 131 + cyc * 7919);
        const k = fract(o.t / per + ph);
        const s = (o.size || 18) * (0.5 + rr() * 0.6) * Math.sin(Math.PI * k);
        if (s < 0.5) continue;
        const px = o.x + rr() * o.w, py = o.y + rr() * o.h, rot = rr() * Math.PI;
        ctx.save(); ctx.translate(px, py); ctx.rotate(rot + k * 0.8);
        ctx.beginPath();
        for (let j = 0; j < 8; j++) {
          const a = (j * Math.PI) / 4, rad = j % 2 ? s * 0.18 : s / 2;
          ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        ctx.closePath(); ctx.fill(); ctx.restore();
      }
      ctx.restore();
    },

    // 10. FLICKERING GRID: grilla de puntos que titilan (fondo tecnológico tenue).
    // {t, x=0,y=0,w,h, cell=6, gap=10, color=MAG, maxOpacity=0.25, rate=4 (cambios por s), seed=11, mask=true (se apaga hacia los bordes)}
    flickeringGrid(ctx, o) {
      const cs = o.cell || 6, gp = o.gap || 10, step = cs + gp, col = o.color || MAG;
      const cols = Math.ceil(o.w / step), rows = Math.ceil(o.h / step), mo = o.maxOpacity || 0.25;
      const fr = Math.floor(o.t * (o.rate || 4)), kf = fract(o.t * (o.rate || 4)), seed = o.seed || 11;
      const h = (i, j, f) => { let v = (i * 374761393 + j * 668265263 + f * 2147483647 + seed * 97) | 0; v = Math.imul(v ^ (v >>> 13), 1274126177); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };
      ctx.save();
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        let a = lerp(h(i, j, fr), h(i, j, fr + 1), kf) * mo;
        if (o.mask !== false) {
          const ux = (i + 0.5) / cols * 2 - 1, uy = (j + 0.5) / rows * 2 - 1;
          a *= clamp(1.25 - Math.hypot(ux, uy), 0, 1);
        }
        if (a < 0.01) continue;
        ctx.fillStyle = rgba(col, a);
        ctx.fillRect((o.x || 0) + i * step, (o.y || 0) + j * step, cs, cs);
      }
      ctx.restore();
    },

    // 11. RETRO GRID: suelo de grilla en perspectiva que avanza hacia la cámara.
    // {t, x=0,y=0,w,h, horizon=0.45 (fracción de h), color=MAG, cell=90, speed=0.5 (celdas/s), lines=22, opacity=0.5, alpha}
    retroGrid(ctx, o) {
      const X = o.x || 0, Y = o.y || 0, W = o.w, H = o.h, hy = Y + H * (o.horizon == null ? 0.45 : o.horizon);
      const col = o.color || MAG, op = o.opacity == null ? 0.5 : o.opacity, n = o.lines || 22;
      const depth = H - (hy - Y), cx = X + W / 2;
      ctx.save();
      ctx.globalAlpha *= o.alpha == null ? 1 : o.alpha;
      ctx.beginPath(); ctx.rect(X, hy, W, depth); ctx.clip();
      ctx.lineWidth = 1.5;
      for (let i = -n; i <= n; i++) {
        const bx = cx + i * (o.cell || 90) * 2.2;
        const g = ctx.createLinearGradient(0, hy, 0, Y + H);
        g.addColorStop(0, rgba(col, 0)); g.addColorStop(1, rgba(col, op));
        ctx.strokeStyle = g;
        ctx.beginPath(); ctx.moveTo(cx, hy); ctx.lineTo(bx, Y + H); ctx.stroke();
      }
      const off = fract(o.t * (o.speed == null ? 0.5 : o.speed));
      for (let k = 0; k < 14; k++) {
        const z = (k + 1 - off) / 14;
        const yy = hy + depth * Math.pow(z, 2.2);
        ctx.strokeStyle = rgba(col, op * Math.pow(z, 0.8));
        ctx.beginPath(); ctx.moveTo(X, yy); ctx.lineTo(X + W, yy); ctx.stroke();
      }
      ctx.restore();
    },
  };
  window.MFX = MFX;
})();
