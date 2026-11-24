// Busca íconos por nombre, categoría o etiqueta (las etiquetas están en inglés).
// Uso: node buscar.cjs truck            node buscar.cjs "money bag"
const idx = require("./indice.json");
const q = process.argv.slice(2).join(" ").toLowerCase().split(/\s+/).filter(Boolean);
if (!q.length) { console.log("Uso: node buscar.cjs <palabras en inglés>"); process.exit(1); }
const hits = [];
for (const [name, v] of Object.entries(idx)) {
  const hay = (name + " " + v.c + " " + v.t).toLowerCase();
  if (!q.every((w) => hay.includes(w))) continue;
  const score = q.reduce((s, w) => s + (name === w ? 10 : name.includes(w) ? 3 : 1), 0);
  hits.push([score, name, v]);
}
hits.sort((a, b) => b[0] - a[0] || a[1].localeCompare(b[1]));
for (const [, name, v] of hits.slice(0, 60)) console.log(name.padEnd(34), (v.s.includes("filled") ? "outline+filled" : "outline").padEnd(15), v.c);
console.log(hits.length + " resultados" + (hits.length > 60 ? " (se muestran 60)" : ""));
