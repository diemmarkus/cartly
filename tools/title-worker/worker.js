// Cartly title fetcher — a tiny Cloudflare Worker (free plan).
// GET https://<worker>/?url=https://shop.example/product → { "title": "Product name", "image": "https://…/photo.jpg" }
// Reads only the start of the page (og:title, twitter:title or <title>; og:image, twitter:image,
// JSON-LD product image, Amazon's main photo) and keeps nothing.
// Only answers pages served from ALLOWED_ORIGINS, so other sites can't use it.

const ALLOWED_ORIGINS = ["https://diemmarkus.github.io", "http://localhost:8000", "http://ct.local"];
const MAX_BYTES = 300_000, MAX_BYTES_IMAGE = 900_000; // product photos can sit further down than the head

export default {
  async fetch(req) {
    const origin = req.headers.get("Origin") || "";
    const cors = {
      "Access-Control-Allow-Origin": ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0],
      "Access-Control-Allow-Methods": "GET", "Vary": "Origin",
    };
    if (req.method === "OPTIONS") return new Response(null, { headers: cors });
    const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "public, max-age=86400" } });
    if (!ALLOWED_ORIGINS.includes(origin)) return json({ error: "origin" }, 403);

    let target;
    try { target = new URL(new URL(req.url).searchParams.get("url") || ""); } catch { return json({ error: "url" }, 400); }
    if (!/^https?:$/.test(target.protocol)) return json({ error: "url" }, 400);

    try {
      // Some shops answer bots with a wall ("Just a moment...", "Access denied"): then there's nothing to use.
      const r = await read(target, BROWSER_UA);
      if (!r || r.blocked) return json({ title: "", image: "" });
      return json({ title: r.title, image: r.image });
    } catch { return json({ title: "", image: "" }); }
  },
};

const BROWSER_UA = "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Mobile Safari/537.36 CartlyTitleBot";
// Bot walls and error pages: their title would only be wrong, so they give no title and no photo.
const BLOCKED = /just a moment|attention required|access denied|zugriff (blockiert|verweigert)|are you a robot|captcha|forbidden|robot check|seite wurde nicht gefunden|page not found|not found|nicht gefunden/i;

const GENERIC = /^(amazon(\.[a-z.]+)?|(check|look at|see) (this|it|out)\b.*\bamazon\b.*|schau dir .*\bamazon\b.*|.*\b(gefunden|found)\b.*\bamazon\b.*|online-?shop)$/i;
const GENERIC_IMG = /\/share-icons\/|previewdoh|[/_-]logo[^/]*\.(svg|png|jpe?g|webp)(\?|$)|favicon/i;

async function read(target, ua) {
  try {
    const res = await fetch(target.href, { redirect: "follow", headers: {
      "User-Agent": ua, "Accept": "text/html,application/xhtml+xml", "Accept-Language": "de-AT,de;q=0.9,en;q=0.8" } });
    const type = res.headers.get("Content-Type") || "";
    if (res.ok && type.startsWith("image/")) { res.body?.cancel().catch(() => {}); return { title: "", image: res.url || target.href }; }
    if (!type.includes("html")) { res.body?.cancel().catch(() => {}); return { title: "", image: "", blocked: !res.ok }; }
    const reader = res.body.getReader(); let html = "", got = 0; const dec = new TextDecoder();
    // Read up to </head>; if no photo is named there, read on a bit (JSON-LD or the shop's main image).
    while (got < MAX_BYTES_IMAGE) {
      const { done, value } = await reader.read(); if (done) break;
      got += value.length; html += dec.decode(value, { stream: true });
      if (/<\/head>/i.test(html) && (pickImage(html, res.url) || got >= MAX_BYTES)) break;
    }
    reader.cancel().catch(() => {});
    const title = pickTitle(html);
    if (!res.ok || BLOCKED.test(title)) return { title: "", image: "", blocked: true };
    // Some shops (Amazon) give bots only a stand-in: the shop's name and logo, "Check this out on Amazon".
    const site = metaOf(html, "og:site_name").trim().toLowerCase(), image = pickImage(html, res.url || target.href);
    return { title: GENERIC.test(title) || title.toLowerCase() === site ? "" : title, image: GENERIC_IMG.test(image) ? "" : image };
  } catch { return null; }
}

const metaOf = (html, name) => {
  const re = new RegExp(`<meta[^>]+(?:property|name|itemprop)=["']${name}["'][^>]*>`, "i"), tag = html.match(re)?.[0];
  return tag?.match(/content=["']([^"']*)["']/i)?.[1] || "";
};
function pickTitle(html) {
  const meta = name => metaOf(html, name);
  const t = meta("og:title") || meta("twitter:title") || html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1] || "";
  return decode(t).replace(/\s+/g, " ").trim().slice(0, 200);
}
// The product photo: page meta first, then JSON-LD "image", then Amazon's main image. Absolute http(s) only.
function pickImage(html, base) {
  const meta = name => metaOf(html, name);
  let src = meta("og:image:secure_url") || meta("og:image") || meta("og:image:url") || meta("twitter:image") || meta("twitter:image:src") || meta("image")
    || html.match(/<link[^>]+rel=["']image_src["'][^>]*>/i)?.[0]?.match(/href=["']([^"']+)["']/i)?.[1] || "";
  if (!src) {
    for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
      try { src = ldImage(JSON.parse(m[1].trim())); } catch {}
      if (src) break;
    }
  }
  if (!src) src = html.match(/id=["']landingImage["'][^>]*?data-old-hires=["']([^"']+)["']/i)?.[1]
    || html.match(/data-old-hires=["']([^"']+)["'][^>]*?id=["']landingImage["']/i)?.[1]
    || html.match(/id=["']landingImage["'][^>]*?\ssrc=["'](https:[^"']+)["']/i)?.[1] || "";
  if (!src) return "";
  try {
    const u = new URL(decode(src.trim()), base);
    return /^https?:$/.test(u.protocol) && u.href.length <= 600 ? u.href.replace(/^http:/, "https:") : "";
  } catch { return ""; }
}
function ldImage(d, depth = 0) {
  if (!d || depth > 4) return "";
  if (Array.isArray(d)) { for (const x of d) { const s = ldImage(x, depth + 1); if (s) return s; } return ""; }
  if (typeof d !== "object") return "";
  const img = d.image ?? d.thumbnailUrl;
  if (img) { const s = typeof img === "string" ? img : Array.isArray(img) ? (typeof img[0] === "string" ? img[0] : img[0]?.url || img[0]?.contentUrl) : img.url || img.contentUrl; if (s) return s; }
  return ldImage(d["@graph"], depth + 1) || ldImage(d.offers, depth + 1);
}
function decode(s) {
  const named = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", auml: "ä", ouml: "ö", uuml: "ü", Auml: "Ä", Ouml: "Ö", Uuml: "Ü", szlig: "ß", euro: "€", ndash: "–", mdash: "—" };
  return s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
    .replace(/&([a-z]+);/gi, (m, n) => named[n] ?? m);
}
