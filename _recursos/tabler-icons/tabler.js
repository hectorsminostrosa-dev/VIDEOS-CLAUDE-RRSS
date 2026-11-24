// Ayudantes para Tabler Icons en videos HyperFrames. Script clásico: cargar después de tabler-icons.js.
//   <script src="../_recursos/tabler-icons/tabler-icons.js"></script>   (o una copia en lib/)
//   <script src="../_recursos/tabler-icons/tabler.js"></script>
// Todo depende solo de los argumentos (nunca del reloj), así el render es exacto cuadro a cuadro.
(function () {
  const D = window.TABLER_DATA;
  const cache = {};
  function paths(name, style) {
    style = style || "outline";
    const s = D[style] && D[style][name];
    if (s == null) throw new Error("Tabler: no existe el ícono '" + name + "' (" + style + ")");
    return s.split("|");
  }
  // Largo de cada trazo (para el efecto de dibujarse). Usa SVG del navegador; se guarda en caché.
  function lengths(name, style) {
    const k = style + ":" + name;
    if (cache[k]) return cache[k];
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.style.cssText = "position:absolute;width:0;height:0;visibility:hidden";
    document.body.appendChild(svg);
    const out = paths(name, style).map((d) => {
      const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
      p.setAttribute("d", d); svg.appendChild(p);
      return p.getTotalLength();
    });
    svg.remove();
    return (cache[k] = out);
  }
  const TABLER = {
    has: (name, style) => !!(D[style || "outline"] || {})[name],
    // Texto SVG para usar en HTML (tarjetas, rótulos). color = currentColor si no se da.
    svg(name, o) {
      o = o || {};
      const style = o.style || "outline", size = o.size || 48, color = o.color || "currentColor";
      const fill = style === "filled";
      const body = paths(name, style).map((d) => `<path d="${d}"/>`).join("");
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" ` +
        (fill ? `fill="${color}" stroke="none"` :
          `fill="none" stroke="${color}" stroke-width="${o.stroke || 1.75}" stroke-linecap="round" stroke-linejoin="round"`) +
        (o.attrs ? " " + o.attrs : "") + `>${body}</svg>`;
    },
    // Dibuja en un canvas 2D. (x, y) = centro. draw: 0..1 hace que el trazo se dibuje (solo outline).
    // glow: radio de brillo en px (0 = sin brillo). alpha: opacidad.
    draw(ctx, name, x, y, o) {
      o = o || {};
      const style = o.style || "outline", size = o.size || 96, k = size / 24;
      const draw = o.draw == null ? 1 : Math.max(0, Math.min(1, o.draw));
      if (draw <= 0) return;
      const ps = paths(name, style);
      ctx.save();
      ctx.globalAlpha *= o.alpha == null ? 1 : o.alpha;
      ctx.translate(x - size / 2, y - size / 2);
      if (o.rotate) { ctx.translate(size / 2, size / 2); ctx.rotate(o.rotate); ctx.translate(-size / 2, -size / 2); }
      ctx.scale(k, k);
      if (o.glow) { ctx.shadowColor = o.glowColor || o.color || "#CA3390"; ctx.shadowBlur = o.glow; }
      if (style === "filled") {
        ctx.fillStyle = o.color || "#fff";
        ps.forEach((d) => ctx.fill(new Path2D(d)));
      } else {
        ctx.strokeStyle = o.color || "#fff";
        ctx.lineWidth = o.stroke || 1.75;   // en unidades del ícono (24 = ancho total)
        ctx.lineCap = "round"; ctx.lineJoin = "round";
        const L = draw < 1 ? lengths(name, style) : null;
        ps.forEach((d, i) => {
          if (L) { ctx.setLineDash([L[i] * draw, L[i] + 1]); ctx.lineDashOffset = 0; }
          ctx.stroke(new Path2D(d));
        });
      }
      ctx.restore();
    },
    // Imagen (para texturas Three.js o drawImage). Devuelve un canvas listo.
    canvas(name, o) {
      o = o || {};
      const px = o.px || 256, pad = o.glow ? o.glow * 1.5 : 0;
      const c = document.createElement("canvas"); c.width = c.height = Math.ceil(px + pad * 2);
      TABLER.draw(c.getContext("2d"), name, c.width / 2, c.height / 2, Object.assign({}, o, { size: px }));
      return c;
    },
  };
  window.TABLER = TABLER;
})();
