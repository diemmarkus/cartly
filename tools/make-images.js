// Draws the app icons (PNG) from cartly-icon.svg with Playwright. Run from the repo root:
//   node tools/make-images.js
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "..");
const svg = fs.readFileSync(path.join(ROOT, "cartly-icon.svg"), "utf8");
const mark = svg.replace(/<rect[^>]*\/>/, ""); // the cart alone, for maskable icons with their own padding
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const shot = async (file, size, html) => {
    await p.setViewportSize({ width: size, height: size });
    await p.setContent(`<html><body style="margin:0">${html}</body></html>`);
    await p.screenshot({ path: path.join(ROOT, file), omitBackground: true });
  };
  const plain = s => `<div style="width:${s}px;height:${s}px">${svg.replace("<svg ", `<svg width="${s}" height="${s}" `)}</div>`;
  const mask = s => `<div style="width:${s}px;height:${s}px;background:#52e08d;display:grid;place-items:center">${mark.replace("<svg ", `<svg width="${s * 0.8}" height="${s * 0.8}" `)}</div>`;
  for (const [f, s] of [["icon-192.png", 192], ["icon-512.png", 512], ["apple-touch-icon.png", 180], ["favicon-32.png", 32]]) await shot(f, s, f.startsWith("apple") ? mask(s) : plain(s));
  for (const [f, s] of [["icon-maskable-192.png", 192], ["icon-maskable-512.png", 512]]) await shot(f, s, mask(s));
  // Link preview (WhatsApp, Signal…)
  await p.setViewportSize({ width: 1200, height: 630 });
  await p.setContent(`<html><body style="margin:0;width:1200px;height:630px;background:#f3f5f2;display:flex;align-items:center;justify-content:center;gap:56px;font-family:system-ui,sans-serif">
    ${svg.replace("<svg ", '<svg width="260" height="260" ')}
    <div><div style="font-size:120px;font-weight:800;color:#13201a;letter-spacing:-2px">Cartly</div>
    <div style="font-size:44px;color:#55635c;margin-top:8px">Shop together · Gemeinsam einkaufen</div></div></body></html>`);
  await p.screenshot({ path: path.join(ROOT, "og-image.png") });
  await b.close(); console.log("icons written");
})();
