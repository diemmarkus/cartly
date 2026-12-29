import { firebaseConfig, TITLE_API } from "./firebase-config.js?v=95";
import { CATS, CAT_ICON, ALL_ICONS, oneEmoji, guess, relearn, DEFAULT_ICON, parseQuick, parseList, itemKey, splitLink, safeLink, nameFromLink, linkHost } from "./items.js?v=95";
import { t as tr, lang, setLang, locale, catKeyFor } from "./i18n.js?v=95";
import { legalDoc } from "./legal.js?v=95";

const $ = (s, r = document) => r.querySelector(s);
const app = $("#app");
const RECENTS_MAX = 80;
const GROUP_MIN = 5;      // more open items than this → grouped by aisle   // remembered items per list (for suggestions)

/* ---------- busy bar ----------
   A thin bar along the top edge while the app waits on the network (sign-in, data still from
   the phone's cache, a save not yet confirmed). Only after 300 ms, never longer than 20 s. */
const busy = new Map();
const busyBar = document.body.appendChild(Object.assign(document.createElement("div"), { id: "busybar", hidden: true }));
let busyShowT = 0, busyCapT = 0;
function setBusy(key, on) {
  const n = Math.max(0, (busy.get(key) || 0) + (on === true ? 1 : on === false ? -1 : 0));
  if (typeof on === "string") { if (on === "on") busy.set(key, 1); else busy.delete(key); }
  else if (n) busy.set(key, n); else busy.delete(key);
  if (busy.size) {
    if (busyBar.hidden && !busyShowT && !busyCapT) busyShowT = setTimeout(() => {
      busyShowT = 0; busyBar.hidden = false; busyCapT = setTimeout(() => { busyBar.hidden = true; }, 20000);
    }, 300);
  } else { clearTimeout(busyShowT); clearTimeout(busyCapT); busyShowT = busyCapT = 0; busyBar.hidden = true; }
}
const track = (key, p) => { setBusy(key, true); return p.finally(() => setBusy(key, false)); };

/* ---------- Firebase, loaded beside the app ----------
   The app no longer waits for Firebase (about 700 KB of code) and Google's sign-in check before it shows
   anything: it draws the last screen from a copy kept on the phone (see "instant start") and Firebase loads
   in parallel. Until then, references and writes are kept as plain descriptions and done once it is there
   (in order), and listeners start once the sign-in is known. */
const SDK = "https://www.gstatic.com/firebasejs/10.12.2/";
let fs = null, db = null, auth = null, A = null, authKnown = false;
let fbLoaded, authReady;
{ let ok; authReady = new Promise(r => ok = r); authReady.ok = ok; }
const ref = (kind, p) => fs ? fs[kind](db, ...p) : { lazy: kind, p };
const real = r => r?.lazy ? fs[r.lazy](db, ...r.p) : r;
const doc = (_db, ...p) => ref("doc", p);
const collection = (_db, ...p) => ref("collection", p);
const query = (c, ...w) => fs.query(real(c), ...w);
const where = (...a) => fs.where(...a);
const deleteField = () => fs ? fs.deleteField() : { sentinel: "deleteField", a: [] };
const arrayUnion = (...a) => fs ? fs.arrayUnion(...a) : { sentinel: "arrayUnion", a };
const arrayRemove = (...a) => fs ? fs.arrayRemove(...a) : { sentinel: "arrayRemove", a };
const realData = d => d && Object.fromEntries(Object.entries(d).map(([k, v]) => [k, v?.sentinel ? fs[v.sentinel](...v.a) : v]));
const withFs = fn => fs ? fn() : fbLoaded.then(fn);
const setDoc = (r, d, o) => track("save", withFs(() => o ? fs.setDoc(real(r), realData(d), o) : fs.setDoc(real(r), realData(d))));
const updateDoc = (r, d) => track("save", withFs(() => fs.updateDoc(real(r), realData(d))));
const deleteDoc = r => track("save", withFs(() => fs.deleteDoc(real(r))));
const getDoc = r => authReady.then(() => fs.getDoc(real(r)));
const getDocs = r => authReady.then(() => fs.getDocs(real(r)));
// Listeners wait until the sign-in is known (as before); the returned function also cancels one not started yet.
function onSnapshot(r, ...a) {
  if (fs && authKnown) return fs.onSnapshot(real(r), ...a);
  let off = false, u = null;
  authReady.then(() => { if (!off) u = fs.onSnapshot(real(r), ...a); });
  return () => { off = true; u?.(); };
}
const signOut = () => withFs(() => A.signOut(auth));
const signInAnonymously = () => withFs(() => A.signInAnonymously(auth));
const updateProfile = (...a) => withFs(() => A.updateProfile(...a));
const googleProvider = () => new A.GoogleAuthProvider();

