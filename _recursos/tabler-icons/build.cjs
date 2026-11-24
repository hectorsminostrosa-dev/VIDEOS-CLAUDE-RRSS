// Regenera tabler-icons.js e indice.json desde el paquete npm @tabler/icons.
// Uso: npm pack @tabler/icons && tar xzf tabler-icons-*.tgz && node build.cjs package
const fs = require("fs"), path = require("path");
const src = process.argv[2] || "package";
const pkg = require(path.resolve(src, "package.json"));
const pack = (f) => {
  const j = require(path.resolve(src, f)), o = {};
  for (const [k, nodes] of Object.entries(j)) o[k] = nodes.map((n) => n[1].d).join("|");
  return o;
};
const data = { version: pkg.version, outline: pack("tabler-nodes-outline.json"), filled: pack("tabler-nodes-filled.json") };
fs.writeFileSync(path.join(__dirname, "tabler-icons.js"),
  "// Tabler Icons " + pkg.version + " (MIT, ver LICENSE). Generado por build.cjs: no editar a mano.\n" +
  "window.TABLER_DATA=" + JSON.stringify(data) + ";\n");
const meta = require(path.resolve(src, "icons.json")), idx = {};
for (const [k, v] of Object.entries(meta)) idx[k] = { c: v.category || "", t: (v.tags || []).join(" "), s: Object.keys(v.styles || {}) };
fs.writeFileSync(path.join(__dirname, "indice.json"), JSON.stringify(idx));
console.log("outline", Object.keys(data.outline).length, "filled", Object.keys(data.filled).length);
