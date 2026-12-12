// Cartly title fetcher — a tiny Cloudflare Worker (free plan).
// GET https://<worker>/?url=https://shop.example/product → { "title": "Product name" }
// Reads only the start of the page (og:title, twitter:title or <title>) and keeps nothing.
// Only answers pages served from ALLOWED_ORIGINS, so other sites can't use it.

const ALLOWED_ORIGINS = ["https://diemmarkus.github.io", "http://localhost:8000", "http://ct.local"];
const MAX_BYTES = 300_000;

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
      const res = await fetch(target.href, { redirect: "follow", headers: {
        "User-Agent": "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Mobile Safari/537.36 CartlyTitleBot",
        "Accept": "text/html,application/xhtml+xml", "Accept-Language": "de-AT,de;q=0.9,en;q=0.8" } });
      if (!(res.headers.get("Content-Type") || "").includes("html")) return json({ title: "" });
      const reader = res.body.getReader(); let html = "", got = 0; const dec = new TextDecoder();
      while (got < MAX_BYTES) {
        const { done, value } = await reader.read(); if (done) break;
        got += value.length; html += dec.decode(value, { stream: true });
        if (/<\/head>/i.test(html)) break;
      }
      reader.cancel().catch(() => {});
      return json({ title: pickTitle(html) });
    } catch { return json({ title: "" }); }
  },
};

function pickTitle(html) {
  const meta = name => {
    const re = new RegExp(`<meta[^>]+(?:property|name)=["']${name}["'][^>]*>`, "i"), tag = html.match(re)?.[0];
    return tag?.match(/content=["']([^"']*)["']/i)?.[1] || "";
  };
  const t = meta("og:title") || meta("twitter:title") || html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1] || "";
  return decode(t).replace(/\s+/g, " ").trim().slice(0, 200);
}
function decode(s) {
  const named = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", auml: "ä", ouml: "ö", uuml: "ü", Auml: "Ä", Ouml: "Ö", Uuml: "Ü", szlig: "ß", euro: "€", ndash: "–", mdash: "—" };
  return s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
    .replace(/&([a-z]+);/gi, (m, n) => named[n] ?? m);
}