let me = null;
let lists = [], unsubLists = null, listsLoaded = false;
let cur = { id: null, list: null, items: [], unsubs: [], loaded: false };
let ui = { cartOpen: false, edit: null, menuOpen: false };
const legalHash = () => (location.hash.match(/^#(imprint|privacy)$/) || [])[1] || null;
ui.legal = legalHash();
let guestName = null;

/* ---------- helpers ---------- */
function h(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (k === "class") e.className = v;
    else if (k === "text") e.textContent = v;
    else e.setAttribute(k, v === true ? "" : v);
  }
  for (const k of kids.flat()) { if (k == null || k === false) continue; e.append(k instanceof Node ? k : document.createTextNode(String(k))); }
  return e;
}
function toast(msg, action) {
  const t = $("#toast"); t.replaceChildren(document.createTextNode(msg)); t.hidden = false; clearTimeout(toast.t);
  if (action) t.append(h("button", { class: "toast-act", onclick: () => { t.hidden = true; action.run(); } }, action.label));
  toast.t = setTimeout(() => t.hidden = true, action ? 5000 : 2400);
}
/* ---------- install as an app (home screen) ----------
   Chrome/Edge/Samsung hand us an install prompt (beforeinstallprompt) once the page qualifies; we keep it
   for the menu item and the one-time card on the home screen. iPhone/iPad Safari has no prompt: there we
   explain Share → Add to Home Screen. */
let installEvt = null;
const standalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const canInstall = () => !standalone() && (!!installEvt || isIOS);
addEventListener("beforeinstallprompt", e => { e.preventDefault(); installEvt = e; if (me && !cur.id) render(); });
addEventListener("appinstalled", () => { installEvt = null; installOff(); render(); });
function installOff() { try { localStorage.setItem("ct-install-off", "1"); } catch {} }
function installCardWanted() { try { return canInstall() && !localStorage.getItem("ct-install-off"); } catch { return false; } }
async function installApp() {
  if (installEvt) {
    const e = installEvt; e.prompt();
    try { if ((await e.userChoice).outcome === "accepted") { installEvt = null; installOff(); } } catch {}
    render();
  } else if (isIOS) toast(tr("install.ios"), { label: "OK", run: () => {} });
}
function installCard() {
  if (!installCardWanted()) return null;
  return h("div", { class: "panel install-card" },
    h("img", { src: "icon-192.png", alt: "", width: 44, height: 44 }),
    h("div", { class: "grow" }, h("b", { text: tr("install.title") }), h("br"), h("span", { class: "muted small", text: tr(isIOS && !installEvt ? "install.ios" : "install.body") })),
    installEvt ? h("button", { class: "primary", onclick: installApp }, tr("install.btn")) : null,
    h("button", { class: "ghost x", "aria-label": tr("install.dismiss"), title: tr("install.dismiss"), onclick: () => { installOff(); render(); } }, iconEl("close", "", 18)));
}

function rid(n = 12) { const a = "abcdefghijkmnpqrstuvwxyz23456789"; let s = ""; for (const x of crypto.getRandomValues(new Uint8Array(n))) s += a[x % a.length]; return s; }
function refCode() { const a = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; let s = ""; for (const x of crypto.getRandomValues(new Uint8Array(6))) s += a[x % a.length]; return s; }
const inviteLink = code => location.origin + location.pathname + "#join-" + code;
const known = msg => Object.assign(new Error(msg), { known: true });
const firstName = () => (me?.displayName || guestName || "").trim().split(/\s+/)[0] || tr("someone");
const memberName = (l, uid) => uid === me?.uid ? tr("you") : (l?.members?.[uid]?.name || tr("someone"));
function svgBtn(attrs, svg) { const b = h("button", attrs); b.innerHTML = svg; return b; }
// One small line-icon set for the whole UI (24px grid, round caps, currentColor), so every control looks alike.
// Item emojis stay emojis; everything else that is chrome uses these.
const IC = {
  back: '<path d="M15 5l-7 7 7 7"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  share: '<circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="M8.2 10.8l7.6-4.1M8.2 13.2l7.6 4.1"/>',
  copy: '<rect x="9" y="9" width="12" height="12" rx="3"/><path d="M5 15V6a3 3 0 0 1 3-3h7"/>',
  link: '<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3.2-3.2a4.5 4.5 0 0 0-6.4-6.4L12 5.6"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3.2 3.2a4.5 4.5 0 0 0 6.4 6.4l1.2-1.2"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  camera: '<path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.2l1.4-2h5.8l1.4 2h1.2A2.5 2.5 0 0 1 20 8.5v8a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5z"/><circle cx="12" cy="12.5" r="3.2"/>',
  plus: '<path d="M12 6v12M6 12h12"/>',
  minus: '<path d="M6 12h12"/>',
  chevron: '<path d="M9 5.5l6.5 6.5L9 18.5"/>',
  archive: '<rect x="3" y="4" width="18" height="5" rx="1.5"/><path d="M5 9v9.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V9M10 13h4"/>',
  basket: '<path d="M3.5 9.5h17l-1.6 8.3a2.5 2.5 0 0 1-2.5 2h-8.8a2.5 2.5 0 0 1-2.5-2z"/><path d="M8 9.5l3-5.5M16 9.5l-3-5.5"/>',
};
function icon(name, size = 20, sw = 2) {
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[name]}</svg>`;
}
function iconEl(name, cls = "", size, sw) { const e = h("span", { class: ("ico " + cls).trim(), "aria-hidden": "true" }); e.innerHTML = icon(name, size, sw); return e; }
const ICON_BACK = icon("back", 22, 2.2), ICON_SHARE = icon("share"), ICON_COPY = icon("copy"), ICON_LINK = icon("link", 18), ICON_CHECK = icon("check", 16, 3);
// Empty-state illustrations (from the logo thread). Inline so they follow the colour tokens in light and dark.
const ART_EMPTY = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 120 120\" width=\"112\" height=\"112\" fill=\"none\" aria-hidden=\"true\"><circle cx=\"60\" cy=\"62\" r=\"50\" fill=\"var(--accent-soft, #ede7fa)\"/><g transform=\"translate(24 40) scale(0.9)\"><path d=\"M0 -9C-3 -12 -12 -11 -12 -1C-12 8 -6 13 -3 12C-1 11.5 1 11.5 3 12C6 13 12 8 12 -1C12 -11 3 -12 0 -9Z\" fill=\"#EF4444\"/><path d=\"M0 -9V-14\" stroke=\"#7a4b24\" stroke-width=\"2.2\" stroke-linecap=\"round\"/><path d=\"M1 -12C3 -17 9 -17 10 -15C8 -12 4 -11 1 -12Z\" fill=\"#22A559\"/><ellipse cx=\"-6\" cy=\"-3\" rx=\"2\" ry=\"3.5\" fill=\"#fff\" opacity=\"0.45\"/></g><g transform=\"translate(100 74) rotate(24) scale(0.85)\"><path d=\"M-6 -8L6 -8L1 18Q0 20 -1 18Z\" fill=\"#F97316\" stroke=\"#F97316\" stroke-width=\"2\" stroke-linejoin=\"round\"/><path d=\"M-3 -2h3M-1 5h3M-2 11h2\" stroke=\"#c2410c\" stroke-width=\"1.6\" stroke-linecap=\"round\"/><path d=\"M0 -8C-2 -14 -7 -17 -9 -16M0 -8C0 -15 1 -19 3 -20M0 -8C3 -13 8 -15 10 -14\" stroke=\"#22A559\" stroke-width=\"2.6\" stroke-linecap=\"round\" fill=\"none\"/></g><g transform=\"translate(8 10)\"><path d=\"M38 40V33a12 12 0 0 1 24 0v7\" stroke=\"var(--accent, #5B21B6)\" stroke-width=\"5\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M24 40H76L71 82Q70.5 86 66.5 86H33.5Q29.5 86 29 82Z\" fill=\"var(--accent, #5B21B6)\" stroke=\"var(--accent, #5B21B6)\" stroke-width=\"3\" stroke-linejoin=\"round\"/><path d=\"M50 76C39 72 39 57 50 50C61 57 61 72 50 76Z\" fill=\"#ffffff\"/><path d=\"M50 76V60\" stroke=\"var(--accent, #5B21B6)\" stroke-width=\"2.5\" stroke-linecap=\"round\"/></g><circle cx=\"89\" cy=\"34\" r=\"15\" fill=\"#22A559\" stroke=\"var(--surface, #ffffff)\" stroke-width=\"4\"/><path d=\"M89 27v14M82 34h14\" stroke=\"#ffffff\" stroke-width=\"4\" stroke-linecap=\"round\"/></svg>";
const ART_DONE = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 120 120\" width=\"112\" height=\"112\" fill=\"none\" aria-hidden=\"true\"><circle cx=\"60\" cy=\"62\" r=\"50\" fill=\"var(--accent-soft, #ede7fa)\"/><circle cx=\"20\" cy=\"44\" r=\"3\" fill=\"#EF4444\"/><circle cx=\"108\" cy=\"66\" r=\"3\" fill=\"#F5B841\"/><circle cx=\"28\" cy=\"98\" r=\"2.5\" fill=\"#22A559\"/><circle cx=\"14\" cy=\"70\" r=\"2.5\" fill=\"#F97316\"/><circle cx=\"104\" cy=\"52\" r=\"2.5\" fill=\"#22A559\"/><rect x=\"96\" y=\"14\" width=\"6\" height=\"6\" rx=\"1.5\" fill=\"#F97316\" transform=\"rotate(20 99 17)\"/><rect x=\"18\" y=\"20\" width=\"5\" height=\"5\" rx=\"1.5\" fill=\"#F5B841\" transform=\"rotate(-15 20 22)\"/><g transform=\"translate(8 10)\"><g transform=\"rotate(-18 44 30)\"><rect x=\"37\" y=\"4\" width=\"13\" height=\"44\" rx=\"6.5\" fill=\"#F5B841\"/><path d=\"M40 14l7 -3M40 23l7 -3M40 32l7 -3\" stroke=\"#C98A3E\" stroke-width=\"2.2\" stroke-linecap=\"round\"/></g><path d=\"M58 42C54 30 58 18 66 14C70 24 68 36 62 42Z\" fill=\"#22A559\"/><path d=\"M64 42C64 30 72 22 80 22C80 32 74 40 68 42Z\" fill=\"#15803D\"/><g transform=\"translate(32 30) rotate(-28) scale(0.9)\"><path d=\"M-6 -8L6 -8L1 18Q0 20 -1 18Z\" fill=\"#F97316\" stroke=\"#F97316\" stroke-width=\"2\" stroke-linejoin=\"round\"/><path d=\"M-3 -2h3M-1 5h3M-2 11h2\" stroke=\"#c2410c\" stroke-width=\"1.6\" stroke-linecap=\"round\"/><path d=\"M0 -8C-2 -14 -7 -17 -9 -16M0 -8C0 -15 1 -19 3 -20M0 -8C3 -13 8 -15 10 -14\" stroke=\"#22A559\" stroke-width=\"2.6\" stroke-linecap=\"round\" fill=\"none\"/></g></g><g transform=\"translate(8 10)\"><path d=\"M38 40V33a12 12 0 0 1 24 0v7\" stroke=\"var(--accent, #5B21B6)\" stroke-width=\"5\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M24 40H76L71 82Q70.5 86 66.5 86H33.5Q29.5 86 29 82Z\" fill=\"var(--accent, #5B21B6)\" stroke=\"var(--accent, #5B21B6)\" stroke-width=\"3\" stroke-linejoin=\"round\"/><path d=\"M50 76C39 72 39 57 50 50C61 57 61 72 50 76Z\" fill=\"#ffffff\"/><path d=\"M50 76V60\" stroke=\"var(--accent, #5B21B6)\" stroke-width=\"2.5\" stroke-linecap=\"round\"/></g><circle cx=\"90\" cy=\"88\" r=\"14\" fill=\"#22A559\" stroke=\"var(--surface, #ffffff)\" stroke-width=\"4\"/><path d=\"M83.5 88.5l4.5 4.5 8.5-9\" stroke=\"#ffffff\" stroke-width=\"4\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>";

/* ---------- lists ---------- */
function watchLists() {
  unsubLists?.();
  unsubLists = onSnapshot(query(collection(db, "lists"), where("memberUids", "array-contains", me.uid)), { includeMetadataChanges: true }, s => {
    if (s.empty && s.metadata?.fromCache && lists.length) return;
    lists = s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (b.touchedAt || b.createdAt || 0) - (a.touchedAt || a.createdAt || 0));
    if (!s.metadata?.fromCache) lists.forEach(syncMyMember);
    if (lists.length || !s.metadata?.fromCache) listsLoaded = true;
    setBusy("lists", s.metadata?.fromCache ? "on" : "off");
    if (!cur.id) render();
  }, () => { setBusy("lists", "off"); toast(tr("err.loadLists")); });
}
/* ---------- tabs: Lists · + · List ----------
   "Lists" is the overview with create/join, "List" is the list you used last (remembered on this
   device). They work like a navigation stack: opening a list slides it in from the right over the
   overview, going back slides it out to the right again. The raised + adds to the current list.
   Swipe sideways to switch (finger to the left opens the list, to the right goes back). */
const LAST_KEY = "ct-last";
const lastListId = () => { try { return localStorage.getItem(LAST_KEY) || null; } catch { return null; } };
const setLastList = id => { try { id ? localStorage.setItem(LAST_KEY, id) : localStorage.removeItem(LAST_KEY); } catch {} };
const lastList = () => { const id = lastListId(); return id && (!listsLoaded || lists.some(l => l.id === id)) ? id : null; };
let navAnim = null; // "push" (a list opens) | "pop" (back to Lists): played by the next render()
function goTab(tab) {
  if (tab === "list") { const id = cur.id || lastList(); if (!id) return; if (cur.id !== id) openList(id); }
  else { if (!cur.id) return; goHome(); }
}
function plusAction() {
  if (cur.id) return openAdd();
  openNewList();
}
const TAB_LIST = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/></svg>';
const TAB_LISTS = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="6" rx="2"/><rect x="3" y="14" width="18" height="6" rx="2"/></svg>';
const TAB_PLUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
function tabbar() {
  const lid = cur.id || lastList(), lname = (cur.id ? cur.list?.name : lists.find(l => l.id === lid)?.name) || tr("tab.list");
  const tab = (key, label, svg, on, onclick, disabled) => {
    const a = h("button", { class: "tab", "data-tab": key, "aria-current": on ? "page" : null, disabled: disabled || null, onclick }, h("span", { class: "tab-ico" }), h("span", { class: "tab-lbl", text: label }));
    a.querySelector(".tab-ico").innerHTML = svg; return a;
  };
  const plus = h("button", { class: "tab tab--add", "data-tab": "add", "aria-label": cur.id ? tr("add.title") : me?.isAnonymous ? tr("home.joinTitle") : tr("home.newList"), "aria-current": ui.adding || ui.newList ? "page" : null, onclick: plusAction }, h("span", { class: "tab__plus" }));
  plus.querySelector(".tab__plus").innerHTML = TAB_PLUS;
  return h("nav", { class: "tabbar", id: "tabbar", "aria-label": tr("tab.nav") },
    tab("lists", tr("tab.lists"), TAB_LISTS, !cur.id, () => goTab("lists")),
    plus,
    tab("list", lname, TAB_LIST, !!cur.id, () => goTab("list"), !lid));
}
// Swipe sideways between the two tabs — not on item rows (they swipe to delete/edit), inputs, sheets or menus.
let tswipe = null;
document.addEventListener("touchstart", e => {
  tswipe = null;
  if (!me || ui.legal || ui.share || ui.adding || ui.newList || ui.edit || e.touches.length !== 1) return;
  if (e.target.closest?.(".swipe, input, textarea, select, .tabbar, .menu, .sheet-wrap, .sugs")) return;
  const t = e.touches[0]; tswipe = { x: t.clientX, y: t.clientY, t: Date.now() };
}, { passive: true });
document.addEventListener("touchend", e => {
  if (!tswipe) return; const t = e.changedTouches[0], dx = t.clientX - tswipe.x, dy = t.clientY - tswipe.y, dt = Date.now() - tswipe.t; tswipe = null;
  if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.5 || dt > 700) return;
  if (dx < 0 && !cur.id) goTab("list");       // finger to the left → the tab on the right (the list)
  else if (dx > 0 && cur.id) goTab("lists");  // finger to the right → back to Lists
}, { passive: true });

/* ---------- people on a list ----------
   Each list keeps its members' first name and Google photo (members.{uid}), so everyone sees
   everyone's avatar. Your own entry is brought up to date once per session when your lists load. */
const myPhoto = () => me && !me.isAnonymous ? (me.photoURL || (me.providerData || []).find(p => p?.photoURL)?.photoURL || "") : "";
const myMember = () => ({ name: firstName(), ...(myPhoto() ? { photo: myPhoto() } : {}) });
const synced = new Set();
function syncMyMember(l) {
  if (!me || synced.has(l.id)) return; synced.add(l.id);
  const mine = l.members?.[me.uid] || {}, want = myMember();
  if (mine.name === want.name && (mine.photo || "") === (want.photo || "")) return;
  updateDoc(doc(db, "lists", l.id), { [`members.${me.uid}`]: want }).catch(() => {});
}
const AV_COLORS = ["#7c3aed", "#0f9d8a", "#d9480f", "#c2255c", "#1971c2", "#5c940d", "#e67700"];
function personAvatar(l, uid) {
  const m = l.members?.[uid] || {}, name = m.name || "?";
  const color = AV_COLORS[[...uid].reduce((a, c) => a + c.charCodeAt(0), 0) % AV_COLORS.length];
  const fallback = () => h("span", { class: "pav", style: `background:${color}`, title: name, text: initials(name) });
  if (!m.photo) return fallback();
  const img = h("img", { class: "pav", src: m.photo, alt: "", title: name, referrerpolicy: "no-referrer", loading: "lazy" });
  img.addEventListener("error", () => img.replaceWith(fallback()), { once: true });
  return img;
}
// Overlapping avatars, you first; beyond `max` a "+N" chip.
function peopleStack(l, max = 4) {
  const uids = [...(l.memberUids || [])].sort((a, b) => (b === me?.uid) - (a === me?.uid));
  const shown = uids.length > max ? uids.slice(0, max - 1) : uids;
  return h("span", { class: "pstack", "aria-label": uids.map(u => memberName(l, u)).join(", ") },
    shown.map(u => personAvatar(l, u)), uids.length > shown.length ? h("span", { class: "pav more", text: "+" + (uids.length - shown.length) }) : null);
}

/* ---------- list photo ----------
   A small square JPEG (256 px, ~30 KB) kept in the list document as a data URL: no Firebase Storage,
   which would need the paid plan. Set by tapping the list's picture or title; anyone on the list can. */
async function shrinkPhoto(file, size = 256) {
  const img = await createImageBitmap(file).catch(() => null) || await new Promise((ok, no) => {
    const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = URL.createObjectURL(file);
  });
  const side = Math.min(img.width, img.height), c = document.createElement("canvas"); c.width = c.height = size;
  c.getContext("2d").drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size); // centre crop
  for (const q of [.82, .7, .55]) { const url = c.toDataURL("image/jpeg", q); if (url.length < 90000) return url; }
  throw new Error("too big");
}
function pickListPhoto(l) {
  const inp = h("input", { type: "file", accept: "image/*", hidden: true });
  inp.addEventListener("change", async () => {
    const f = inp.files?.[0]; inp.remove(); if (!f) return;
    try { const photo = await shrinkPhoto(f); if (cur.list?.id === l.id) { cur.list = { ...cur.list, photo }; render(); } await updateDoc(doc(db, "lists", l.id), { photo }); }
    catch { toast(tr("photo.failed")); }
  });
  document.body.append(inp); inp.click();
}
async function removeListPhoto(l) {
  if (cur.list?.id === l.id) { cur.list = { ...cur.list }; delete cur.list.photo; render(); }
  await updateDoc(doc(db, "lists", l.id), { photo: deleteField() }).catch(() => toast(tr("photo.failed")));
}
// The list's picture: its photo, or the cart on a soft tile.
// The list title and the ⋯ button open the settings panel right under the title, and scroll it into view.
function openSettings() {
  ui.settings = !ui.settings; render();
  if (ui.settings) document.getElementById("settings")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
}
function listAvatar(l, cls = "list-ico") {
  if (l.photo) return h("img", { class: cls + " photo", src: l.photo, alt: "" });
  return h("span", { class: cls + " blank", "aria-hidden": "true" }, iconEl("basket", "", cls === "list-ico" ? 28 : 22, 1.8));
}

// anim: false when the app starts on a list (nothing to slide from)
function openList(id, anim = true) {
  if (anim && !cur.id && me) { navAnim = "push"; homeScroll = scrollY; }
  closeList(); setLastList(id);
  cur.id = id; cur.list = lists.find(l => l.id === id) || null;
  if (location.hash !== "#list-" + id) location.hash = "list-" + id;
  listenList();
  render();
}
// Redraw for live updates: the first one at once, a burst (an imported list is confirmed item by item)
// at most every 150 ms, so it doesn't keep the phone busy.
let liveT = 0, liveAt = 0;
function liveRender() {
  if (liveT) return;
  const go = () => { liveT = 0; liveAt = Date.now(); render(); }, wait = liveAt + 150 - Date.now();
  if (wait > 0) liveT = setTimeout(go, wait); else go();
}
function listenList() {
  const id = cur.id;
  setBusy("items", "on");
  cur.unsubs.push(onSnapshot(doc(db, "lists", id), s => {
    if (!s.exists() && s.metadata?.fromCache) return;
    cur.list = s.exists() ? { id: s.id, ...s.data() } : null; if (!cur.list) { cur.missing = true; setLastList(null); } liveRender();
  }, () => { cur.missing = true; setLastList(null); render(); }));
  cur.unsubs.push(onSnapshot(collection(db, "lists", id, "items"), { includeMetadataChanges: true }, s => {
    setBusy("items", s.metadata?.fromCache ? "on" : "off");
    if (s.empty && s.metadata?.fromCache && (!cur.loaded || cur.fromSnap)) return;
    cur.items = s.docs.map(d => freshItem({ id: d.id, ...d.data() })); cur.loaded = true; cur.fromSnap = false; liveRender();
  }, () => setBusy("items", "off")));
}
function closeList() { settling.clear(); clearTimeout(settleT); setBusy("items", "off"); cur.unsubs.forEach(u => u()); cur = { id: null, list: null, items: [], unsubs: [], loaded: false }; ui.cartOpen = false; ui.edit = null; ui.settings = false; ui.adding = false; ui.newList = false; ui.justAdded = []; }
function goHome() { if (cur.id) navAnim = "pop"; closeList(); history.replaceState(null, "", location.pathname); render(); }

async function createList(name) {
  let code = refCode();
  for (let i = 0; i < 5 && (await getDoc(doc(db, "codes", code))).exists(); i++) code = refCode();
  const id = rid(20), now = Date.now();
  await setDoc(doc(db, "lists", id), { name, code, createdBy: me.uid, createdAt: now, touchedAt: now,
    members: { [me.uid]: myMember() }, memberUids: [me.uid], recents: {} });
  await setDoc(doc(db, "codes", code), { listId: id });
  openList(id);
}
async function joinByCode(code) {
  code = code.toUpperCase().trim();
  const c = await getDoc(doc(db, "codes", code));
  if (!c.exists()) throw known(tr("err.noCode"));
  const listId = c.data().listId;
  if (!lists.some(l => l.id === listId)) {
    try { await updateDoc(doc(db, "lists", listId), { memberUids: arrayUnion(me.uid), [`members.${me.uid}`]: myMember() }); }
    catch { throw known(tr("err.noCodeDeleted")); }
  }
  openList(listId);
}
async function deleteList(l) {
  // Also from the archive, where the list isn't open: then its items are fetched first.
  const id = l.id, open = cur.id === id;
  const items = open ? cur.items.map(i => i.id) : await getDocs(collection(db, "lists", id, "items")).then(s => s.docs.map(d => d.id)).catch(() => []);
  if (lastListId() === id) setLastList(null);
  if (open) { closeList(); goHome(); } else { lists = lists.filter(x => x.id !== id); render(); }
  for (const i of items) await deleteDoc(doc(db, "lists", id, "items", i)).catch(() => {});
  await deleteDoc(doc(db, "lists", id)); toast(tr("del.done", { name: l.name }));
}
async function leaveList(l) {
  const id = l.id;
  if (lastListId() === id) setLastList(null);
  if (cur.id === id) { closeList(); goHome(); } else { lists = lists.filter(x => x.id !== id); render(); }
  await updateDoc(doc(db, "lists", id), { memberUids: (l.memberUids || []).filter(u => u !== me.uid), [`members.${me.uid}`]: deleteField() });
}
async function renameList(l, name) { name = name.trim(); if (name && name !== l.name) await updateDoc(doc(db, "lists", l.id), { name }); }

/* ---------- items ---------- */
const openItems = () => cur.items.filter(i => !i.done);
const doneItems = () => cur.items.filter(i => i.done).sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0));
const onList = key => cur.items.find(i => !i.done && itemKey(i.name) === key);
// Remember what gets added, shared on the list: frequent items come back as one-tap suggestions,
// and an aisle or icon someone picked by hand sticks for next time.
// Firestore field paths can't hold some characters, so the key used under "recents" swaps them for spaces.
const recKey = name => itemKey(name).replace(/[.~*/\[\]`]/g, " ");
function recentFor(name) { return cur.list?.recents?.[recKey(name)] || null; }
function rememberUpd(items, bump = true) {
  items = [].concat(items);
  const recents = cur.list?.recents || {}, upd = {}, keys = new Set();
  for (const item of items) {
    const k = recKey(item.name), r = recents[k] || { n: 0 }; keys.add(k);
    upd[`recents.${k}`] = { name: item.name, cat: item.cat, icon: item.icon, ...(item.link ? { link: item.link } : {}), ...(item.link && item.img ? { img: item.img } : {}), n: (r.n || 0) + (bump ? 1 : 0), last: Date.now() };
  }
  // Keep the list document small: forget the least used items beyond RECENTS_MAX.
  const old = Object.entries(recents).filter(([key]) => !keys.has(key)), over = old.length + keys.size - RECENTS_MAX;
  if (over > 0) for (const [key] of old.sort((a, b) => (a[1].n - b[1].n) || (a[1].last - b[1].last)).slice(0, over)) upd[`recents.${key}`] = deleteField();
  return upd;
}
// Parse what was typed in the add sheet: "{qty} {name} {link}" in any order; a link alone names itself.
function parseEntry(text) {
  const { text: rest, link } = splitLink(text);
  const { name, qty } = parseQuick(rest || (link ? nameFromLink(link) : ""));
  return { name, qty, link, fromLink: !rest && !!link };
}
/* ---------- page titles and product photos for links ----------
   For an item with a link we ask the title fetcher (TITLE_API, see tools/title-worker) for the page's
   title and product photo. The photo (item.img) shows where the emoji would be. A link pasted without
   a name first gets a name from its address, then the page's real title, unless someone changed the
   name in the meantime. Shop names after " | " or " – " are dropped. */
