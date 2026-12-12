// Draws the app icons (PNG) from cartly-icon.svg and cartly-maskable.svg with Playwright. Run from the repo root:
//   node tools/make-images.js
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "..");
const svg = fs.readFileSync(path.join(ROOT, "cartly-icon.svg"), "utf8");
const maskable = fs.readFileSync(path.join(ROOT, "cartly-maskable.svg"), "utf8"); // full bleed, mark inside the safe zone
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const shot = async (file, size, html) => {
    await p.setViewportSize({ width: size, height: size });
    await p.setContent(`<html><body style="margin:0">${html}</body></html>`);
    await p.screenshot({ path: path.join(ROOT, file), omitBackground: true });
  };
  const plain = s => `<div style="width:${s}px;height:${s}px">${svg.replace("<svg ", `<svg width="${s}" height="${s}" `)}</div>`;
  const mask = s => `<div style="width:${s}px;height:${s}px">${maskable.replace("<svg ", `<svg width="${s}" height="${s}" `)}</div>`;
  for (const [f, s] of [["icon-192.png", 192], ["icon-512.png", 512], ["favicon-32.png", 32]]) await shot(f, s, plain(s));
  for (const [f, s] of [["icon-maskable-192.png", 192], ["icon-maskable-512.png", 512]]) await shot(f, s, mask(s));
  // Link preview (WhatsApp, Signal…)
  await p.setViewportSize({ width: 1200, height: 630 });
  await p.setContent(`<html><body style="margin:0;width:1200px;height:630px;background:#f5f4f8;display:flex;align-items:center;justify-content:center;gap:56px;font-family:system-ui,sans-serif">
    ${svg.replace("<svg ", '<svg width="260" height="260" ')}
    <div><div style="font-size:128px;font-weight:800;color:#5B21B6;letter-spacing:-4px">cartly</div>
    <div style="font-size:44px;color:#5f5a6b;margin-top:8px">Shop together · Gemeinsam einkaufen</div></div></body></html>`);
  await p.screenshot({ path: path.join(ROOT, "og-image.png") });
  await b.close(); console.log("icons written");
})();
