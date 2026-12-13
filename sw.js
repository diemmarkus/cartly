// Cartly offline cache (service worker).
//
// - The page itself (index.html) comes from the cache right away and is refreshed in
//   the background. When the refreshed copy differs (a new deploy), open pages get a
//   message and offer a reload.
// - Files with a ?v= number (app.js, style.css, the modules) never change under the
//   same URL, so they come straight from the cache. tools/bump-version.py gives every
//   deploy new numbers; old copies are removed as new ones arrive.
// - Fonts, icons and the Firebase SDK (fixed version in its URL) also come from the
//   cache. Data requests (Firestore, sign-in) are never touched here.
// - Everything the page needs (the files it names in <link>/<script>) is fetched into the cache ahead of
//   time: on install, and when a new deploy arrives, before open pages are told about it. So the first
//   start after a visit, and the reload after an update, need no network at all.

const CACHE = "cartly-v2"; // a new name drops every old cached file (e.g. after an icon change)

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(async c => { await c.add("./"); await warm(c, await (await c.match("./")).text()); }).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith("cartly-") && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const ROOT = new URL("./", location).pathname; // "/cartly/"
const APP_PAGES = new Set([ROOT, ROOT + "index.html"]);
const FIREBASE_SDK = /^https:\/\/www\.gstatic\.com\/firebasejs\/\d/;
const STATIC_EXT = /\.(js|css|woff2|png|svg|ico)$/; // not the manifest: Android must always see its current colours

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Only the app's own page; other pages on this site (e.g. the /preview/ try-out copy) load as usual.
  if (req.mode === "navigate") { if (url.origin === location.origin && APP_PAGES.has(url.pathname)) e.respondWith(pageCachedThenRefresh(e)); return; }
  if (url.pathname.startsWith(ROOT + "preview/")) return; // the try-out copy is never cached
  if (FIREBASE_SDK.test(req.url)) { e.respondWith(cacheFirst(req)); return; }
  if (url.origin !== location.origin || !STATIC_EXT.test(url.pathname)) return; // data, APIs: browser as usual
  if (url.searchParams.has("v") || url.pathname.includes("/fonts/")) e.respondWith(cacheFirst(req, true));
  else e.respondWith(staleWhileRevalidate(req));
});

async function pageCachedThenRefresh(e) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match("./");
  const hitCopy = hit?.clone(); // read later, after the browser has consumed hit
  const refresh = fetch(e.request).then(async res => {
    if (!res.ok) return res;
    const fresh = res.clone(), text = await res.clone().text();
    const old = hitCopy ? await hitCopy.text() : null;
    if (old !== null && old !== text) await warm(cache, text).catch(() => {}); // new deploy: fetch its files first
    await cache.put("./", fresh);
    if (old !== null && old !== text) {
      const list = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      list.forEach(c => c.postMessage({ type: "cartly-updated" }));
    }
    return res;
  });
  if (hit) { e.waitUntil(refresh.catch(() => {})); return hit; }
  return refresh; // first visit: nothing cached yet
}

// The app's own files and the Firebase SDK that a page names, fetched into the cache if not there yet.
async function warm(cache, html) {
  const urls = [...html.matchAll(/<(?:link|script)\b[^>]*?\b(?:href|src)="([^"]+)"/g)].map(m => new URL(m[1].replace(/&amp;/g, "&"), self.registration.scope))
    .filter(u => FIREBASE_SDK.test(u.href) || (u.origin === location.origin && STATIC_EXT.test(u.pathname) && (u.searchParams.has("v") || u.pathname.includes("/fonts/"))));
  await Promise.all(urls.map(async u => {
    if (await cache.match(u.href)) return;
    const res = await fetch(u.href, { mode: u.origin === location.origin ? "same-origin" : "cors", credentials: "same-origin" }).catch(() => null);
    if (!res?.ok) return;
    await cache.put(u.href, res);
    if (u.searchParams.has("v")) for (const k of await cache.keys()) { const o = new URL(k.url); if (o.pathname === u.pathname && o.href !== u.href) cache.delete(k); }
  }));
}

async function cacheFirst(req, pruneOldVersions = false) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok || res.type === "opaque") {
    await cache.put(req, res.clone());
    if (pruneOldVersions) {
      const path = new URL(req.url).pathname;
      for (const k of await cache.keys()) {
        const u = new URL(k.url);
        if (u.pathname === path && u.href !== req.url) cache.delete(k);
      }
    }
  }
  return res;
}

async function staleWhileRevalidate(req) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req);
  const update = fetch(req).then(res => { if (res.ok) cache.put(req, res.clone()); return res; }).catch(() => hit);
  return hit || update;
}