const metaCache = new Map();
async function fetchMeta(link) {
  if (!TITLE_API || !link) return { title: "", image: "", icon: "" };
  if (metaCache.has(link)) return metaCache.get(link);
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 8000);
  try {
    const r = await fetch(TITLE_API.replace(/\/$/, "") + "/?url=" + encodeURIComponent(link), { signal: ctl.signal });
    const j = r.ok ? await r.json() : {}, m = { title: cleanTitle(j.title), image: safeLink(j.image) || "", icon: safeLink(j.icon) || "" };
    if (r.ok) metaCache.set(link, m); return m;
  } catch { return { title: "", image: "", icon: "" }; } finally { clearTimeout(timer); }
}
const fetchTitle = async link => (await fetchMeta(link)).title;
// Stand-in titles that say nothing about the product.
const GENERIC_TITLE = /^(amazon(\.[a-z.]+)?|(check|look at|see) (this|it|out)\b.*\bamazon\b.*|schau dir .*\bamazon\b.*|.*\b(gefunden|found)\b.*\bamazon\b.*)$/i;
const cleanTitle = t => String(t || "").split(/\s+[|–—·]\s+|\s+-\s+|\s+:\s+(?=[^:]*$)/)[0].replace(/\s+/g, " ").trim().replace(GENERIC_TITLE, "").replace(/\s+(online\s+)?(bestellen|kaufen|günstig kaufen|buy online|order online)$/i, "").slice(0, 60);
async function enrichFromLink(listId, id, autoName, link, rename) {
  const { title, image, icon } = await fetchMeta(link);
  // No product photo (shops like Amazon or Müller don't give one out): the shop's icon instead of the emoji.
  const host = linkHost(link), pic = image || icon || (TITLE_API && host ? TITLE_API.replace(/\/$/, "") + "/icon?host=" + encodeURIComponent(host) : "");
  const now = cur.id === listId ? cur.items.find(i => i.id === id) : null;
  if (cur.id === listId && (!now || now.link !== link)) return; // deleted or link changed meanwhile
  const upd = {};
  if (pic && now?.img !== pic) upd.img = pic;
  if (rename && title && title !== autoName && (!now || now.name === autoName)) {
    upd.name = title;
    if (now && now.cat === "other") { const g = guess(title); upd.cat = g.cat; upd.icon = g.icon; }
  }
  if (!Object.keys(upd).length) return;
  if (now) { cur.items = cur.items.map(i => i.id === id ? { ...i, ...upd } : i); render(); }
  await updateDoc(doc(db, "lists", listId, "items", id), upd).catch(() => {});
  if (upd.img && now) await updateDoc(doc(db, "lists", listId), rememberUpd({ ...now, ...upd }, false)).catch(() => {});
}
// The item's picture: the product photo when it has one (falls back to the emoji if it won't load).
const badPics = new Set(); // photos that didn't load: emoji from then on, no retry on every redraw
function itemPic(i, cls = "item-ico") {
  const emoji = i.icon || CAT_ICON[i.cat] || "🛒", src = i.img && safeLink(i.img);
  if (!src || badPics.has(src)) return h("span", { class: cls, "aria-hidden": "true", text: emoji });
  const img = h("img", { class: "pic", src, alt: "", loading: "lazy", decoding: "async", referrerpolicy: "no-referrer", draggable: "false" });
  const box = h("span", { class: cls + " has-pic", "aria-hidden": "true" }, img);
  img.onerror = () => { badPics.add(src); box.classList.remove("has-pic"); box.textContent = emoji; };
  return box;
}
/* ---------- your own emojis ----------
   An emoji picked by hand is remembered for that item name, so a word Cartly doesn't know only needs
   it once: on the list under "icons" (shared with everyone on it, never forgotten like recents are),
   and every list you're on counts, so family members on another list get it too. Also on this phone
   (localStorage) for lists without it yet. Picking the built-in emoji again forgets it.
   Order when adding: picked now > this list > this list's recents > your other lists > this phone > vocabulary. */
const ICONS_KEY = "ct-icons", ICONS_MAX = 400;
const myIcons = () => { try { return JSON.parse(localStorage.getItem(ICONS_KEY)) || {}; } catch { return {}; } };
function rememberMyIcon(name, icon) {
  const k = itemKey(name); if (!k || !icon) return;
  const m = myIcons(); if (icon === guess(name).icon) delete m[k]; else m[k] = icon;
  const keys = Object.keys(m); if (keys.length > 300) delete m[keys[0]]; // keep it small
  try { localStorage.setItem(ICONS_KEY, JSON.stringify(m)); } catch {}
}
// Firestore update for the list's shared emoji memory (and the same change locally, so it shows at once).
function iconUpd(l, name, icon) {
  const k = recKey(name); if (!l || !k.trim() || !icon) return {};
  const icons = { ...(l.icons || {}) }, upd = {};
  if (icon === guess(name).icon) { if (!(k in icons)) return {}; delete icons[k]; upd[`icons.${k}`] = deleteField(); }
  else {
    if (icons[k] === icon) return {};
    icons[k] = icon; upd[`icons.${k}`] = icon;
    const keys = Object.keys(icons); if (keys.length > ICONS_MAX) { delete icons[keys[0]]; upd[`icons.${keys[0]}`] = deleteField(); }
  }
  l.icons = icons; return upd;
}
const sharedIcon = (k, l) => l?.icons?.[k] || lists.find(x => x.id !== l?.id && x.icons?.[k])?.icons[k];
function iconFor(name, r) {
  const k = recKey(name), g = guess(name).icon;
  return cur.list?.icons?.[k] || (r?.icon && r.icon !== g && r.icon !== DEFAULT_ICON ? r.icon : "") || sharedIcon(k, cur.list) || myIcons()[itemKey(name)] || g;
}
// The picker: a grid of the vocabulary's emojis plus a field for any emoji from the keyboard.
function iconPicker(current, onPick) {
  const grid = h("div", { class: "icon-picks", role: "listbox", "aria-label": tr("edit.icon") });
  const mark = ic => grid.querySelectorAll(".icon-pick").forEach(b => { b.classList.toggle("on", b.textContent === ic); b.setAttribute("aria-selected", String(b.textContent === ic)); });
  const icons = [...new Set([current, ...ALL_ICONS].filter(Boolean))];
  grid.append(...icons.map(ic => h("button", { type: "button", class: "icon-pick" + (ic === current ? " on" : ""), role: "option", "aria-selected": String(ic === current), onpointerdown: e => e.preventDefault(),
    onclick: () => { mark(ic); onPick(ic); } }, ic)));
  const own = h("input", { class: "icon-own", type: "text", inputmode: "text", maxlength: 16, placeholder: tr("icon.typeOwn"), "aria-label": tr("icon.typeOwn"), autocomplete: "off",
    oninput: e => { const ic = oneEmoji(e.target.value); if (ic) { e.target.value = ""; if (!icons.includes(ic)) { grid.prepend(h("button", { type: "button", class: "icon-pick", role: "option", onclick: () => { mark(ic); onPick(ic); } }, ic)); icons.unshift(ic); } mark(ic); onPick(ic); } } });
  return h("div", { class: "icon-picker" }, h("div", { class: "icon-grid" }, grid), own);
}

/* ---------- categories: built-in aisles plus your own ----------
   A category is either a built-in aisle key ("dairy") or a name you typed ("Drogerie Müller").
   Typed names that match a built-in aisle in either language map to it. Picked categories are
   remembered like emojis: on the list (recents) and on this phone (ct-cats). */
const CATS_KEY = "ct-cats";
const catLabel = c => CATS.includes(c) ? tr("cat." + c) : (c || tr("cat.other"));
const catFromInput = v => { v = String(v || "").trim().replace(/\s+/g, " ").slice(0, 30); return v ? (catKeyFor(v) || v) : ""; };
const myCats = () => { try { return JSON.parse(localStorage.getItem(CATS_KEY)) || {}; } catch { return {}; } };
function rememberMyCat(name, cat) {
  const k = itemKey(name); if (!k || !cat) return;
  const m = myCats(); if (cat === guess(name).cat) delete m[k]; else m[k] = cat;
  const keys = Object.keys(m); if (keys.length > 300) delete m[keys[0]];
  try { localStorage.setItem(CATS_KEY, JSON.stringify(m)); } catch {}
}
// An own category with the name of a (newer) built-in one is that one ("Reise" typed before Travel existed).
const freshItem = i => { i = relearn(i); const cat = i.cat && catFromInput(i.cat); return cat && cat !== i.cat ? { ...i, cat } : i; };
// A remembered "Other" with the default icon only means the word wasn't known then: ask the vocabulary again.
const unknownThen = r => (r.cat || "other") === "other" && (r.icon || DEFAULT_ICON) === DEFAULT_ICON;
const catFor = (name, r) => (r?.cat && !unknownThen(r) && catFromInput(r.cat)) || myCats()[itemKey(name)] || guess(name).cat;
// Your own categories in use on this list (items + remembered), for the suggestions.
const customCats = () => [...new Set([...cur.items.map(i => i.cat), ...Object.values(cur.list?.recents || {}).map(r => r.cat), ...Object.values(myCats())].map(catFromInput)
  .filter(c => c && !CATS.includes(c)))].sort((a, b) => a.localeCompare(b, locale()));
// A text field with suggestions: while it has focus, matching options show as chips below it (no
// <datalist>: on Android that draws a dropdown arrow and a strip above the keyboard). Typing filters,
// tapping one fills the field (and calls onPick). Updated in place, no redraw, so the keyboard stays up.
function sugField(input, options, here = new Set(), onPick) {
  const box = h("div", { class: "cat-list cat-sugs", role: "listbox", "aria-label": input.getAttribute("aria-label"), hidden: true });
  let typed = false; // on focus show everything (the field holds the current value); filter once you type
  const show = e => {
    typed = e?.type === "input" || (typed && e?.type !== "focus");
    const val = input.value.trim().toLowerCase(), q = typed ? val : "";
    const opts = options().filter(o => { const l = o.toLowerCase(); return (!q || l.includes(q)) && l !== val; }).slice(0, 12);
    box.replaceChildren(...opts.map(o => h("button", { type: "button", class: "chip" + (here.has(o) ? " here" : ""), role: "option", onpointerdown: e => e.preventDefault(),
      onclick: () => { input.value = o; box.hidden = true; onPick?.(o); } }, o)));
    box.hidden = !opts.length;
  };
  input.addEventListener("focus", show); input.addEventListener("input", show);
  input.addEventListener("blur", () => setTimeout(() => { box.hidden = true; }, 150));
  return box;
}

// Category field: built-in aisles (this list's first) and your own. Returns [input, suggestions].
function catField(id, value, label, onPick) {
  const input = h("input", { id, name: id, value: value ? catLabel(value) : "", maxlength: 30, placeholder: tr("cat.typePh"), "aria-label": label, autocomplete: "off", autocapitalize: "sentences" });
  const { onList, all } = catOptions();
  return [input, sugField(input, () => all.map(catLabel), new Set([...onList].map(catLabel)), onPick)];
}

