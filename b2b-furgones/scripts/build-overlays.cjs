// Genera una imagen PNG transparente (1080x1920) por cada capa de texto de overlays/overlays.html.
// Uso: node scripts/build-overlays.cjs   (necesita Playwright con Chromium)
const path = require("path");
const fs = require("fs");
const { chromium } = require("playwright");
const { LAYERS } = require("./plan.cjs");

(async () => {
  const root = path.join(__dirname, "..");
  const out = path.join(root, "overlays", "png");
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  await page.goto("file://" + path.join(root, "overlays", "overlays.html"));
  await page.evaluate(() => document.fonts.ready);
  const fam = await page.evaluate(() => [400, 500, 700, 800].map((w) => document.fonts.check(`${w} 40px B2BFont`)));
  console.log("fuente cargada:", fam);
  for (const [id] of LAYERS) {
    await page.evaluate((i) => window.show(i), id);
    await page.screenshot({ path: path.join(out, id + ".png"), omitBackground: true });
    console.log("capa", id);
  }
  await browser.close();
})();