async function addItem(text, pickedIcon, pickedCat) {
  const { name, qty, link: typedLink, fromLink } = parseEntry(text); if (!name) return;
  const k = itemKey(name), dup = onList(k);
  if (dup) { // already on the list: update amount / link instead of a second row
    const upd = {}; if (qty && qty !== dup.qty) upd.qty = qty; if (typedLink && typedLink !== dup.link) upd.link = typedLink;
    if (upd.link) upd.img = "";
    if (Object.keys(upd).length) await updateDoc(doc(db, "lists", cur.id, "items", dup.id), upd);
    if (upd.link) enrichFromLink(cur.id, dup.id, dup.name, upd.link, false);
    ui.justAdded = [...(ui.justAdded || []), tr("item.alreadyShort", { name: dup.name })]; render(); revealItem(dup.id); return;
  }
  const r = recentFor(name), g = guess(name);
  const item = { name: name.charAt(0).toLocaleUpperCase(locale()) + name.slice(1), qty, cat: pickedCat || catFor(name, r), icon: pickedIcon || iconFor(name, r), done: false, at: Date.now(), by: me.uid };
  if (pickedIcon) rememberMyIcon(name, pickedIcon);
  if (pickedCat) { rememberMyCat(name, pickedCat); item.catSet = true; }
  const link = typedLink || safeLink(r?.link); if (link) item.link = link; // a remembered link comes back with the item
  if (link && link === safeLink(r?.link) && safeLink(r?.img) && !pickedIcon) item.img = r.img; // and its photo
  if (r?.name && itemKey(r.name) === k) item.name = r.name; // keep the spelling the list already uses
  const id = rid(16), l = cur.list;
  cur.items = [...cur.items, { id, ...item }]; ui.justAdded = [...(ui.justAdded || []), (item.icon ? item.icon + " " : "") + item.name]; render(); revealItem(id); // show at once; the snapshot confirms
  if (item.link && (fromLink || (!item.img && !pickedIcon))) enrichFromLink(l.id, id, item.name, item.link, fromLink); // real page title and photo, when they arrive
  await setDoc(doc(db, "lists", l.id, "items", id), item);
  await updateDoc(doc(db, "lists", l.id), { ...rememberUpd(item), ...(pickedIcon ? iconUpd(l, item.name, pickedIcon) : {}), touchedAt: Date.now() }).catch(() => {});
}
// A pasted list (parseList entries): everything goes in at once, with one Undo. A heading is the category
// of the items below it, for this list only (not remembered on the phone, so "Toothpaste" from a packing
// list doesn't land under "Hand luggage" on the grocery list). The same item may stand under two headings.
// Also used when an edit splits an item: extra = fields the new items share, undo = put the old item back.
async function addMany(entries, { extra = {}, undo } = {}) {
  const l = cur.list, now = Date.now(), added = [];
  for (const { text, cat: head } of entries) {
    const { name, qty, link: typedLink, fromLink } = parseEntry(text); if (!name) continue;
    const k = itemKey(name), r = recentFor(name), cat = catFromInput(head);
    if ([...openItems(), ...added].some(i => itemKey(i.name) === k && (!cat || i.cat === cat))) continue;
    const item = { id: rid(16), name: name.charAt(0).toLocaleUpperCase(locale()) + name.slice(1), qty, cat: cat || catFor(name, r), icon: iconFor(name, r), done: false, by: me.uid, ...extra, at: (extra.at || now) + added.length };
    if (cat) item.catSet = true;
    const link = typedLink || safeLink(r?.link); if (link) item.link = link;
    if (link && link === safeLink(r?.link) && safeLink(r?.img)) item.img = r.img;
    added.push(item);
    if (link && (fromLink || !item.img)) enrichFromLink(l.id, item.id, item.name, link, fromLink);
  }
  const ref = i => doc(db, "lists", l.id, "items", i.id);
  cur.items = [...cur.items, ...added]; render(); // show at once; the snapshot confirms
  toast(tr("paste.added", { n: added.length }), added.length ? { label: tr("undo"), run: () => {
    if (cur.id === l.id) { cur.items = cur.items.filter(i => !added.some(x => x.id === i.id)); render(); }
    added.forEach(i => deleteDoc(ref(i))); undo?.();
  } } : null);
  if (!added.length) return;
  const upd = { ...rememberUpd(added), touchedAt: now };
  await Promise.all([...added.map(({ id, ...d }) => setDoc(ref({ id }), d)), updateDoc(doc(db, "lists", l.id), upd).catch(() => {})]);
}
// A ticked item stays where it is for a moment (shown ticked), then moves to the cart, so rows
// don't jump under your finger while you tick several in a row. Same the other way round.
const settling = new Map(); // id → where it still sits (true = in the cart)
const SETTLE_MS = 650; // + ~280 ms for the move into the cart (settle)
const sitsInCart = i => settling.has(i.id) ? settling.get(i.id) : !!i.done;
let settleT = 0;
// The rows move: ticked ones fly down into the cart (a copy shrinks towards the "In the cart" bar while
// the row closes up), unticked ones close up in the cart and reappear on the list. Then the cart bar
// gives a little bump, so it's clear where the item went. Without motion: just redraw.
function settle() {
  const ids = [...settling.keys()], rows = ids.map(id => document.querySelector(`.swipe[data-id="${CSS.escape(id)}"]`)).filter(Boolean);
  const finish = () => {
    const toCart = ids.some(id => cur.items.find(x => x.id === id)?.done);
    settling.clear(); render();
    if (toCart && !reduceMotion()) $(".cart-toggle")?.animate([{ transform: "scale(1)" }, { transform: "scale(1.06)", color: "var(--accent-text)" }, { transform: "scale(1)" }], { duration: 380, easing: "ease-out" });
  };
  if (!rows.length || reduceMotion() || drag) { finish(); return; }
  const bar = $(".cart-toggle")?.getBoundingClientRect();
  for (const row of rows) {
    const r = row.getBoundingClientRect(), done = cur.items.find(x => x.id === row.dataset.id)?.done;
    if (done) { // a copy of the row flies to the cart bar (or just below the list if there's no cart yet)
      const ghost = row.querySelector(".item-fg").cloneNode(true);
      Object.assign(ghost.style, { position: "fixed", left: r.left + "px", top: r.top + "px", width: r.width + "px", margin: 0, paddingLeft: "18px", paddingRight: "18px", zIndex: 30, pointerEvents: "none", transition: "none", borderRadius: "12px", boxShadow: "var(--shadow, 0 6px 20px rgba(0,0,0,.18))" });
      document.body.append(ghost);
      const ty = (bar ? bar.top + bar.height / 2 : r.bottom + 70) - (r.top + r.height / 2);
      ghost.animate([{ transform: "translateY(0) scale(1)", opacity: 1 }, { transform: `translateY(${ty}px) scale(.55)`, opacity: 0 }], { duration: 420, easing: "cubic-bezier(.4,0,.6,1)" }).onfinish = () => ghost.remove();
    }
    // The row closes up; if it was the last one under its heading, the whole category closes with it.
    const aisle = row.closest(".aisle[data-cat]"), box = aisle && [...aisle.querySelectorAll(".swipe")].every(x => rows.includes(x)) ? aisle : row;
    if (box.dataset.closing) continue; box.dataset.closing = "1";
    const bh = box.getBoundingClientRect().height;
    box.style.overflow = "hidden";
    box.animate([{ height: bh + "px", opacity: done && box === row ? 0 : 1 }, { height: "0px", opacity: 0 }], { duration: 260, easing: "ease-in", fill: "forwards" });
  }
  setTimeout(finish, 280);
}
const reduceMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
async function toggleDone(i) {
  const now = cur.items.find(x => x.id === i.id) || i, done = !now.done;
  if (navigator.vibrate && done) navigator.vibrate(12);
  if (settling.has(i.id) && settling.get(i.id) === done) settling.delete(i.id); // tapped back before it moved
  else if (!settling.has(i.id)) settling.set(i.id, !!now.done);
  // One timer for all: rows move together once you've paused ticking.
  clearTimeout(settleT); settleT = setTimeout(settle, SETTLE_MS);
  cur.items = cur.items.map(x => x.id === i.id ? { ...x, done, doneAt: Date.now(), doneBy: me.uid } : x); render();
  await updateDoc(doc(db, "lists", cur.id, "items", i.id), { done, doneAt: Date.now(), doneBy: me.uid });
}
async function deleteItem(i) {
  const lid = cur.id, { id, ...data } = i;
  cur.items = cur.items.filter(x => x.id !== id); render();
  await deleteDoc(doc(db, "lists", lid, "items", id));
  toast(tr("item.deleted", { name: i.name }), { label: tr("undo"), run: () => setDoc(doc(db, "lists", lid, "items", id), data) });
}
async function clearCart() {
  const gone = doneItems(), lid = cur.id; if (!gone.length) return;
  cur.items = openItems(); ui.cartOpen = false; render();
  for (const i of gone) await deleteDoc(doc(db, "lists", lid, "items", i.id));
  toast(tr("cart.cleared", { n: gone.length }), { label: tr("undo"), run: () => gone.forEach(({ id, ...d }) => setDoc(doc(db, "lists", lid, "items", id), d)) });
}
async function saveEdit(i, f) {
  // "Hat; gloves" splits: this item becomes the first part, the others are added next to it.
  const parts = f.ename.value.split(";").map(s => s.trim()).filter(Boolean); if (!parts.length) return;
  const split = parts.length > 1, first = split ? parseQuick(parts[0]) : { name: parts[0], qty: "" }, name = first.name;
  const item = { name, qty: f.eqty.value.trim() || first.qty, cat: catFromInput(f.ecat.value) || i.cat || "other", icon: f.dataset.icon || i.icon, link: safeLink(f.elink.value), label: f.elabel.value.trim().replace(/\s+/g, " ").slice(0, 20) };
  // The photo goes with the link (a new link fetches a new one); an emoji picked by hand replaces it.
  const linkChanged = item.link !== (i.link || ""), pickedIcon = !!ui.editIcon;
  item.img = linkChanged || pickedIcon ? "" : (i.img || "");
  const refetch = item.link && linkChanged && !pickedIcon;
  if (item.cat !== i.cat) { rememberMyCat(name, item.cat); item.catSet = true; }
  if (item.icon !== i.icon) rememberMyIcon(name, item.icon);
  // A category picked by hand goes for all parts; otherwise each part gets its own, and its own emoji.
  const keepCat = i.catSet || item.catSet;
  if (split && !keepCat) item.cat = catFor(name, recentFor(name));
  if (split && !pickedIcon && i.icon === guess(i.name).icon) item.icon = iconFor(name, recentFor(name));
  cur.items = cur.items.map(x => x.id === i.id ? { ...x, ...item } : x);
  ui.edit = null; ui.editIcon = null; ui.editPicker = null; render();
  if (split) {
    const { id, ...before } = i, lid = cur.id;
    addMany(parts.slice(1).map(text => ({ text, cat: keepCat ? item.cat : "" })), {
      extra: { at: (i.at || Date.now()) + 1, ...(item.label ? { label: item.label } : {}), ...(i.done ? { done: true, doneAt: i.doneAt || Date.now(), doneBy: i.doneBy || me.uid } : {}) },
      undo: () => setDoc(doc(db, "lists", lid, "items", id), before) });
  }
  await updateDoc(doc(db, "lists", cur.id, "items", i.id), item);
  await updateDoc(doc(db, "lists", cur.id), { ...rememberUpd(item, false), ...(item.icon !== i.icon && !(split && !pickedIcon) ? iconUpd(cur.list, name, item.icon) : {}) }).catch(() => {});
  if (refetch) enrichFromLink(cur.id, i.id, name, item.link, false);
}

/* ---------- swipe (left = delete, right = edit) and long press (hold) ---------- */
const HOLD_MS = 500;
function attachSwipe(row, fg, { left, right, hold }) {
  let x0 = 0, y0 = 0, dx = 0, lock = null, pid = null, timer = 0;
  const reset = () => { fg.style.transform = ""; row.dataset.dir = ""; };
  const stopHold = () => { clearTimeout(timer); timer = 0; row.classList.remove("holding"); };
  // A long press opens the edit sheet. The click that follows the finger lifting is swallowed
  // (wherever it lands after the redraw), so the item isn't ticked and the new sheet doesn't close.
  const fireHold = () => {
    const p0 = { pointerId: pid, y: y0 };
    timer = 0; pid = null; lock = null; row.classList.remove("holding");
    const swallow = ev => { ev.preventDefault(); ev.stopPropagation(); };
    document.addEventListener("click", swallow, { capture: true, once: true });
    const off = () => setTimeout(() => document.removeEventListener("click", swallow, { capture: true }), 60);
    document.addEventListener("pointerup", off, { capture: true, once: true });
    document.addEventListener("pointercancel", off, { capture: true, once: true });
    document.addEventListener("pointerdown", off, { capture: true, once: true }); // in case the finger-up got lost
    if (!row.isConnected) return; // redrawn under the finger (live update): this row never hears the finger lift
    navigator.vibrate?.(15);
    hold(p0);
  };
  if (hold) fg.addEventListener("contextmenu", e => e.preventDefault());
  fg.addEventListener("pointerdown", e => {
    if (e.button > 0) return; x0 = e.clientX; y0 = e.clientY; dx = 0; lock = null; pid = e.pointerId;
    if (hold) { stopHold(); row.classList.add("holding"); timer = setTimeout(fireHold, HOLD_MS); }
  });
  fg.addEventListener("pointermove", e => {
    if (e.pointerId !== pid) return;
    const mx = e.clientX - x0, my = e.clientY - y0;
    if (!lock) {
      if (Math.abs(mx) < 8 && Math.abs(my) < 8) return;
      stopHold();
      lock = Math.abs(mx) > Math.abs(my) ? "x" : "y";
      if (lock === "x") { fg.setPointerCapture(pid); fg.classList.add("dragging"); }
    }
    if (lock !== "x") return;
    dx = mx;
    if ((dx < 0 && !left) || (dx > 0 && !right)) dx = Math.sign(dx) * Math.min(24, Math.abs(dx) / 4);
    row.dataset.dir = dx < 0 ? "left" : "right";
    const th = Math.min(110, row.offsetWidth * 0.33);
    row.classList.toggle("armed", Math.abs(dx) >= th && (dx < 0 ? !!left : !!right));
    fg.style.transform = `translateX(${dx}px)`;
  });
  const end = e => {
    stopHold();
    if (e.pointerId !== pid) return; pid = null; fg.classList.remove("dragging");
    if (lock === "x") {
      row.addEventListener("click", ev => { ev.preventDefault(); ev.stopPropagation(); }, { capture: true, once: true });
      setTimeout(() => row.dispatchEvent(new Event("click")), 0);
      const th = Math.min(110, row.offsetWidth * 0.33);
      row.classList.remove("armed");
      if (dx <= -th && left) { fg.style.transform = `translateX(${-row.offsetWidth}px)`; row.classList.add("leaving"); setTimeout(left, 160); }
      else if (dx >= th && right) { reset(); right(); }
      else reset();
    }
    lock = null;
  };
  fg.addEventListener("pointerup", end);
  fg.addEventListener("pointercancel", e => { stopHold(); if (e.pointerId === pid) { pid = null; lock = null; fg.classList.remove("dragging"); row.classList.remove("armed"); reset(); } });
}

/* ---------- swipe a sheet down to close it ----------
   Works for every bottom sheet: drag down from anywhere in it (when it's scrolled to the top) and it
   follows the finger; let go past ~90 px, or with a quick flick, and it slides away and closes the
   same way as a tap outside it (the sheet-wrap's own click handler). Otherwise it springs back.
   Touch uses touch events (so the drag can stop the page from scrolling); a mouse uses pointer events. */
(function sheetSwipe() {
  let s = null; // { sheet, wrap, y0, x0, t0, dy, lock }
  const start = (target, x, y) => {
    const sheet = target.closest?.(".sheet-wrap > .sheet"); s = null;
    if (!sheet || sheet.scrollTop > 0 || target.closest("textarea, select, .icon-grid, .sugs")) return;
    s = { sheet, wrap: sheet.parentElement, x0: x, y0: y, t0: performance.now(), dy: 0, lock: null };
  };
  const move = (x, y, ev) => {
    if (!s) return;
    const dx = x - s.x0, dy = y - s.y0;
    if (!s.lock) { if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return; s.lock = dy > 0 && Math.abs(dy) > Math.abs(dx) && s.sheet.scrollTop <= 0 ? "down" : "no"; if (s.lock === "down") s.sheet.style.transition = "none"; }
    if (s.lock !== "down") return;
    if (ev?.cancelable) ev.preventDefault();
    s.dy = Math.max(0, dy); s.sheet.style.transform = `translateY(${s.dy}px)`;
  };
  const end = () => {
    if (!s) return; const { sheet, wrap, dy, t0, lock } = s; s = null;
    if (lock !== "down") return;
    const fast = dy > 30 && dy / Math.max(1, performance.now() - t0) > 0.6;
    sheet.style.transition = "transform .18s ease-out";
    if (dy > 90 || fast) {
      sheet.style.transform = "translateY(100%)";
      // Swallow the click that follows the mouse button going up, then close like a tap outside.
      const swallow = e => { e.stopPropagation(); e.preventDefault(); };
      document.addEventListener("click", swallow, { capture: true, once: true }); setTimeout(() => document.removeEventListener("click", swallow, { capture: true }), 60);
      setTimeout(() => wrap.isConnected && wrap.dispatchEvent(new MouseEvent("click", { bubbles: true })), 170);
    } else { sheet.style.transform = ""; setTimeout(() => { sheet.style.transition = ""; }, 200); }
  };
  addEventListener("touchstart", e => { if (e.touches.length === 1) start(e.target, e.touches[0].clientX, e.touches[0].clientY); else s = null; }, { passive: true });
  addEventListener("touchmove", e => move(e.touches[0].clientX, e.touches[0].clientY, e), { passive: false });
  addEventListener("touchend", end); addEventListener("touchcancel", () => { if (s) { s.dy = 0; end(); } });
  addEventListener("pointerdown", e => { if (e.pointerType === "mouse" && e.button === 0) start(e.target, e.clientX, e.clientY); });
  addEventListener("pointermove", e => { if (e.pointerType === "mouse") move(e.clientX, e.clientY, e); });
  addEventListener("pointerup", e => { if (e.pointerType === "mouse") end(); });
  // Esc closes the open sheet too (like a tap outside).
  addEventListener("keydown", e => { if (e.key !== "Escape") return; const w = [...document.querySelectorAll(".sheet-wrap")].pop(); if (w) { e.preventDefault(); w.dispatchEvent(new MouseEvent("click", { bubbles: true })); } });
})();

/* ---------- account, language, theme ---------- */
function googleSignIn() {
  if (!A) return; // the button works once Firebase is there (the busy bar shows meanwhile)
  const p = googleProvider(), rs = A.browserPopupRedirectResolver;
  return A.signInWithPopup(auth, p, rs).catch(e => { if (e.code === "auth/popup-blocked") A.signInWithRedirect(auth, p, rs); else if (e.code !== "auth/popup-closed-by-user") toast(tr("auth.signInFailed")); });
}
async function saveWithGoogle() {
  if (!authKnown) return;
  try {
    const r = await A.linkWithPopup(me, googleProvider(), A.browserPopupRedirectResolver); me = r.user;
    const g = (me.providerData || []).find(p => p?.providerId === "google.com");
    if (g && (g.photoURL || g.displayName)) await updateProfile(me, { photoURL: g.photoURL || me.photoURL, displayName: g.displayName || me.displayName }).catch(() => {});
    toast(tr("auth.saved")); render();
  } catch (e) {
    if (e.code === "auth/credential-already-in-use") toast(tr("auth.googleInUse"));
    else if (e.code !== "auth/popup-closed-by-user") toast(tr("auth.googleFailed"));
  }
}
function initials(name) {
  const parts = (name || "").trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] || "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase() || "?";
}
function avatar(size) {
  const guest = me?.isAnonymous, name = me?.displayName || me?.email || "";
  const fallback = () => h("span", { class: "avatar" + (guest ? " guest" : ""), "aria-hidden": "true", text: initials(name) });
  const photo = guest ? "" : (me?.photoURL || (me?.providerData || []).find(p => p?.photoURL)?.photoURL || "");
  if (!photo) return fallback();
  const img = h("img", { class: "avatar", src: photo, alt: "", width: size, height: size, referrerpolicy: "no-referrer" });
  img.addEventListener("error", () => img.replaceWith(fallback()), { once: true });
  return img;
}
function getTheme() { try { return localStorage.getItem("ct-theme") || "system"; } catch { return "system"; } }
function applyTheme(v) {
  if (v === "light" || v === "dark") document.documentElement.dataset.theme = v; else delete document.documentElement.dataset.theme;
  const dark = v === "dark" || (v !== "light" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.querySelectorAll('meta[name="theme-color"]').forEach(m => m.content = dark ? "#121019" : "#f5f4f8");
}
function setTheme(v) { try { v === "system" ? localStorage.removeItem("ct-theme") : localStorage.setItem("ct-theme", v); } catch {} applyTheme(v); }
function closeMenu() { if (!ui.menuOpen) return; ui.menuOpen = false; const m = $("#acctmenu"); if (m) m.hidden = true; $("#acctbtn")?.setAttribute("aria-expanded", "false"); }
document.addEventListener("click", e => { if (ui.menuOpen && !e.target.closest(".acct")) closeMenu(); });

function brand(onBack, title, opts = {}) {
  const dark = document.documentElement.dataset.theme ? document.documentElement.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  const menu = me ? h("div", { class: "acct" },
    h("button", { id: "acctbtn", class: "ghost acct-btn", "aria-haspopup": "true", "aria-expanded": String(ui.menuOpen), "aria-label": tr("menu.account"),
      onclick: () => { ui.menuOpen = !ui.menuOpen; $("#acctmenu").hidden = !ui.menuOpen; $("#acctbtn").setAttribute("aria-expanded", String(ui.menuOpen)); } }, avatar(32)),
    h("div", { id: "acctmenu", class: "menu", hidden: !ui.menuOpen },
      h("div", { class: "menu-who" }, h("b", { text: me.isAnonymous ? firstName() : (me.displayName || "") }), h("span", { class: "muted small", text: me.isAnonymous ? tr("menu.guest") : (me.email || "") })),
      me.isAnonymous ? h("button", { class: "menu-item", onclick: () => { closeMenu(); saveWithGoogle(); } }, tr("auth.saveGoogle")) : null,
      canInstall() ? h("button", { class: "menu-item", onclick: () => { closeMenu(); installApp(); } }, tr("install.menu")) : null,
      h("button", { class: "menu-item", onclick: () => { setTheme(dark ? "light" : "dark"); closeMenu(); render(); } }, dark ? tr("theme.light") : tr("theme.dark")),
      h("button", { class: "menu-item", lang: lang === "de" ? "en" : "de", onclick: () => { setLang(lang === "de" ? "en" : "de"); closeMenu(); render(); } }, tr("lang.switchTitle")),
      h("button", { class: "menu-item", onclick: () => { closeMenu(); closeList(); history.replaceState(null, "", location.pathname); signOut(auth); } }, tr("auth.signOut")))) : null;
  const langBtn = me ? null : h("button", { class: "ghost lang", onclick: () => { setLang(lang === "de" ? "en" : "de"); render(); }, title: tr("lang.switchTitle") }, tr("lang.switch"));
  return h("header", { class: "brand" },
    onBack ? svgBtn({ class: "ghost back-icon", "aria-label": tr("back"), onclick: onBack }, ICON_BACK)
      : opts.logo || h("img", { class: "logo", src: "cartly-icon.svg?v=2", alt: "", width: 36, height: 36 }),
    h("div", { class: "grow brand-text" },
      title ? h("h1", { class: "list-title" + (opts.onTitle ? " tappable" : ""), text: title, onclick: opts.onTitle || null, title: opts.titleHint || null })
        : [h("div", { class: "brand-name", text: "cartly" }), h("div", { class: "brand-tag", text: tr("brand.tag") })],
      opts.under || null),
    opts.action || null, langBtn, menu);
}

/* ---------- legal ---------- */
function legalView(kind) {
  const d = legalDoc(kind, lang);
  return [brand(() => { ui.legal = null; history.replaceState(null, "", location.pathname + (cur.id ? "#list-" + cur.id : "")); render(); }, d.title),
    h("div", { class: "panel legal" }, ...d.sections.map(s => [h("h2", { text: s.h }), ...s.p.map(p => h("p", { text: p }))]))];
}
function legalFooter() {
  if (cur.id && !ui.legal) return null;
  const link = k => h("a", { href: "#" + k, onclick: e => { e.preventDefault(); ui.legal = k; location.hash = k; render(); scrollTo(0, 0); } }, tr("legal." + k));
  return h("footer", { class: "foot muted small" }, link("imprint"), " · ", link("privacy"));
}
addEventListener("hashchange", () => { const l = legalHash(); if (l !== ui.legal) { ui.legal = l; render(); } });

/* ---------- page transitions (navigation stack) ----------
   The old page is moved (not copied: images stay decoded) into a fixed layer, then the new page is drawn
   into #app as usual. Push: the new page slides in from the right over the old one, which drifts left and
   dims. Pop: the old page slides out to the right and uncovers Lists, which drifts back in from the left.
   Only transform/opacity animate, so phones run it on the compositor. Classes are on #app itself, so
   redraws during the slide (live updates arrive right after a list opens) don't restart it. */
let homeScroll = 0, navEnd = null;
function navGhost() {
  const page = h("div", { class: "wrap", style: `transform:translateY(${-scrollY}px)` });
  page.append(...app.childNodes);
  page.querySelectorAll("[id]").forEach(e => e.removeAttribute("id")); // the new page reuses the ids
  page.querySelectorAll(".sheet-wrap").forEach(e => e.remove()); // a sheet that led here (new list) closes, it doesn't slide away
  return h("div", { class: "nav-ghost", "aria-hidden": "true", inert: "" }, page);
}
function navPlay(anim, ghost) {
  ghost.classList.add(anim); document.body.append(ghost);
  app.classList.add("nav-" + anim);
  const end = e => { if (e.target === app) done(); };
  const done = () => { clearTimeout(t); app.removeEventListener("animationend", end); ghost.remove(); app.classList.remove("nav-push", "nav-pop"); if (navEnd === done) navEnd = null; };
  const t = setTimeout(done, 450);
  app.addEventListener("animationend", end);
  navEnd = done;
}

/* ---------- views ---------- */
function render() {
  if (drag && !drag.row.isConnected) drag.stop(); // a drag without its row can't end by itself
  if (drag) return; // never rebuild the page under a finger that is dragging a row
  const ae = document.activeElement?.id, saved = {};
  for (const el of document.querySelectorAll("#app input[id],#app select[id],#addhost input[id]")) saved[el.id] = el.value;
  const tabs = me && !ui.legal && !ui.share;
  const nav = navAnim; navAnim = null;
  if (nav) navEnd?.();
  const ghost = nav && app.firstChild && !matchMedia("(prefers-reduced-motion: reduce)").matches ? navGhost() : null;
  app.replaceChildren(...[...(ui.legal ? legalView(ui.legal) : !me ? signInView() : cur.id ? listView() : ui.share ? shareView() : homeView()), legalFooter()].filter(Boolean));
  // The tab bar lives outside #app and is updated in place, so it never gets rebuilt or caught in page animations.
  const navHost = $("#navhost") || document.body.appendChild(h("div", { id: "navhost" }));
  if (tabs) { const fresh = tabbar(), old = navHost.firstElementChild; if (old) { old.replaceChildren(...fresh.childNodes); } else navHost.append(fresh); }
  else navHost.replaceChildren();
  syncAddSheet();
  document.body.classList.toggle("has-tabbar", !!tabs);
  if (nav) { scrollTo(0, nav === "pop" ? homeScroll : 0); if (ghost) navPlay(nav, ghost); }
  const sp = document.getElementById("splash");
  if (sp && !sp.classList.contains("done")) { sp.classList.add("done"); setTimeout(() => sp.remove(), 400); }
  // Typed values survive a redraw (live updates redraw everything); inputs new on screen keep their defaults.
  for (const [id, v] of Object.entries(saved)) { const el = document.getElementById(id); if (el) el.value = v; }
  if (ae) document.getElementById(ae)?.focus();
  $("#qadd")?._sync?.();
  document.documentElement.classList.toggle("sheet-open", !!(ui.adding || ui.newList || ui.edit));
  syncOpenCount();
  if (authKnown && me) saveSnap();
}

function signInView() {
  const code = (location.hash.match(/^#join-([A-Za-z0-9]{6})$/) || [])[1];
  const gerr = h("p", { class: "err", hidden: true });
  const guest = h("form", { class: "panel", onsubmit: async e => {
      e.preventDefault(); const f = e.target, name = f.gfirst.value.trim(), c = (code || f.gcode.value).toUpperCase().trim();
      if (!name || c.length !== 6) { gerr.hidden = false; gerr.textContent = !name ? tr("signin.needName") : tr("signin.needCode"); return; }
      f.querySelector("button[type=submit]").disabled = true;
      guestName = name; if (!code) location.hash = "join-" + c;
      try { const r = await signInAnonymously(auth); await updateProfile(r.user, { displayName: name }); }
      catch (x) {
        guestName = null; gerr.hidden = false; f.querySelector("button[type=submit]").disabled = false;
        gerr.textContent = ["auth/operation-not-allowed", "auth/admin-restricted-operation"].includes(x.code) ? tr("signin.guestOff")
          : x.code === "auth/network-request-failed" ? tr("signin.offline") : tr("signin.guestFailed", { code: x.code || "?" });
      }
    } },
    h("h2", { text: code ? tr("signin.orGuest") : tr("signin.gotCode") }),
    h("div", { class: "guest-row" + (code ? "" : " with-code") },
      h("input", { id: "gfirst", name: "gfirst", required: true, maxlength: 30, autocomplete: "given-name", placeholder: tr("signin.firstName"), "aria-label": tr("signin.firstName") }),
      code ? null : h("input", { id: "gcode", name: "gcode", maxlength: 6, required: true, autocapitalize: "characters", placeholder: tr("listCode"), "aria-label": tr("listCode"), class: "code-input" }),
      h("button", { class: "primary", type: "submit" }, tr("joinList"))), gerr);
  const google = h("div", { class: "panel" },
    h("h2", { text: code ? tr("signin.joinGoogle") : tr("signin.startOwn") }),
    code ? null : h("p", { class: "muted", text: tr("signin.signInToCreate") }),
    h("button", { class: "primary gbtn", onclick: googleSignIn }, tr("auth.signInGoogle")));
  return [brand(),
    h("div", { class: "panel hero-signin" }, h("h1", { text: code ? tr("signin.invited") : tr("signin.headline") }), h("p", { class: "muted", text: tr("signin.pitch") })),
    google, guest];
}

/* ---------- archive (per person: archivedBy: [uid] on the list, like MoneTrip) ---------- */
const ARCH_SEEN = "ct-arch-seen";
const isArchived = l => (l.archivedBy || []).includes(me?.uid);
async function setArchived(l, on) {
  // Show it at once; the snapshot confirms.
  const was = l.archivedBy || [];
  l.archivedBy = on ? [...new Set([...was, me.uid])] : was.filter(u => u !== me.uid);
  render();
  try {
    await updateDoc(doc(db, "lists", l.id), { archivedBy: on ? arrayUnion(me.uid) : arrayRemove(me.uid) });
    toast(tr(on ? "arch.done" : "arch.restored", { name: l.name }), { label: tr("undo"), run: () => setArchived(l, !on) });
  } catch { l.archivedBy = was; render(); toast(tr("arch.failed")); }
}

function homeView() {
  // Archive (like MoneTrip): per person, archivedBy: [uid] on the list. Swipe a row left to archive it;
  // the archive button next to "Your lists" shows archived lists, where swiping left brings one back.
  const archived = lists.filter(isArchived);
  if (ui.showArchived && !archived.length) ui.showArchived = false;
  const inArch = !!ui.showArchived, shown = inArch ? archived : lists.filter(l => !isArchived(l));
  let seen = []; try { seen = JSON.parse(localStorage.getItem(ARCH_SEEN) || "[]"); } catch {}
  const unseen = archived.filter(l => !seen.includes(l.id)).length;
  const archLabel = tr(inArch ? "arch.hide" : "arch.show");
  const archBtn = archived.length ? h("button", { type: "button", class: "ghost arch-btn" + (inArch ? " on" : ""), "aria-pressed": String(inArch), title: archLabel, "aria-label": archLabel,
      onclick: () => {
        ui.showArchived = !inArch;
        if (ui.showArchived) try { localStorage.setItem(ARCH_SEEN, JSON.stringify(archived.map(l => l.id))); } catch {}
        render();
      } }, iconEl("archive", "", 20), !inArch && unseen ? h("b", { text: String(unseen) }) : null) : null;
  const rows = shown.map(l => {
    const open = l.openCount;
    const fg = h("button", { class: "list-row", onclick: () => openList(l.id) },
      listAvatar(l),
      h("span", { class: "grow" }, h("b", { class: "list-name", text: l.name }),
        h("span", { class: "list-people" }, peopleStack(l), h("span", { class: "muted small", text: tr("home.people", { n: (l.memberUids || []).length }) }))),
      open > 0 ? h("span", { class: "pill", text: String(open) }) : null,
      iconEl("chevron", "chev", 18));
    // Your lists: swipe left archives. Archive: swipe right restores, swipe left deletes
    // (creator, for everyone) or leaves (others), both after asking.
    const owner = l.createdBy === me.uid;
    const row = h("div", { class: "swipe list-swipe" + (inArch ? " in-arch" : "") },
      h("div", { class: "swipe-bg left", "aria-hidden": "true", text: tr(inArch ? (owner ? "delete" : "leave.short") : "arch.archive") }),
      inArch ? h("div", { class: "swipe-bg right", "aria-hidden": "true", text: tr("arch.restore") }) : null, fg);
    const drop = () => {
      if (confirm(tr(owner ? "del.confirm" : "leave.confirm", { name: l.name }))) (owner ? deleteList : leaveList)(l);
      else render(); // put the row back
    };
    attachSwipe(row, fg, inArch ? { left: drop, right: () => setArchived(l, false) } : { left: () => setArchived(l, true), right: null });
    return row;
  });
  const key = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openNewList(); } };
  // No lists yet: the same picture as an empty list; tapping it opens the new-list sheet (join only for guests).
  const empty = h("div", { class: "empty tappable", role: "button", tabindex: "0", onclick: openNewList, onkeydown: key },
    (() => { const d = h("div", { class: "empty-ico", "aria-hidden": "true" }); d.innerHTML = ART_EMPTY; return d; })(),
    h("p", { class: "muted", text: me.isAnonymous ? tr("home.emptyGuest") : tr("home.empty") }));
  const back = () => { ui.showArchived = false; render(); scrollTo(0, 0); };
  return [brand(inArch ? back : undefined), inArch ? null : installCard(),
    h("section", { class: "panel" },
      h("div", { class: "lists-head" }, h("h3", { text: tr(inArch ? "arch.title" : "home.yourLists") }), archBtn),
      inArch ? h("p", { class: "muted small", text: tr("arch.hint") }) : null,
      !listsLoaded ? h("p", { class: "muted", text: tr("loading") })
        : rows.length ? h("div", { class: "lists" }, rows)
        : archived.length ? h("p", { class: "muted", text: tr("arch.allArchived") }) : empty),
    ui.newList ? newListSheet() : null];
}

// New list: opened by the + on the Lists tab, like the add sheet. Name it and Create; joining a list
// by its code sits below. Guests can't create lists, so for them the sheet is only the code field.
// What the new-list field holds: an invite link or a list code means "join", anything else is a name.
// A code is 6 letters or digits; a typed one counts only with a digit or in capitals,
// so ordinary 6-letter names ("Garten") still create a list.
function joinCodeIn(v) {
  v = String(v || "").trim();
  const link = v.match(/#join-([A-Z0-9]{6})\b/i); if (link) return link[1].toUpperCase();
  return /^[A-Z0-9]{6}$/i.test(v) && (/\d/.test(v) || v === v.toUpperCase()) ? v.toUpperCase() : "";
}
// New list / join: one row, like the add sheet: field · Create. Typing a code (or pasting an invite
// link) turns the button into Join. Guests can only join. No title, no ✕ (swipe down, tap outside, Esc).
function newListSheet() {
  const guest = me.isAnonymous;
  const close = () => { ui.newList = false; ui.nlErr = ""; render(); };
  const run = async (fn, v) => { go.disabled = true; ui.nlErr = ""; try { await fn(v); } catch (x) { ui.nlErr = x.known ? x.message : tr("err.generic"); go.disabled = false; render(); } };
  const input = h("input", { id: "newname", name: "newname", maxlength: 300, required: true, autocomplete: "off", enterkeyhint: "go",
    placeholder: guest ? tr("listCode") : tr("home.nameOrCode"), "aria-label": guest ? tr("listCode") : tr("home.nameOrCode"), class: "grow" + (guest ? " code-input" : ""),
    autocapitalize: guest ? "characters" : "sentences" });
  const go = h("button", { class: "primary nl-go", type: "submit", disabled: true }, guest ? tr("joinList") : tr("home.create"));
  const sync = () => { go.disabled = !input.value.trim(); if (!guest) go.textContent = joinCodeIn(input.value) ? tr("joinList") : tr("home.create"); }; // gray until something is typed
  input.addEventListener("input", sync);
  const submit = e => {
    e.preventDefault(); const v = input.value.trim(); if (!v) return;
    const code = joinCodeIn(v) || (guest && v.length === 6 ? v.toUpperCase() : "");
    if (code) run(joinByCode, code); else if (!guest) run(createList, v.slice(0, 40));
  };
  const f = h("form", { class: "panel sheet newlist", onsubmit: submit, "aria-label": guest ? tr("home.joinTitle") : tr("home.newList") },
    h("button", { type: "button", class: "sr-only", onclick: close }, tr("close")),
    h("div", { class: "row nl-row" }, input, go),
    ui.nlErr ? h("p", { class: "err", text: ui.nlErr }) : null);
  queueMicrotask(sync); // the value comes back after a redraw (render restores inputs by id)
  return h("div", { class: "sheet-wrap" + (ui.nlAnim ? " anim" : ""), onclick: e => { if (e.target === e.currentTarget) close(); } }, f);
}
function openNewList() {
  ui.newList = true; ui.nlErr = ""; ui.nlAnim = true; render(); ui.nlAnim = false;
  setTimeout(() => $("#newname")?.focus(), 30);
}

// A plain count above 1 ("3") gets − and + beside it; other amounts ("500g") just show.
// − at 2 clears the amount (1 is implied), which also hides the buttons again.
function qtyBox(i) {
  if (!i.qty) return null;
  const n = /^\d+$/.test(i.qty) ? +i.qty : 0;
  if (i.done || n < 2) return h("span", { class: "qty num", text: i.qty });
  const stop = e => e.stopPropagation();
  const step = d => e => { e.stopPropagation(); setQty(i, n + d); };
  const btn = (name, d, label) => h("button", { type: "button", class: "ghost qty-step", "aria-label": label, onclick: step(d), onpointerdown: stop, oncontextmenu: e => e.preventDefault() }, iconEl(name, "", 16, 2.4));
  return h("span", { class: "qty-box", onclick: stop, onpointerdown: stop },
    btn("minus", -1, tr("qty.less")), h("span", { class: "qty num", text: String(n) }), btn("plus", 1, tr("qty.more")));
}
async function setQty(i, n) {
  const qty = n >= 2 ? String(Math.min(n, 999)) : "";
  i.qty = qty; render();
  await updateDoc(doc(db, "lists", cur.id, "items", i.id), { qty }).catch(() => {});
}
function itemRow(i, l) {
  // Tap the row to edit it (the edit sheet also has the tick); swipe right to tick it off, swipe left to delete.
  const edit = () => { ui.edit = i.id; ui.editIcon = null; ui.editPicker = null; render(); };
  const fg = h("div", { class: "item-fg" + (i.done ? " done" : ""), role: "button", tabindex: "0", "aria-label": tr("edit.title") + ": " + i.name,
      onclick: edit, onkeydown: e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); edit(); } } },
    itemPic(i),
    h("span", { class: "grow item-name" }, i.name,
      i.by && i.by !== me.uid && !i.done ? h("span", { class: "muted small by", text: " · " + memberName(l, i.by) }) : null),
    i.label ? h("span", { class: "tag", text: i.label, title: i.label }) : null,
    qtyBox(i),
    i.link ? h("a", { class: "item-link", href: i.link, target: "_blank", rel: "noopener noreferrer", title: i.link, "aria-label": tr("item.openLink", { host: linkHost(i.link) }),
      onclick: e => e.stopPropagation(), onpointerdown: e => e.stopPropagation() }) : null);
  const fresh = ui.fresh?.id === i.id && Date.now() - ui.fresh.at < FRESH_MS;
  if (fresh) fg.style.animationDelay = -(Date.now() - ui.fresh.at) + "ms"; // redraws continue the flash, not restart it
  const a = fg.querySelector(".item-link"); if (a) a.innerHTML = ICON_LINK;
  const row = h("div", { class: "swipe item" + (fresh ? " fresh" : ""), "data-id": i.id },
    h("div", { class: "swipe-bg left", "aria-hidden": "true", text: tr("delete") }),
    h("div", { class: "swipe-bg right", "aria-hidden": "true" }, iconEl(i.done ? "back" : "check", "", 22, 2.6)), fg);
  attachSwipe(row, fg, { left: () => deleteItem(i), right: () => toggleDone(i), hold: i.done ? null : p0 => {
    // Grouped list: pick the row up and drag it into another category. Flat list: the category picker.
    if (row.closest(".aisle.flat") || !row.closest(".aisle")) { ui.move = i.id; render(); } else startDrag(i, row, fg, p0);
  } });
  return row;
}

// The add sheet: opened by the floating +, like Monetrip's expense sheet. It stays open after each
// item, so a whole shopping list goes in one go; Enter or "Add" saves, ✕ or a tap outside closes.
function addSheet(l) {
  const sugBox = h("div", { class: "sugs" });
  const input = qaddInput();
  // Suggestions: items the list has bought before and that aren't on it now, most frequent first;
  // while typing, the ones whose name contains what was typed.
  input._sync = () => {
    // One line high while typing; a pasted list shows a few of its lines so it can still be edited.
    input.rows = Math.min(5, input.value.split("\n").length); input.classList.toggle("multi", input.rows > 1);
    $(".sheet.add .add-go")?.toggleAttribute("disabled", !input.value.trim()); // gray until something is typed
    const q = recKey(parseEntry(input.value).name);
    const have = new Set(openItems().map(i => recKey(i.name)));
    const recents = Object.entries(l.recents || {}).filter(([k]) => !have.has(k) && (!q || k.includes(q) && k !== q))
      .sort((a, b) => (b[1].n - a[1].n) || (b[1].last - a[1].last)).slice(0, q ? 8 : 16);
    sugBox.replaceChildren(
      ...recents.map(([, r]) => h("button", { type: "button", class: "chip", onpointerdown: e => e.preventDefault(),
        onclick: () => { const m = parseEntry(input.value); input.value = ""; addItem([m.qty, r.name, m.link].filter(Boolean).join(" ")); input.focus(); } },
        h("span", { "aria-hidden": "true", text: r.icon || "🛒" }), " ", r.name)));
    // Live preview of what Enter will add: emoji, name, amount.
    const pv = $("#addpreview");
    const many = parseList(input.value).map(x => ({ ...parseEntry(x.text), cat: catFromInput(x.cat) })).filter(m => m.name);
    if (pv && (many.length > 1 || many[0]?.cat)) { // several items: a compact line of what will be added, per heading
      const groups = []; for (const m of many) { if (groups.at(-1)?.cat !== m.cat) groups.push({ cat: m.cat, items: [] }); groups.at(-1).items.push(m); }
      pv.replaceChildren(h("div", { class: "grow many-groups" }, ...groups.flatMap(g => [g.cat ? h("div", { class: "many-head", text: catLabel(g.cat) }) : null,
        h("div", { class: "many" }, ...g.items.map(m => h("span", { class: "many-item" },
          h("span", { "aria-hidden": "true", text: iconFor(m.name, recentFor(m.name)) + " " }), m.qty ? m.qty + " " : "", m.name)))]).filter(Boolean)));
    } else if (pv) { const m = parseEntry(input.value); const r = recentFor(m.name), g = guess(m.name);
      const ico = ui.addIcon || iconFor(m.name, r);
      pv.replaceChildren(...(m.name ? [h("button", { type: "button", class: "item-ico ico-btn" + (ui.addPicker ? " on" : ""), "aria-label": tr("icon.change"), title: tr("icon.change"), "aria-expanded": String(!!ui.addPicker),
          onpointerdown: e => e.preventDefault(), onclick: () => { ui.addPicker = !ui.addPicker; render(); } }, ico), h("span", { class: "grow", text: m.name }), m.qty ? h("span", { class: "qty num", text: m.qty }) : null,
        m.link ? h("span", { class: "muted small link-host" }, iconEl("link", "inline", 13), linkHost(m.link)) : null,
        h("button", { type: "button", class: "cat-chip" + (ui.addCatOpen ? " on" : ""), title: tr("cat.change"), "aria-label": tr("cat.change"), onpointerdown: e => e.preventDefault(),
          onclick: () => { ui.addCatOpen = !ui.addCatOpen; render(); if (ui.addCatOpen) setTimeout(() => $("#acat")?.focus(), 0); } }, catLabel(ui.addCat || catFor(m.name, r)))] : []).filter(Boolean)); }
  };
  const close = () => { ui.adding = false; ui.justAdded = []; ui.addIcon = null; ui.addPicker = false; ui.addCat = null; ui.addCatOpen = false; render(); };
  const form = h("form", { class: "panel sheet add", "aria-label": tr("add.title"), onsubmit: e => { e.preventDefault(); const v = input.value.trim(); if (!v) return; const ic = ui.addIcon, ct = ui.addCat; input.value = ""; ui.addIcon = null; ui.addPicker = false; ui.addCat = null; ui.addCatOpen = false; const parts = parseList(v);
      if (v.includes("\n") && (parts.length > 1 || parts[0]?.cat)) { close(); addMany(parts); return; } // a pasted list: show the result
      if (parts.length > 1) (async () => { for (const x of parts) await addItem(x.text); })(); else addItem(parts[0]?.text || v, ic, ct);
      input._sync(); input.focus(); } },
    // One row on top: text field · Add (no title, the button says it; no ✕). The field stays a direct child
    // of the form (see syncAddSheet); the CSS grid puts the three on one line.
    h("button", { type: "button", class: "sr-only", onclick: close }, tr("close")), // no visible ✕: swipe down, tap outside or Esc
    h("i", { class: "qadd-slot" }),
    h("button", { class: "primary add-go", type: "submit", disabled: !input.value.trim(), onpointerdown: e => e.preventDefault() }, tr("add")), // keeps the keyboard up
    h("div", { id: "addpreview", class: "preview" }),
    ...(ui.addCatOpen ? (() => {
      const apply = v => { v = catFromInput(v); if (v) ui.addCat = v; ui.addCatOpen = false; render(); $("#qadd")?.focus(); };
      const [cin, sugs] = catField("acat", ui.addCat || (() => { const m = parseEntry($("#qadd")?.value || ""); return m.name ? catFor(m.name, recentFor(m.name)) : ""; })(), tr("edit.aisle"), apply);
      cin.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); apply(cin.value); } });
      return [h("div", { class: "cat-pick" }, cin, h("button", { type: "button", class: "primary", onclick: () => apply(cin.value) }, "OK")), sugs];
    })() : []),
    ui.addPicker ? iconPicker(ui.addIcon || (() => { const m = parseEntry($("#qadd")?.value || ""); return m.name ? iconFor(m.name, recentFor(m.name)) : ""; })(), ic => { ui.addIcon = ic; ui.addPicker = false; render(); $("#qadd")?.focus(); }) : null,
    sugBox);
  return h("div", { class: "sheet-wrap" + (ui.addAnim ? " anim" : ""), onclick: e => { if (e.target === e.currentTarget) close(); } }, form);
}
// The text field is made once per opening and never rebuilt: a redraw swaps everything around it, so
// it keeps focus and the phone keyboard stays up while items go in one after another.
let addInput = null;
function qaddInput() {
  if (!addInput) {
    const el = addInput = h("textarea", { id: "qadd", class: "qadd", rows: 1, maxlength: 10000, placeholder: tr("add.ph"), autocomplete: "off", autocapitalize: "sentences", enterkeyhint: "send", "aria-label": tr("add.label") });
    el.addEventListener("input", () => el._sync?.());
    // A textarea only because an <input> drops the line breaks of a pasted list. Enter still adds.
    el.addEventListener("beforeinput", e => {
      if (!/^insert(LineBreak|Paragraph)$/.test(e.inputType) && !(e.inputType === "insertText" && e.data === "\n")) return;
      e.preventDefault(); el.form?.requestSubmit();
    });
  }
  return addInput;
}
function syncAddSheet() {
  const host = $("#addhost") || document.body.appendChild(h("div", { id: "addhost" }));
  if (!(ui.adding && me && cur.id && cur.list && !ui.legal)) { host.replaceChildren(); addInput = null; app.style.paddingBottom = ""; return; }
  const wrap = addSheet(cur.list), form = wrap.firstElementChild, slot = form.querySelector(".qadd-slot"), input = qaddInput();
  const oldForm = host.firstElementChild?.firstElementChild;
  if (oldForm && input.parentNode === oldForm) {
    for (const n of [...oldForm.childNodes]) if (n !== input) n.remove();
    const kids = [...form.childNodes], at = kids.indexOf(slot);
    input.before(...kids.slice(0, at)); input.after(...kids.slice(at + 1));
  } else { slot.replaceWith(input); host.replaceChildren(wrap); }
}
// Scroll the list behind the add sheet so the item just added sits in view above the sheet.
const FRESH_MS = 1400;
function revealItem(id) {
  ui.fresh = { id, at: Date.now() };
  requestAnimationFrame(() => {
    const row = app.querySelector(`.swipe.item[data-id="${id}"]`), sheet = $("#addhost .sheet"); if (!row || !sheet) return;
    const bottom = sheet.getBoundingClientRect().top;
    app.style.paddingBottom = Math.max(0, innerHeight - bottom) + "px"; // room to lift the last rows above the sheet
    const r = row.getBoundingClientRect();
    if (r.top >= 8 && r.bottom <= bottom - 8) return; // already in view
    scrollBy({ top: r.top + r.height / 2 - bottom / 2, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  });
}
function openAdd() { ui.adding = true; ui.addAnim = true; ui.justAdded = []; render(); ui.addAnim = false; setTimeout(() => $("#qadd")?.focus(), 30); }

function editSheet(i) {
  const close = () => { ui.edit = null; ui.editIcon = null; ui.editPicker = null; render(); };
  const f = h("form", { class: "panel sheet edit", onsubmit: e => { e.preventDefault(); saveEdit(i, e.target); } });
  f.dataset.icon = ui.editIcon || i.icon || "";
  const cat = i.cat || "other";
  // Tap the emoji to change it.
  const toggle = which => { ui.editPicker = ui.editPicker === which ? null : which; render(); };
  const picker = ui.editPicker === "icon" ? iconPicker(f.dataset.icon, ic => { f.dataset.icon = ui.editIcon = ic; ui.editPicker = null; render(); }) : null;
  // Category and label: text fields with suggestion chips (labels: the ones used on this list).
  const [catIn, catSugs] = catField("ecat", cat, tr("edit.aisle")); catIn.classList.add("grow");
  const labIn = h("input", { id: "elabel", name: "elabel", class: "elabel", value: i.label || "", maxlength: 20, placeholder: tr("edit.labelPh"), "aria-label": tr("edit.label"), autocomplete: "off", autocapitalize: "sentences" });
  const labSugs = sugField(labIn, () => [...new Set(cur.items.map(x => x.label).filter(Boolean))].sort((a, b) => a.localeCompare(b, locale())));
  f.append(
    h("div", { class: "sheet-head" },
      h("button", { type: "button", class: "ghost x", "aria-label": tr("cancel"), onclick: close }, iconEl("close")),
      h("h2", { text: tr("edit.title") }),
      // A check mark right next to the title ticks off (or puts back): keeps any edits, closes the sheet, the row then moves like a swipe.
      svgBtn({ type: "button", class: "ghost x edit-tick" + (i.done ? " on" : ""), role: "checkbox", "aria-checked": String(!!i.done), "aria-label": tr(i.done ? "item.untick" : "item.tick"), title: tr(i.done ? "item.untick" : "item.tick"),
        onclick: () => { if (!f.ename.value.trim()) return; saveEdit(i, f); toggleDone(i); } }, icon("check", 24, 2.6)),
      h("i", { style: "flex:1 1 0" }),
      svgBtn({ type: "button", class: "ghost x share-item", "aria-label": tr("item.share"), title: tr("item.share"), onclick: () => shareItem(f) }, navigator.share ? ICON_SHARE : ICON_COPY),
      h("button", { class: "primary", type: "submit" }, tr("save"))),
    // Placeholders say what each field is for (aria-label keeps the name for screen readers).
    h("div", { class: "row edit-main" },
      h("button", { type: "button", class: "ico-btn edit-ico" + (ui.editPicker === "icon" ? " on" : ""), "aria-label": tr("icon.change"), title: tr("icon.change"),
        "aria-expanded": String(ui.editPicker === "icon"), onclick: () => toggle("icon") },
        i.img && !ui.editIcon ? itemPic(i, "edit-pic") : (f.dataset.icon || iconFor(i.name, recentFor(i.name)))),
      h("input", { id: "ename", name: "ename", class: "grow", value: i.name, required: true, maxlength: 120, placeholder: tr("edit.namePh"), "aria-label": tr("edit.name") }),
      h("input", { id: "eqty", name: "eqty", class: "eqty", value: i.qty || "", maxlength: 16, placeholder: tr("edit.qtyPh"), "aria-label": tr("edit.qty") })),
    ...(ui.editPicker === "icon" ? [picker] : []),
    h("input", { id: "elink", name: "elink", type: "url", inputmode: "url", value: i.link || "", placeholder: tr("edit.linkPh"), "aria-label": tr("edit.link"), maxlength: 500, autocomplete: "off" }),
    h("div", { class: "row" }, catIn, labIn),
    catSugs, labSugs);
  return h("div", { class: "sheet-wrap", onclick: e => { if (e.target === e.currentTarget) close(); } }, f);
}

// Share one item (edit sheet): its name, plus its link when it has one. Uses what the sheet shows now.
async function shareItem(f) {
  const name = f.ename.value.trim(), url = safeLink(f.elink.value.trim()) || "";
  if (!name && !url) return;
  const data = url ? { text: name, url } : { text: name };
  if (navigator.share) { try { await navigator.share(data); } catch {} return; }
  try { await navigator.clipboard.writeText(url ? (name ? name + "\n" + url : url) : name); toast(tr("item.copied")); } catch { prompt("", url || name); }
}

/* ---------- drag an item into another category (long press on a grouped list) ----------
   The lifted row follows the finger; the category under it lights up; letting go there moves the
   item (a hand-picked category, remembered). Near the top or bottom edge the page scrolls along.
   While dragging, page redraws wait (render() is held back) and touch scrolling is blocked. */
let drag = null;
function startDrag(i, row, fg, { pointerId, y }) {
  const aisles = [...document.querySelectorAll("#items .aisle[data-cat]")];
  if (!aisles.length || drag) return; // one at a time: a second finger must not replace a running drag
  drag = { i, row, fg, y0: y, y: y, s0: scrollY, target: row.closest(".aisle"), raf: 0 };
  row.classList.add("lifted"); drag.target.classList.add("drop-here", "drop-home");
  const place = () => {
    fg.style.transform = `translateY(${drag.y - drag.y0 + scrollY - drag.s0}px) scale(1.02)`;
    // The category under the finger; above the first or below the last one counts as that one.
    let t = aisles.find(a => { const r = a.getBoundingClientRect(); return drag.y >= r.top && drag.y < r.bottom; });
    if (!t) t = drag.y < aisles[0].getBoundingClientRect().top ? aisles[0] : aisles[aisles.length - 1];
    if (t !== drag.target) { drag.target.classList.remove("drop-here"); t.classList.add("drop-here"); drag.target = t; navigator.vibrate?.(5); }
  };
  const tick = () => { // auto-scroll near the edges (the tab bar covers the bottom)
    const edge = 90, bottom = innerHeight - 110;
    const v = drag.y < edge ? -Math.ceil((edge - drag.y) / 6) : drag.y > bottom ? Math.ceil((drag.y - bottom) / 6) : 0;
    if (v) { scrollBy(0, v); place(); }
    drag.raf = requestAnimationFrame(tick);
  };
  const move = e => { if (e.pointerId !== pointerId) return; drag.y = e.clientY; place(); };
  const noScroll = e => { if (e.cancelable) e.preventDefault(); };
  const stop = () => {
    removeEventListener("pointermove", move); removeEventListener("pointerup", end); removeEventListener("pointercancel", end);
    removeEventListener("touchmove", noScroll, { passive: false });
    for (const t of LOST) removeEventListener(t, lost, true);
    if (drag) cancelAnimationFrame(drag.raf);
    document.querySelectorAll(".drop-here,.drop-home").forEach(a => a.classList.remove("drop-here", "drop-home"));
    row.classList.remove("lifted"); fg.style.transform = "";
    drag = null;
  };
  // Safety net: if the finger-up got lost (app switched, system gesture, a call), put the row back. While a
  // drag is on nothing is redrawn, so one that never ends would freeze the app.
  const LOST = ["blur", "pagehide", "touchcancel", "touchstart", "pointerdown"];
  const lost = () => { stop(); render(); };
  const end = e => {
    if (e.pointerId !== pointerId) return;
    const to = e.type === "pointerup" ? drag.target.dataset.cat : null, from = i.cat || "other";
    stop();
    if (to && to !== from) moveItem(i, to); else render();
  };
  addEventListener("pointermove", move); addEventListener("pointerup", end); addEventListener("pointercancel", end);
  addEventListener("touchmove", noScroll, { passive: false });
  for (const t of LOST) addEventListener(t, lost, true);
  drag.stop = stop;
  place(); drag.raf = requestAnimationFrame(tick);
}

// Categories to offer: this list's first, then the other aisles, your own, "Other" last.
function catOptions() {
  const onList = new Set(cur.items.map(x => x.cat || "other"));
  return { onList, all: [...new Set([...[...onList].filter(c => c !== "other"), ...CATS.filter(c => c !== "other"), ...customCats(), "other"])] };
}

// Long press on an item: move it to another category. Categories on this list come first, then the
// other aisles, then your own; or type a new one. A move counts as a hand-picked category (catSet),
// is remembered for that item, and turns the category headings on.
function moveSheet(i) {
  const close = () => { ui.move = null; render(); };
  const { onList, all } = catOptions();
  const pick = c => { ui.move = null; moveItem(i, c); };
  const f = h("form", { class: "panel sheet move", onsubmit: e => { e.preventDefault(); const v = catFromInput(e.target.mcat.value); if (v) pick(v); } },
    h("div", { class: "sheet-head" },
      h("button", { type: "button", class: "ghost x", "aria-label": tr("close"), onclick: close }, iconEl("close")),
      h("h2", { class: "grow" }, h("span", { "aria-hidden": "true", text: (i.icon || "🛒") + " " }), tr("move.title", { name: i.name }))),
    h("div", { class: "cat-list", role: "listbox" }, all.map(c => h("button", { type: "button", class: "chip" + ((i.cat || "other") === c ? " on" : "") + (onList.has(c) ? " here" : ""),
      role: "option", "aria-selected": String((i.cat || "other") === c), onclick: () => pick(c) }, catLabel(c)))),
    h("div", { class: "row" }, h("label", { class: "grow" }, tr("move.new"), h("input", { id: "mcat", name: "mcat", maxlength: 30, placeholder: tr("cat.typePh"), autocomplete: "off" })),
      h("button", { type: "submit", class: "primary" }, tr("move.ok"))));
  return h("div", { class: "sheet-wrap", onclick: e => { if (e.target === e.currentTarget) close(); } }, f);
}
async function moveItem(i, cat) {
  if (cat === i.cat && i.catSet) { render(); return; }
  i.cat = cat; i.catSet = true; render();
  rememberMyCat(i.name, cat);
  await updateDoc(doc(db, "lists", cur.id, "items", i.id), { cat, catSet: true }).catch(() => {});
  await updateDoc(doc(db, "lists", cur.id), rememberUpd(i, false)).catch(() => {});
}

function listView() {
  const l = cur.list;
  if (cur.missing && !l) return [brand(null, ""), h("div", { class: "panel" }, h("p", { text: tr("list.missing") }), h("button", { onclick: goHome }, tr("tab.lists")))];
  if (!l) return [brand(null, ""), h("div", { class: "panel" }, h("p", { class: "muted", text: tr("loading") }))];
  const admin = l.createdBy === me.uid;
  // Where rows sit on screen (ticked rows linger in place for a moment, see toggleDone).
  const open = cur.items.filter(i => !sitsInCart(i)), done = cur.items.filter(sitsInCart).sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0));
  // Group open items by aisle, in shopping order; inside an aisle, A–Z.
  // Built-in aisles in shopping order, your own categories (A–Z) just before "Other".
  const order = [...CATS.filter(c => c !== "other"), ...[...new Set(open.map(i => i.cat).filter(c => c && !CATS.includes(c)))].sort((a, b) => a.localeCompare(b, locale())), "other"];
  // Inside a category: A–Z by name (numbers in names sort naturally).
  const coll = new Intl.Collator(locale(), { sensitivity: "base", numeric: true }), byName = (a, b) => coll.compare(a.name, b.name);
  const groups = order.map(c => [c, open.filter(i => (i.cat || "other") === c).sort(byName)]).filter(([, g]) => g.length);
  const share = async () => {
    const url = inviteLink(l.code), text = tr("invite.text", { name: l.name });
    if (navigator.share) { try { await navigator.share({ title: "Cartly", text, url }); } catch {} }
    else { try { await navigator.clipboard.writeText(url); toast(tr("invite.copied")); } catch { prompt("", url); } }
  };
  const uids = [...(l.memberUids || [])].sort((a, b) => (b === me.uid) - (a === me.uid)), shared = uids.length > 1;
  const editing = ui.edit && cur.items.find(i => i.id === ui.edit);
  const moving = ui.move && cur.items.find(i => i.id === ui.move);

  const settings = ui.settings ? h("section", { class: "panel", id: "settings" },
    // One row: photo (tap to add or change; the small × removes it) · name · Save. Others see the name as text.
    h("form", { class: "row set-row", onsubmit: async e => { e.preventDefault(); if (!admin) return; await renameList(l, e.target.lname.value); ui.settings = false; render(); } },
      h("span", { class: "set-pic" },
        h("button", { type: "button", class: "list-head-pic", "aria-label": l.photo ? tr("photo.change") : tr("photo.add"), title: l.photo ? tr("photo.change") : tr("photo.add"), onclick: () => pickListPhoto(l) },
          listAvatar(l, "head-pic"), l.photo ? null : iconEl("camera", "cam", 12, 2.2)),
        l.photo ? h("button", { type: "button", class: "pic-x", "aria-label": tr("photo.remove"), title: tr("photo.remove"), onclick: () => removeListPhoto(l) }, iconEl("close", "", 12, 2.6)) : null),
      admin ? h("input", { id: "lname", name: "lname", class: "grow", value: l.name, maxlength: 40, required: true, placeholder: tr("list.rename"), "aria-label": tr("list.rename") })
        : h("span", { class: "grow set-name", text: l.name }),
      admin ? h("button", { type: "submit" }, tr("save")) : null),
    shared ? h("div", { class: "set-people" }, uids.map(u => h("span", { class: "set-person" }, personAvatar(l, u), h("span", { class: "small", text: memberName(l, u) })))) : null,
    admin ? h("button", { class: "danger", onclick: () => { if (confirm(tr("del.confirm", { name: l.name }))) deleteList(l); } }, tr("del.button"))
      : h("button", { class: "danger", onclick: () => { if (confirm(tr("leave.confirm", { name: l.name }))) leaveList(l); } }, tr("leave.button"))) : null;

  const head = h("button", { class: "list-head-pic", "aria-label": l.photo ? tr("photo.change") : tr("photo.add"), title: l.photo ? tr("photo.change") : tr("photo.add"), onclick: () => pickListPhoto(l) },
    listAvatar(l, "head-pic"), l.photo ? null : iconEl("camera", "cam", 12, 2.2));
  return [brand(null, l.name, { logo: head, onTitle: () => openSettings(), titleHint: tr("list.settings"),
      // Who is on the list: faces under the title, names in the settings panel (tap). Alone on it: nothing to show.
      under: shared ? h("button", { class: "ghost head-people", "aria-expanded": String(!!ui.settings), title: tr("list.people", { n: uids.length }), onclick: () => openSettings() }, peopleStack(l, 6)) : null,
      action: svgBtn({ class: "ghost icon-btn share-list", "aria-label": tr("invite.share"), title: tr("invite.share"), onclick: share }, navigator.share ? ICON_SHARE : ICON_COPY) }),
    settings,
    h("section", { class: "panel items", id: "items" },
      !cur.loaded && !cur.items.length ? h("p", { class: "muted", text: tr("loading") })
        : !open.length ? h("div", { class: "empty" + (done.length ? "" : " tappable"), role: done.length ? null : "button", tabindex: done.length ? null : "0",
            onclick: done.length ? null : openAdd, onkeydown: done.length ? null : (e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openAdd(); } }) }, (() => { const d = h("div", { class: "empty-ico", "aria-hidden": "true" }); d.innerHTML = done.length ? ART_DONE : ART_EMPTY; return d; })(),
            h("p", { class: "muted", text: done.length ? tr("list.allDone") : tr("list.empty") }))
        // Aisle headings only pay off on longer lists: up to GROUP_MIN items it's one flat list, in the order added.
        // Counted over the whole list (cart included), so ticking items never flips the layout.
        // …unless someone chose a category by hand: then the list always shows its categories.
        : cur.items.length <= GROUP_MIN && !cur.items.some(i => i.catSet) ? h("div", { class: "aisle flat" }, open.slice().sort((a, b) => (a.at || 0) - (b.at || 0)).map(i => itemRow(i, l)))
        : groups.map(([c, g]) => h("div", { class: "aisle", "data-cat": c },
            h("h3", {}, catLabel(c), h("span", { class: "count", text: " " + g.length })),
            g.map(i => itemRow(i, l))))),
    done.length ? h("section", { class: "panel cart" },
      h("div", { class: "cart-head" },
        h("button", { class: "ghost cart-toggle grow", "aria-expanded": String(ui.cartOpen), onclick: () => { ui.cartOpen = !ui.cartOpen; render(); } },
          iconEl("chevron", "caret" + (ui.cartOpen ? " open" : ""), 18), " ", tr("cart.title", { n: done.length })),
        h("button", { class: "ghost clear", onclick: clearCart }, tr("cart.clear"))),
      ui.cartOpen ? done.map(i => itemRow(i, l)) : null) : null,
    editing ? editSheet(editing) : null,
    moving ? moveSheet(moving) : null];
}

/* ---------- open counts on the home screen ----------
   Each list on the home screen shows how many items are still to buy. The count is kept on the
   list document whenever its items change, so the home screen needs no extra reads. */
let lastCount = {};
function syncOpenCount() {
  if (!cur.id || !cur.loaded || !cur.list || cur.fromSnap) return;
  const n = openItems().length;
  if (cur.list.openCount === n || lastCount[cur.id] === n) return;
  lastCount[cur.id] = n;
  updateDoc(doc(db, "lists", cur.id), { openCount: n }).catch(() => {});
}

/* ---------- shared into Cartly (Android share sheet) ----------
   The installed app is a share target (manifest "share_target", GET): Chrome opens ./?share_title=…&share_text=…&share_url=….
   We keep what was shared in sessionStorage (it survives a sign-in), tidy the address bar, and ask which list it goes on. */
const SHARE_KEY = "ct-share";
function readShare() {
  const q = new URLSearchParams(location.search);
  if (q.has("share_url") || q.has("share_text") || q.has("share_title")) {
    const raw = { title: q.get("share_title") || "", text: q.get("share_text") || "", url: q.get("share_url") || "" };
    try { sessionStorage.setItem(SHARE_KEY, JSON.stringify(raw)); } catch {}
    history.replaceState(null, "", location.pathname);
  }
  try { return JSON.parse(sessionStorage.getItem(SHARE_KEY) || "null"); } catch { return null; }
}
// Many apps put the link in "text" instead of "url", and page titles carry the shop's name ("Kaffee 1kg | Shop").
function shareEntry(raw) {
  const fromText = splitLink(raw.text), link = safeLink(raw.url) || fromText.link;
  // The Amazon app shares "Check this out at Amazon" (subject or text): that says nothing about the item.
  const title = (raw.title || "").split(/\s+[|–—·]\s+|\s+-\s+/)[0].trim().replace(GENERIC_TITLE, "");
  const text = (fromText.text || "").replace(/[\s:]+$/, "").replace(GENERIC_TITLE, "");
  const name = (title || text || (link ? nameFromLink(link) : "")).slice(0, 60);
  return { name, link, fromLink: !title && !text };
}
function clearShare() { ui.share = null; try { sessionStorage.removeItem(SHARE_KEY); } catch {} }
async function addSharedTo(listId) {
  const name = ($("#sname")?.value || ui.share.name).trim(), link = ui.share.link;
  if (!name && !link) return;
  clearShare(); openList(listId);
  await addItem([name, link].filter(Boolean).join(" "));
  toast(tr("share.added", { name: name || link }));
}
function shareView() {
  const s = ui.share;
  // Shared without a usable title: ask the title fetcher once, and fill the name if it wasn't edited.
  if (s.link && s.fromLink && !s.asked) {
    s.asked = true;
    fetchTitle(s.link).then(t => { const el = $("#sname"); if (t && ui.share === s && el && el.value === s.name) { s.name = el.value = t; } });
  }
  return [brand(() => { clearShare(); render(); }, tr("share.title")),
    h("section", { class: "panel" },
      h("label", {}, tr("edit.name"), h("input", { id: "sname", value: s.name, maxlength: 60, placeholder: tr("add.ph") })),
      s.link ? h("p", { class: "muted small link-line" }, iconEl("link", "inline", 14), h("a", { href: s.link, target: "_blank", rel: "noopener noreferrer", text: linkHost(s.link) })) : null),
    h("section", { class: "panel" },
      h("h3", { text: tr("share.pick") }),
      !listsLoaded ? h("p", { class: "muted", text: tr("loading") })
        : lists.length ? h("div", { class: "lists" }, lists.map(l => h("button", { class: "list-row", onclick: () => addSharedTo(l.id) },
            listAvatar(l),
            h("span", { class: "grow" }, h("b", { class: "list-name", text: l.name })),
            h("span", { class: "chev", "aria-hidden": "true", text: "+" }))))
        : h("p", { class: "muted", text: me.isAnonymous ? tr("home.emptyGuest") : tr("home.empty") }))];
}

/* ---------- boot ---------- */
applyTheme(getTheme());
{ const raw = readShare(); if (raw) { ui.share = shareEntry(raw); if (!ui.share.name && !ui.share.link) clearShare(); } }
if ("serviceWorker" in navigator) {
  addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
  navigator.serviceWorker.addEventListener("message", e => {
    if (e.data?.type !== "cartly-updated") return;
    if (!ui.edit && !ui.adding && performance.now() < 4000) location.reload();
    else toast(tr("app.updated"), { label: tr("app.reload"), run: () => location.reload() });
  });
  navigator.serviceWorker.startMessages?.();
}
/* ---------- instant start ----------
   The last screen (who is signed in, the lists, the open list and its items) is kept on the phone, so the
   next start shows it at once instead of waiting for Firebase and Google's sign-in check. Live data replaces
   it as soon as it arrives; signing out removes it. */
const SNAP_KEY = "ct-snap";
const plainMe = u => ({ uid: u.uid, displayName: u.displayName || "", email: u.email || "", photoURL: u.photoURL || "", isAnonymous: !!u.isAnonymous,
  providerData: (u.providerData || []).map(p => ({ providerId: p?.providerId || "", photoURL: p?.photoURL || "", displayName: p?.displayName || "" })) });
function readSnap() { try { const v = JSON.parse(localStorage.getItem(SNAP_KEY) || "null"); return v?.v === 1 && v.me?.uid ? v : null; } catch { return null; } }
function dropSnap() { clearTimeout(saveSnap.t); try { localStorage.removeItem(SNAP_KEY); } catch {} }
function saveSnap(now) {
  clearTimeout(saveSnap.t);
  if (!now) { saveSnap.t = setTimeout(() => saveSnap(true), 1000); return; }
  if (!me || !authKnown || !listsLoaded) return;
  const list = cur.id && cur.list && cur.loaded ? { id: cur.id, list: cur.list, items: cur.items } : null;
  let text = JSON.stringify({ v: 1, me: plainMe(me), lists, list });
  if (text.length > 1500000) text = JSON.stringify({ v: 1, me: plainMe(me), lists: lists.map(({ photo, ...l }) => l), list }); // many list photos: leave them out
  try { localStorage.setItem(SNAP_KEY, text); } catch { dropSnap(); }
}
addEventListener("visibilitychange", () => { if (document.hidden && saveSnap.t) saveSnap(true); });

// Until Firebase knows who is signed in, taps that need it wait; the rest (opening a list, the add sheet,
// ticking, typing) work right away on the copy and are saved once Firebase is there.
const snap = (() => {
  const s = readSnap();
  if (!s || ui.share || /^#join-/.test(location.hash)) return s;
  me = s.me; lists = s.lists || []; listsLoaded = true;
  const want = (location.hash.match(/^#list-([a-z0-9]+)$/) || [])[1] || lastListId();
  if (want && s.list?.id === want) { cur.id = want; cur.list = s.list.list; cur.items = (s.list.items || []).map(freshItem); cur.loaded = true; cur.fromSnap = true; }
  else if (want) { cur.id = want; cur.list = lists.find(l => l.id === want) || null; } // its items come with Firebase
  s.used = true;
  render();
  return s;
})();
// Never signed in on this device (e.g. opening an invite for the first time): show the sign-in page at once.
if (!snap) indexedDB.databases?.().then(dbs => {
  let stored = dbs.some(d => d.name === "firebaseLocalStorageDb");
  try { stored ||= Object.keys(localStorage).some(k => k.startsWith("firebase:")); } catch {}
  if (!stored && !authKnown && !me) render();
}).catch(() => {});

// A pending sign-in by redirect (popup blocked) is finished by the sign-in helper, as before.
const pendingRedirect = () => { try { return Object.keys(sessionStorage).some(k => k.startsWith("firebase:pendingRedirect")); } catch { return false; } };
setBusy("auth", "on");
fbLoaded = Promise.all(["app", "auth", "firestore"].map(n => import(SDK + "firebase-" + n + ".js"))).then(([FA, FAuth, FS]) => {
  const fbApp = FA.initializeApp(firebaseConfig);
  A = FAuth;
  // Phones used to load Google's sign-in helper (a hidden page from Google, several requests) on every start, before
  // anything showed. It is only needed to sign in, so it is left out when a Google user is already signed in on this
  // phone; the sign-in buttons pass it themselves. Guests keep it ("Save with Google" opens a popup).
  const helper = !snap || snap.me.isAnonymous || pendingRedirect();
  auth = FAuth.initializeAuth(fbApp, { persistence: [FAuth.indexedDBLocalPersistence, FAuth.browserLocalPersistence, FAuth.browserSessionPersistence],
    ...(helper ? { popupRedirectResolver: FAuth.browserPopupRedirectResolver } : {}) });
  // Lists and items are kept on the phone too, so the app opens and works in a supermarket without signal.
  try { db = FS.initializeFirestore(fbApp, { localCache: FS.persistentLocalCache({ tabManager: FS.persistentMultipleTabManager() }) }); }
  catch { db = FS.getFirestore(fbApp); }
  fs = FS;
  FAuth.onAuthStateChanged(auth, onAuth);
});
fbLoaded.catch(() => { setBusy("auth", "off"); if (!me) render(); toast(tr("signin.offline")); });

async function onAuth(user) {
  setBusy("auth", "off");
  const first = !authKnown; authKnown = true; authReady.ok();
  const same = first && user && snap?.used && snap.me.uid === user.uid; // the copy on screen is this user's: keep it until live data comes
  me = user; unsubLists?.();
  if (!same) { lists = []; listsLoaded = false; }
  if (!me) { dropSnap(); closeList(); render(); return; }
  watchLists();
  const j = location.hash.match(/^#join-([A-Za-z0-9]{6})$/), lm = location.hash.match(/^#list-([a-z0-9]+)$/);
  if (same && !j) { if (cur.id && !cur.unsubs.length) listenList(); render(); return; } // the list on screen starts syncing; open sheets stay open
  if (j) { try { await joinByCode(j[1]); } catch (e) { history.replaceState(null, "", location.pathname); render(); toast(e.known ? e.message : tr("err.generic")); } }
  else if (lm && !ui.share) openList(lm[1], false);
  else if (!ui.share && lastListId()) openList(lastListId(), false); // open on the list used last, like a tab app
  else render();
}
