// Smoke test against a fake Firebase (tools/test/stubs): no network, no real data.
//   node tools/test/smoke.js            signed-in user (Markus, u1)
//   GUEST=1 node tools/test/smoke.js    guest account
// Needs Playwright with Chromium (require('playwright')). Screenshots go to tools/test/out/.
const { chromium } = require("playwright");
const path = require("path"), fs = require("fs");
const ROOT = path.resolve(__dirname, "../.."), STUBS = path.join(__dirname, "stubs"), OUT = path.join(__dirname, "out");
fs.mkdirSync(OUT, { recursive: true });

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: process.env.LANG_DE ? "de-AT" : "en-GB" });
  const errs = []; p.on("pageerror", e => errs.push(e.message)); p.on("console", m => { if (m.type() === "error") errs.push(m.text()); });
  await p.route("https://www.gstatic.com/firebasejs/**", r => {
    const u = r.request().url();
    const f = u.includes("auth") ? (process.env.GUEST ? "firebase-auth-guest.js" : "firebase-auth.js") : u.includes("firestore") ? "firebase-firestore.js" : "firebase-app.js";
    r.fulfill({ path: path.join(STUBS, f), contentType: "text/javascript" });
  });
  await p.route("http://ct.local/**", r => {
    const rel = new URL(r.request().url()).pathname.replace(/^\//, "") || "index.html";
    if (rel === "sw.js") return r.fulfill({ status: 404, body: "" });
    // Turn on the page-title lookup against a fake title fetcher.
    if (rel === "firebase-config.js") return r.fulfill({ contentType: "text/javascript", body: fs.readFileSync(path.join(ROOT, rel), "utf8").replace(/TITLE_API = "[^"]*"/, 'TITLE_API = "http://title.local"') });
    r.fulfill({ path: path.join(ROOT, rel) });
  });
  await p.route("http://title.local/**", r => {
    const q = new URL(r.request().url());
    if (q.pathname === "/icon") return r.fulfill({ contentType: "image/png", path: path.join(STUBS, "product.png") }); // shop icon
    const u = q.searchParams.get("url");
    r.fulfill({ json: { title: u.includes("billa") ? "Clever Vollmilch 3,5% 1l | BILLA Online Shop" : "",
      image: u.includes("billa") ? "http://img.local/milk.png" : u.includes("filter") ? "http://img.local/missing.png" : "" }, headers: { "Access-Control-Allow-Origin": "*" } });
  });
  // Product photos: one that loads, one that doesn't (falls back to the emoji).
  await p.route("http://img.local/**", r => r.request().url().includes("milk")
    ? r.fulfill({ contentType: "image/png", path: path.join(STUBS, "product.png") })
    : r.fulfill({ contentType: "text/html", body: "not an image" }));
  const ok = (name, cond) => { console.log((cond ? "ok   " : "FAIL ") + name); if (!cond) process.exitCode = 1; };
  const shot = n => p.screenshot({ path: path.join(OUT, n + ".png") });

  await p.goto("http://ct.local/index.html"); await p.waitForTimeout(800);
  await shot("home");
  ok("home lists both lists", (await p.$$(".list-row")).length === 2);
  // Avatars: Family has Markus + Anna; a list with six people shows three faces and "+3"
  await p.evaluate(() => { const l = window.__store.get("lists/l2"); window.__store.set("lists/l2", { ...l, memberUids: ["u1","a","b","c","d","e"], members: { u1: { name: "Markus" }, a: { name: "Anna Berg" }, b: { name: "Ben" }, c: { name: "Cleo" }, d: { name: "Dora" }, e: { name: "Emil" } } }); window.__fire(); });
  await p.waitForTimeout(500);
  const stacks = await p.$$eval(".list-row .pstack", els => els.map(e => e.textContent));
  { const c = stacks.some(t => /^[A-Z]{2}$/.test(t)) && stacks.some(t => /\+3$/.test(t)); if (!c) console.log("stacks:", JSON.stringify(stacks)); ok("each list shows its people as avatars (+N when many)", c); }
  await shot("home-people");
  // Install as an app: a fake install prompt shows the card and the menu item; Install calls prompt().
  await p.evaluate(() => { const e = new Event("beforeinstallprompt"); e.prompt = () => { window.__prompted = true; }; e.userChoice = Promise.resolve({ outcome: "accepted" }); dispatchEvent(e); });
  await p.waitForTimeout(100);
  ok("install card shows when the browser offers it", await p.$(".install-card") !== null);
  await p.click("#acctbtn"); ok("menu has Install app", await p.$(".menu-item >> text=Install app") !== null); await p.click("#acctbtn");
  await shot("home-install");
  await p.click(".install-card button.primary"); await p.waitForTimeout(200);
  ok("install button opens the prompt, card goes away", await p.evaluate(() => window.__prompted) && !(await p.$(".install-card")));
  // A very long list name without spaces stays inside its row (ellipsis), on Lists and in the list header.
  { const LONG = "DieLängsteEinkaufslisteDerWeltMitEinemRiesigenNamenOhneLeerzeichen";
    const old = await p.evaluate(() => window.__store.get("lists/l2").name);
    await p.evaluate(n => { const l = window.__store.get("lists/l2"); window.__store.set("lists/l2", { ...l, name: n }); window.__fire(); }, LONG);
    await p.waitForTimeout(300); await shot("home-longname");
    const fits = sel => p.$$eval(sel, els => els.every(e => { const r = e.getBoundingClientRect(), c = e.closest(".panel,.top,header,#app").getBoundingClientRect(); return r.right <= c.right + 0.5 && r.left >= c.left - 0.5; }));
    ok("long list name stays inside its row", await fits(".list-row .list-name") && (await p.evaluate(() => document.documentElement.scrollWidth)) <= 390);
    await p.click(".list-row:has-text('DieLängste')"); await p.waitForTimeout(500); await shot("list-longname");
    ok("header has the share button and the people, no share card", (await p.$$("header .share-list")).length === 1 && (await p.$$("header .head-people .pav")).length === 6 && !(await p.$(".invite")));
    ok("shared list: the photo is as tall as title and faces together", await p.evaluate(() => { const r = q => document.querySelector(q).getBoundingClientRect(), a = r("header .head-pic"); return a.height === 56 && a.width === 56 && a.top <= r("header .list-title").top + 2 && a.bottom >= r("header .head-people .pav").bottom - 2; }));
    await p.click(".head-people"); await p.waitForTimeout(200); await shot("list-people");
    ok("tapping the faces shows everyone's name", (await p.$$(".set-person")).length === 6 && /Anna Berg/.test(await p.textContent(".set-people")));
    await p.click(".head-people"); await p.waitForTimeout(200);
    await p.evaluate(() => { navigator.share = d => { window.__inv = d; return Promise.resolve(); }; }); await p.click(".share-list");
    ok("share button in the header shares the invite link", /#join-[A-Z0-9]{6}$/.test(await p.evaluate(() => window.__inv?.url || "")));
    ok("long list name stays inside the list header", await fits(".list-title") && (await p.evaluate(() => document.documentElement.scrollWidth)) <= 390);
    await p.evaluate(n => { const l = window.__store.get("lists/l2"); window.__store.set("lists/l2", { ...l, name: n }); window.__fire(); }, old);
    await p.click(".tab[data-tab=lists]"); await p.waitForTimeout(600); }

  // Archive (per person, like MoneTrip): swipe a list left, it moves behind the archive button; swipe left there brings it back.
  const swipeList = async (txt, dir) => { const bb = await p.locator(".list-swipe", { hasText: txt }).boundingBox();
    const x0 = dir < 0 ? bb.x + bb.width - 30 : bb.x + 30;
    await p.mouse.move(x0, bb.y + bb.height / 2); await p.mouse.down();
    for (let i = 1; i <= 10; i++) await p.mouse.move(x0 + dir * i * 25, bb.y + bb.height / 2);
    await p.mouse.up(); await p.waitForTimeout(600); };
  const swipeLeft = txt => swipeList(txt, -1), swipeRight = txt => swipeList(txt, 1);
  ok("no archive button while nothing is archived", !(await p.$(".arch-btn")));
  await swipeLeft("Party Saturday");
  ok("swipe left archives the list for me only", (await p.$$(".list-row")).length === 1 && (await p.evaluate(() => window.__store.get("lists/l2").archivedBy)).join() === "u1" && /1/.test(await p.textContent(".arch-btn b")));
  await shot("home-archived");
  await p.click(".arch-btn"); await p.waitForTimeout(200);
  ok("archive button shows archived lists", (await p.$$(".list-row")).length === 1 && /Party Saturday/.test(await p.textContent(".lists")) && !(await p.$("#newname")));
  await shot("archive");
  await swipeRight("Party Saturday");
  ok("swipe right in the archive restores it, back to your lists", (await p.$$(".list-row")).length === 2 && !(await p.$(".arch-btn")) && (await p.evaluate(() => window.__store.get("lists/l2").archivedBy)).length === 0);

  // In the archive, swipe left deletes (your own list, for everyone) or leaves (someone else's), after asking.
  await p.evaluate(() => { const l = window.__store.get("lists/l2");
    window.__store.set("lists/l3", { ...l, name: "Old trip", code: "OLD111", archivedBy: ["u1"] }); window.__store.set("lists/l3/items/x1", { name: "Zelt", done: false, at: 1 });
    window.__store.set("lists/l4", { ...l, name: "Annas list", code: "ANN222", createdBy: "u2", memberUids: ["u2", "u1"], archivedBy: ["u1"] }); window.__fire(); });
  await p.waitForTimeout(300); await p.click(".arch-btn"); await p.waitForTimeout(200);
  let asked = "", answer = false; const onDlg = d => { asked = d.message(); answer ? d.accept() : d.dismiss(); }; p.on("dialog", onDlg);
  await swipeLeft("Old trip");
  ok("archive: swipe left asks before deleting; No keeps it", /Old trip/.test(asked) && (await p.evaluate(() => window.__store.has("lists/l3"))) && /Old trip/.test(await p.textContent(".lists")) && await p.$(".list-swipe.leaving") === null);
  answer = true; await swipeLeft("Old trip");
  ok("archive: Yes deletes your list and its items", !(await p.evaluate(() => window.__store.has("lists/l3") || window.__store.has("lists/l3/items/x1"))));
  asked = ""; await swipeLeft("Annas list");
  ok("archive: on someone else's list swipe left leaves it", /Annas list/.test(asked) && (await p.evaluate(() => window.__store.get("lists/l4").memberUids.join())) === "u2");
  p.off("dialog", onDlg);
  // (The fake Firestore ignores where(), so drop the left list by hand, as the real query would.)
  await p.evaluate(() => { window.__store.delete("lists/l4"); window.__fire(); }); await p.waitForTimeout(300);
  ok("back on your lists once the archive is empty", !(await p.$(".arch-btn")) && (await p.$$(".list-row")).length === 2);

  await p.click(".list-row >> text=Family"); await p.waitForTimeout(500);
  await shot("list");
  ok("short list is flat, without aisle headings", (await p.$$(".aisle.flat")).length === 1 && !(await p.$(".aisle h3")) && (await p.$$(".items .swipe")).length === 2);
  ok("ticked item sits in the cart", /1/.test(await p.textContent(".cart-toggle")));

  if (!process.env.GUEST) {
    await p.click(".tab--add"); await p.waitForTimeout(400);
    ok("+ opens the add sheet with focus", await p.evaluate(() => document.activeElement?.id === "qadd"));
    ok("suggestions show often bought items", (await p.$$(".sugs .chip")).length === 3);
    await p.fill("#qadd", "2 Milch"); await p.waitForTimeout(100);
    await shot("add-sheet");
    await p.keyboard.press("Enter"); await p.waitForTimeout(500);
    await p.fill("#qadd", "Hafermilch"); await p.keyboard.press("Enter"); await p.waitForTimeout(500);
    await p.click(".sugs .chip >> text=Kaffee"); await p.waitForTimeout(500);
    ok("sheet stays open, suggestions on one line", await p.$(".sheet.add") !== null && await p.$eval(".sugs", e => new Set([...e.children].map(c => c.offsetTop)).size <= 1));
    await shot("add-sheet-after");
    await p.keyboard.press("Escape"); await p.waitForTimeout(300);
    const names = await p.$$eval(".items .item-name", es => es.map(e => e.textContent));
    ok("new items are on the list", ["Milch", "Hafermilch", "Kaffee"].every(n => names.some(x => x.startsWith(n))));
    const milk = await p.evaluate(() => [...window.__store].find(([k, v]) => k.startsWith("lists/l1/items/") && v.name === "Milch")?.[1]);
    ok("amount and aisle parsed (2 Milch → qty 2, dairy, 🥛)", milk && milk.qty === "2" && milk.cat === "dairy" && milk.icon === "🥛");
    // − / + beside a plain count above 1; tapping them never ticks the item
    const milkQ = () => p.evaluate(() => [...window.__store].find(([k, v]) => k.startsWith("lists/l1/items/") && v.name === "Milch")[1]);
    const milkRow = p.locator(".items .swipe", { hasText: "Milch" }).filter({ hasNotText: "Hafer" });
    await milkRow.locator(".qty-step").nth(1).click(); await p.waitForTimeout(200);
    ok("+ raises the count without ticking", (await milkQ()).qty === "3" && !(await milkQ()).done);
    await milkRow.locator(".qty-step").nth(0).click(); await p.waitForTimeout(150);
    await milkRow.locator(".qty-step").nth(0).click(); await p.waitForTimeout(200);
    ok("− down to 1 clears the amount and hides the buttons", (await milkQ()).qty === "" && !(await milkQ()).done && await milkRow.locator(".qty-step").count() === 0);

    // Long press on a grouped list: lift the row, drag it onto another category, drop (not ticked)
    const kRow = async () => { for (const e of await p.$$(".items .item-fg")) if ((await e.$eval(".item-name", n => n.firstChild.textContent)) === "Kaffee") return e; };
    await (await kRow()).evaluate(e => e.scrollIntoView({ block: "center" })); await p.waitForTimeout(300);
    const kb = await (await kRow()).boundingBox();
    await p.mouse.move(kb.x + 60, kb.y + kb.height / 2); await p.mouse.down(); await p.waitForTimeout(650);
    ok("long press lifts the row", await p.$(".swipe.lifted") !== null);
    const dairy = await p.$('#items .aisle[data-cat="dairy"]'); const db0 = await dairy.boundingBox();
    for (let k = 1; k <= 12; k++) await p.mouse.move(kb.x + 60, kb.y + kb.height / 2 + (db0.y + db0.height / 2 - kb.y - kb.height / 2) * k / 12);
    ok("the category under the finger lights up", await p.$('#items .aisle[data-cat="dairy"].drop-here') !== null);
    await shot("drag");
    await p.mouse.up(); await p.waitForTimeout(400);
    const kaffeeQ = () => p.evaluate(() => [...window.__store].find(([k, v]) => k.startsWith("lists/l1/items/") && v.name === "Kaffee")[1]);
    const kfm = await kaffeeQ();
    ok("dropping moves it there (hand-picked, remembered, not ticked)", kfm.cat === "dairy" && kfm.catSet === true && !kfm.done && (await p.evaluate(() => JSON.parse(localStorage.getItem("ct-cats") || "{}").kaffee)) === "dairy" && await p.$(".swipe.lifted") === null && await p.$(".sheet") === null);
    // Same with a real touch (Android): the page must not scroll away and the drop must land
    const cdp = await p.context().newCDPSession(p);
    await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 1 });
    const tRow = async () => { for (const e of await p.$$(".items .item-fg")) if ((await e.$eval(".item-name", n => n.firstChild.textContent)) === "Tomaten") return e; };
    await (await tRow()).evaluate(e => e.scrollIntoView({ block: "center" })); await p.waitForTimeout(300);
    const tb = await (await tRow()).boundingBox(), sy0 = await p.evaluate(() => scrollY);
    const tx = tb.x + 60, ty = tb.y + tb.height / 2;
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: tx, y: ty }] }); await p.waitForTimeout(650);
    const dr = await (await p.$('#items .aisle[data-cat="dairy"]')).boundingBox(), toY = dr.y + dr.height / 2;
    for (let k = 1; k <= 12; k++) { await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: tx, y: ty + (toY - ty) * k / 12 }] }); await p.waitForTimeout(16); }
    const sy1 = await p.evaluate(() => scrollY), lit = await p.$('#items .aisle[data-cat="dairy"].drop-here') !== null;
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await p.waitForTimeout(400);
    const tom = await p.evaluate(() => window.__store.get("lists/l1/items/i2"));
    ok("touch drag: no page scroll, drop lands", lit && Math.abs(sy1 - sy0) < 40 && tom.cat === "dairy" && !tom.done);
    // A live update redraws the list while a finger rests on a row: its long press must not start a drag that never ends
    { const first = async () => { const e = await p.$(".items .item-fg"); await e.evaluate(x => x.scrollIntoView({ block: "center" })); await p.waitForTimeout(200); return e.boundingBox(); };
      const r = await first(), at = [{ x: r.x + 60, y: r.y + r.height / 2 }];
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: at }); await p.waitForTimeout(200);
      await p.evaluate(() => window.__fire()); await p.waitForTimeout(600);
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await p.waitForTimeout(200);
      await p.evaluate(() => { window.__store.set("lists/l1/items/live", { name: "Live", qty: "", cat: "other", icon: "🛒", done: false, at: 9, by: "u2" }); window.__fire(); }); await p.waitForTimeout(400);
      ok("redraw during a long press doesn't freeze the list", await p.$('.swipe[data-id="live"]') !== null && await p.$(".drop-here") === null);
      ok("…and opens nothing", await p.$(".sheet") === null);
      // An interrupted drag (finger-up never arrives) ends when the app goes to the background
      const q = await first();
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: q.x + 60, y: q.y + q.height / 2 }] }); await p.waitForTimeout(650);
      const lifted = await p.$(".swipe.lifted") !== null; await p.evaluate(() => dispatchEvent(new Event("blur"))); await p.waitForTimeout(100);
      ok("an interrupted drag lets go", lifted && await p.$(".swipe.lifted") === null && await p.$(".drop-here") === null);
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      // A second finger on another row must not leave a drag behind
      const pt = { x: q.x + 60, y: q.y + q.height / 2, id: 0 };
      await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 2 });
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [pt] }); await p.waitForTimeout(100);
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [pt, { ...pt, y: pt.y + 140, id: 1 }] }); await p.waitForTimeout(700);
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await p.waitForTimeout(200);
      ok("two fingers: no drag left behind", await p.$(".swipe.lifted") === null && await p.$(".drop-here") === null);
      await p.evaluate(() => { window.__store.delete("lists/l1/items/live"); window.__fire(); }); await p.waitForTimeout(300); }
    await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: false });

    const l1 = await p.evaluate(() => window.__store.get("lists/l1"));
    ok("suggestion counts remembered", l1.recents.milch.n === 6 && l1.recents.hafermilch?.n === 1 && l1.openCount === 5);

    // Commas split into several items; a decimal comma ("1,5 kg") stays one amount
    await p.click(".tab--add"); await p.waitForTimeout(300);
    await p.fill("#qadd", "Bananen, 1,5 kg Mehl, Senf"); await p.waitForTimeout(50);
    ok("preview lists all three", (await p.$$(".many-item")).length === 3);
    await p.press("#qadd", "Enter"); await p.waitForTimeout(1200);
    const got = await p.evaluate(() => [...window.__store].filter(([k]) => k.startsWith("lists/l1/items/")).map(([, v]) => v));
    ok("comma list adds three items", ["Bananen", "Mehl", "Senf"].every(n => got.some(v => v.name === n)) && got.find(v => v.name === "Mehl").qty === "1,5kg");
    // A pasted list: headings become categories, one item per line, enumerations split, remarks stay whole
    { const LIST = "Beach bag\n\n• Towel, sun cream, water bottle\n• Snacks, and check the best-before date\n• Tent pegs (steel, not plastic)\n\nCabin box (from 3 May)\n\n• 2–3 candles\n• 2 onions, chopped\n• Towel\n";
      const before = await p.evaluate(() => [...window.__store.keys()].filter(k => k.startsWith("lists/l1/items/")));
      await p.evaluate(t => { const el = document.getElementById("qadd"); el.focus(); const d = new DataTransfer(); d.setData("text/plain", t); el.dispatchEvent(new ClipboardEvent("paste", { clipboardData: d, bubbles: true })); document.execCommand("insertText", false, t); }, LIST);
      await p.waitForTimeout(150);
      ok("pasted list: preview grouped by heading", (await p.$$eval(".many-head", es => es.map(e => e.textContent).join())) === "Beach bag,Cabin box");
      await shot("paste-preview");
      await p.click(".sheet.add .add-go"); await p.waitForTimeout(600);
      const neu = () => p.evaluate(b => [...window.__store].filter(([k]) => k.startsWith("lists/l1/items/") && !b.includes(k)).map(([, v]) => [v.cat, v.qty, v.name].join("|")).sort(), before);
      const want = ["Beach bag||Snacks, and check the best-before date", "Beach bag||Sun cream", "Beach bag||Tent pegs (steel, not plastic)", "Beach bag||Towel", "Beach bag||Water bottle", "Cabin box|2–3|Candles", "Cabin box|2|Onions, chopped", "Cabin box||Towel"].sort();
      const now = await neu(); if (now.join() !== want.join()) console.log(now);
      ok("pasted list: headings are categories, lines are items, sheet closes", now.join() === want.join() && !(await p.$(".sheet.add")));
      await shot("paste-list");
      await p.click(".toast-act"); await p.waitForTimeout(400);
      ok("pasted list: Undo takes it all back", (await neu()).length === 0);
      ok("a heading isn't remembered for other lists", !(await p.evaluate(() => localStorage.getItem("ct-cats") || "")).includes("Beach bag"));
      await p.click(".tab--add"); await p.waitForTimeout(300); }
    // ";" in the edit sheet's name splits the item; a hand-picked category and the label go to every part
    { await p.keyboard.press("Escape"); await p.waitForTimeout(200);
      const items = () => p.evaluate(() => [...window.__store].filter(([k]) => /items\/(sp|[^/]{16}$)/.test(k)).map(([k, v]) => [k.split("/").pop() === "sp1" ? "sp1" : "", v.cat, v.qty || "", v.label || "", v.name].join("|")));
      const split = async (extra, name) => {
        await p.evaluate(x => { window.__store.set("lists/l1/items/sp1", { name: "Hat gloves", qty: "", icon: "🧤", cat: "clothing", done: false, at: 1, by: "u1", ...x }); window.__fire(); }, extra); await p.waitForTimeout(200);
        await p.click('.swipe[data-id="sp1"] .item-fg'); await p.waitForTimeout(200);
        await p.fill("#ename", name); await p.click(".sheet.edit button[type=submit]"); await p.waitForTimeout(400); };
      const before = await items();
      await split({ cat: "Snow bag", catSet: true, label: "Ben" }, "Hat; 2 scarves;");
      let now = (await items()).filter(x => !before.includes(x)).sort().join();
      if (now !== "sp1|Snow bag||Ben|Hat,|Snow bag|2|Ben|Scarves".split(",").sort().join()) console.log(now);
      ok("edit: ; splits, category and label kept", now === "sp1|Snow bag||Ben|Hat,|Snow bag|2|Ben|Scarves".split(",").sort().join());
      await shot("edit-split");
      await p.click(".toast-act"); await p.waitForTimeout(300);
      ok("edit split: Undo puts the item back", (await items()).filter(x => !before.includes(x)).join() === "sp1|Snow bag||Ben|Hat gloves");
      await split({}, "Käse; Birnen"); now = (await items()).filter(x => !before.includes(x)).sort().join();
      if (now !== "sp1|dairy|||Käse,|produce|||Birnen".split(",").sort().join()) console.log(now);
      ok("edit split: parts get their own aisle", now === "sp1|dairy|||Käse,|produce|||Birnen".split(",").sort().join());
      await p.click(".toast-act"); await p.waitForTimeout(300);
      await p.evaluate(() => { window.__store.delete("lists/l1/items/sp1"); window.__fire(); }); await p.waitForTimeout(200);
      await p.click(".tab--add"); await p.waitForTimeout(300); }
    // Keyboard stays up: the field is never rebuilt and keeps focus (Enter and the Add button);
    // the list behind scrolls so the new item sits above the sheet. A short viewport stands in for the open keyboard.
    await p.setViewportSize({ width: 390, height: 520 }); await p.waitForTimeout(100);
    await p.evaluate(() => { window.__qadd = document.getElementById("qadd"); });
    for (const n of ["Zahnpasta", "Zucchini"]) { await p.fill("#qadd", n); await p.keyboard.press("Enter"); await p.waitForTimeout(700); }
    await p.fill("#qadd", "Joghurt"); await p.click(".sheet.add button[type=submit]"); await p.waitForTimeout(700);
    ok("field keeps focus and is never rebuilt", await p.evaluate(() => document.activeElement === window.__qadd && window.__qadd.isConnected && window.__qadd.value === ""));
    const seen = await p.evaluate(() => { const row = [...document.querySelectorAll("#app .swipe.item")].find(r => r.textContent.includes("Joghurt")), top = document.querySelector("#addhost .sheet").getBoundingClientRect().top, r = row?.getBoundingClientRect(); return row && r.top >= 0 && r.bottom <= top + 1 && row.classList.contains("fresh"); });
    ok("list scrolls so the new item shows above the sheet", seen);
    await shot("add-reveal");
    await p.setViewportSize({ width: 390, height: 844 });
    await p.keyboard.press("Escape"); await p.waitForTimeout(300);

    // Tick off, then clear the cart
    const swipeRightItem = async name => { const r = await p.$(`.items .item-fg:has-text('${name}')`); const b = await r.boundingBox();
      await p.mouse.move(b.x + 100, b.y + b.height / 2); await p.mouse.down();
      for (let i = 1; i <= 10; i++) await p.mouse.move(b.x + 100 + i * 20, b.y + b.height / 2);
      await p.mouse.up(); };
    // Ticking right after a tab switch must not replay the page slide (the page used to wiggle sideways)
    await p.click(".tab[data-tab=lists]"); await p.waitForTimeout(400); await p.click(".tab[data-tab=list]"); await p.waitForTimeout(400);
    await p.evaluate(() => { window.__wig = []; const t0 = performance.now(); const f = () => { const r = document.querySelector(".items").getBoundingClientRect(); window.__wig.push(Math.round(r.x) + "," + scrollX + "," + document.documentElement.scrollWidth + "," + document.getAnimations().filter(a => /nav-/.test(a.animationName || "")).length); if (performance.now() - t0 < 400) requestAnimationFrame(f); }; requestAnimationFrame(f); });
    await swipeRightItem("Hafermilch"); await p.waitForTimeout(450);
    { const w = await p.evaluate(() => window.__wig); ok("ticking doesn't move the page sideways", w.length > 3 && w.every(v => v === w[0]) && w[0].endsWith(",0")); }
    await swipeRightItem("Hafermilch"); await p.waitForTimeout(1100); // untick again, back to the start

    // Ticking: the row shows ticked and stays put (nothing below it jumps), then moves to the cart after a pause.
    const ys = () => p.$$eval(".items .item-fg", es => es.map(e => e.querySelector(".item-ico").textContent + Math.round(e.getBoundingClientRect().x) + "," + Math.round(e.getBoundingClientRect().y) + "," + Math.round(e.getBoundingClientRect().width)).join("|"));
    const y0 = await ys(), barY = await p.$eval(".tabbar", e => e.getBoundingClientRect().y);
    await swipeRightItem("Brot"); await p.waitForTimeout(250);
    const y1 = await ys(); if (y1 !== y0) console.log(y0 + "\n" + y1);
    ok("ticked row stays in place for a moment, shown ticked", y1 === y0 && await p.$(".items .item-fg.done >> text=Brot") !== null);
    await p.waitForTimeout(560); await shot("to-cart"); await p.waitForTimeout(400);
    ok("then it moves into the cart; the bar didn't move", /2/.test(await p.textContent(".cart-toggle")) && !(await p.$(".items .item-fg >> text=Brot")) && (await p.$eval(".tabbar", e => e.getBoundingClientRect().y)) === barY);
    { const r = await p.$(".items .item-fg >> text=Hafermilch"); const b = await r.boundingBox();
      await p.mouse.move(b.x + 100, b.y + b.height / 2); await p.mouse.down();
      for (let i = 1; i <= 10; i++) await p.mouse.move(b.x + 100 + i * 20, b.y + b.height / 2);
      await p.mouse.up(); await p.waitForTimeout(250);
      ok("swiping right ticks the item (no edit sheet)", await p.$(".items .item-fg.done >> text=Hafermilch") !== null && !(await p.$(".sheet.edit")));
      await p.waitForTimeout(900); }
    await p.click(".cart .clear"); await p.waitForTimeout(400);
    ok("clear empties the cart", !(await p.$(".cart")));

    // Tap a row to edit it
    const row = await p.$(".items .item-fg >> text=Tomaten"); const bb = await row.boundingBox();
    await p.mouse.click(bb.x + 100, bb.y + bb.height / 2); await p.waitForTimeout(400);
    ok("tapping a row opens the edit sheet", (await p.inputValue("#ename").catch(() => "")) === "Tomaten");
    ok("rows have no checkbox, the edit sheet has one", !(await p.$(".items .item-fg .tick")) && await p.$(".sheet.edit .edit-tick[aria-checked=false]") !== null);
    await p.evaluate(() => { window.__shared = []; navigator.share = d => { window.__shared.push(d); return Promise.resolve(); }; });
    await p.click(".sheet.edit .share-item"); await p.waitForTimeout(100);
    ok("sharing an item without a link shares just its name", JSON.stringify(await p.evaluate(() => window.__shared)) === JSON.stringify([{ text: "Tomaten" }]));
    await p.fill("#eqty", "1kg"); await p.click(".sheet.edit button[type=submit]"); await p.waitForTimeout(400);
    ok("edit saved", (await p.evaluate(() => window.__store.get("lists/l1/items/i2").qty)) === "1kg");

    // Links: with a name, alone (the name comes from the link), and via the edit sheet
    await p.click(".tab--add"); await p.waitForTimeout(300);
    await p.fill("#qadd", "Kaffeefilter https://shop.example/filter-4"); await p.waitForTimeout(50);
    ok("preview shows the link's site", /shop\.example/.test(await p.textContent("#addpreview")));
    await p.keyboard.press("Enter"); await p.waitForTimeout(400);
    await p.fill("#qadd", "https://www.billa.at/produkte/clever-milch-3-5-1l/00-123456"); await p.keyboard.press("Enter"); await p.waitForTimeout(400);
    await p.keyboard.press("Escape"); await p.waitForTimeout(300);
    const items = await p.evaluate(() => [...window.__store].filter(([k]) => k.startsWith("lists/l1/items/")).map(([, v]) => v));
    const kf = items.find(v => v.name === "Kaffeefilter"), lo = items.find(v => v.link?.includes("billa.at"));
    ok("item with name and link keeps both", kf && kf.link === "https://shop.example/filter-4");
    ok("link alone gets the page title as its name", lo && lo.name === "Clever Vollmilch 3,5% 1l" && lo.cat === "dairy");
    ok("link gets the product photo, shown where the emoji is", lo?.img === "http://img.local/milk.png"
      && await p.$eval(".item-fg:has-text('Clever Vollmilch') .item-ico", e => e.classList.contains("has-pic") && e.querySelector("img").naturalWidth > 0));
    ok("a photo that won't load falls back to the emoji", kf?.img === "http://img.local/missing.png"
      && await p.$eval(".item-fg:has-text('Kaffeefilter') .item-ico", e => !e.querySelector("img") && /\p{Extended_Pictographic}/u.test(e.textContent)));
    { await p.click(".tab--add"); await p.waitForTimeout(300);
      await p.fill("#qadd", "Tee https://tee.example/gruentee"); await p.keyboard.press("Enter"); await p.waitForTimeout(500);
      await p.keyboard.press("Escape"); await p.waitForTimeout(300);
      const tee = await p.evaluate(() => [...window.__store].find(([k, v]) => k.startsWith("lists/l1/items/") && v.name === "Tee")?.[1]);
      ok("no product photo → the shop's icon instead", tee?.img === "http://title.local/icon?host=tee.example"
        && await p.$eval(".item-fg:has-text('Tee') .item-ico", e => e.classList.contains("has-pic") && e.querySelector("img").naturalWidth > 0)); }
    ok("the photo is remembered with the link", await p.evaluate(() => Object.values(window.__store.get("lists/l1").recents || {}).some(r => r.img === "http://img.local/milk.png")));
    ok("more than 5 items → grouped by aisle, headings without emojis", (await p.$$(".aisle h3")).length >= 3 && !/\p{Extended_Pictographic}/u.test(await p.$$eval(".aisle h3", e => e.map(x => x.textContent).join(""))));
    await shot("links");
    const popup = p.context().waitForEvent("page", { timeout: 2000 }).catch(() => null);
    await p.click(".item-fg:has-text('Kaffeefilter') .item-link"); const pg = await popup; await p.waitForTimeout(300);
    ok("tapping the link opens it and doesn't tick the item", !!pg && !(await p.evaluate(() => [...window.__store].find(([k, v]) => v.name === "Kaffeefilter")[1].done)));
    if (pg) await pg.close();
    { const r = await p.$(".items .item-fg >> text=Kaffeefilter"); const b = await r.boundingBox();
      await p.mouse.click(b.x + 100, b.y + b.height / 2); await p.waitForTimeout(400);
      await p.evaluate(() => { window.__shared = []; }); await p.click(".sheet.edit .share-item"); await p.waitForTimeout(100);
      ok("sharing an item with a link shares name and link", JSON.stringify(await p.evaluate(() => window.__shared)) === JSON.stringify([{ text: "Kaffeefilter", url: "https://shop.example/filter-4" }]));
      await shot("share-item");
      await p.click(".sheet.edit .edit-tick"); await p.waitForTimeout(300);
      ok("the tick in the edit sheet ticks the item and closes the sheet", !(await p.$(".sheet.edit")) && (await p.evaluate(() => [...window.__store].find(([k, v]) => v.name === "Kaffeefilter")[1].done)) === true);
      await p.waitForTimeout(1000); }
    const r2 = await p.$(".items .item-fg >> text=Brot") || await p.$(".items .item-fg >> text=Tomaten"); const b2 = await r2.boundingBox();
    await p.mouse.click(b2.x + 100, b2.y + b2.height / 2); await p.waitForTimeout(400);
    await p.fill("#elink", "javascript:alert(1)"); await p.click(".sheet.edit button[type=submit]"); await p.waitForTimeout(400);
    ok("unsafe links are not saved", !(await p.evaluate(() => window.__store.get("lists/l1/items/i2").link)));

    // Own emojis: pick one while adding, type any emoji when editing; both are remembered
    await p.click(".tab--add"); await p.waitForTimeout(300);
    await p.fill("#qadd", "Pizza"); await p.waitForTimeout(50);
    await p.click("#addpreview .ico-btn"); await p.waitForTimeout(200);
    ok("tapping the emoji opens the picker", (await p.$$(".icon-picker .icon-pick")).length > 80);
    await shot("emoji-picker");
    await p.click(".icon-picker .icon-pick >> text=🎉"); await p.waitForTimeout(150);
    ok("picked emoji shows in the preview", (await p.textContent("#addpreview .ico-btn")) === "🎉");
    await p.keyboard.press("Enter"); await p.waitForTimeout(400);
    await p.keyboard.press("Escape"); await p.waitForTimeout(200);
    const pz = await p.evaluate(() => [...window.__store].find(([k, v]) => k.startsWith("lists/l1/items/") && v.name === "Pizza")?.[1]);
    ok("item gets the picked emoji, list and phone remember it", pz?.icon === "🎉" && (await p.evaluate(() => window.__store.get("lists/l1").recents.pizza.icon)) === "🎉" && (await p.evaluate(() => JSON.parse(localStorage.getItem("ct-icons")).pizza)) === "🎉");
    const rwAll = await p.$$(".items .item-fg"); let rw0 = null; for (const e of rwAll) if ((await e.$eval(".item-name", n => n.firstChild.textContent)) === "Kaffee") rw0 = e; await rw0.evaluate(e => e.scrollIntoView({ block: "center" })); await p.waitForTimeout(300); const bw = await rw0.boundingBox();
    await p.mouse.click(bw.x + 100, bw.y + bw.height / 2); await p.waitForTimeout(400);
    ok("edit sheet shows only the current emoji until tapped", !(await p.$(".sheet.edit .icon-picker")) && (await p.textContent(".sheet.edit .edit-ico")).trim() === "☕");
    await p.click(".sheet.edit .edit-ico"); await p.waitForTimeout(150);
    await p.fill(".sheet.edit .icon-own", "🦄"); await p.waitForTimeout(100);
    await p.click(".sheet.edit button[type=submit]"); await p.waitForTimeout(400);
    ok("typed emoji saved and remembered", (await p.evaluate(() => [...window.__store].find(([k, v]) => k.startsWith("lists/l1/items/") && v.name === "Kaffee")[1].icon)) === "🦄" && (await p.evaluate(() => JSON.parse(localStorage.getItem("ct-icons")).kaffee)) === "🦄");
    ok("picked emojis are shared on the list", await p.evaluate(() => { const ic = window.__store.get("lists/l1").icons || {}; return ic.pizza === "🎉" && ic.kaffee === "🦄"; }));
    // Someone in the family picked an emoji for a word on another list: it comes along here too, on any phone
    await p.evaluate(() => { localStorage.removeItem("ct-icons"); const l = window.__store.get("lists/l2"); window.__store.set("lists/l2", { ...l, icons: { "quinoa bowl": "🥗" } }); window.__fire(); });
    await p.waitForTimeout(200);
    await p.click(".tab--add"); await p.waitForTimeout(300);
    await p.fill("#qadd", "Quinoa Bowl"); await p.waitForTimeout(100);
    ok("emoji picked on another list is used for the same word", (await p.textContent("#addpreview .ico-btn")) === "🥗");
    await p.keyboard.press("Escape"); await p.waitForTimeout(200);

    // The title opens the list settings; tapping it again closes them
    await p.click(".list-title"); await p.waitForTimeout(200);
    ok("title opens list settings right under the title", await p.evaluate(() => { const s = document.getElementById("settings"), i = document.getElementById("items"); return !!s && !!(s.compareDocumentPosition(i) & Node.DOCUMENT_POSITION_FOLLOWING); }));
    ok("settings: photo icon left of the name field, on one row", await (async () => { const r = sel => p.$eval(sel, e => { const b = e.getBoundingClientRect(); return [b.left, b.top + b.height / 2]; }); const a = await r("#settings .set-pic"), b = await r("#lname"); return a[0] < b[0] && Math.abs(a[1] - b[1]) <= 2; })());
    await shot("settings-top");
    await p.click(".list-title"); await p.waitForTimeout(200);
    ok("title tap again closes them", await p.$("#settings") === null);

    // List photo: tap the picture, pick a picture → small square JPEG on the list, shown in the header and on the Lists tab
    const chooser = p.waitForEvent("filechooser", { timeout: 3000 });
    await p.click(".list-head-pic"); const fc = await chooser;
    await fc.setFiles(path.join(ROOT, "og-image.png")); await p.waitForTimeout(800);
    const ph = await p.evaluate(() => window.__store.get("lists/l1").photo || "");
    ok("list photo saved small (square JPEG under 90 KB)", ph.startsWith("data:image/jpeg") && ph.length < 90000 && await p.$(".list-head-pic img") !== null);
    await shot("list-photo");
    await p.click(".list-title"); await p.waitForTimeout(200);
    ok("settings show the photo with a small × to remove it", await p.$("#settings .set-pic img") !== null && await p.$("#settings .pic-x") !== null);
    await shot("settings-photo");
    await p.click(".list-title"); await p.waitForTimeout(200);

    // Packing list: words for clothes, travel, electronics …; old items under "Other" pick up new words
    const packed = await p.evaluate(async () => { const m = await import("./items.js");
      return ["Reisepass", "T-Shirts", "Phone charger", "Badetuch", "Reis", "Passata", "Kabeljau", "Romanasalat"].map(n => m.guess(n)).map(g => g.cat + g.icon).join(" "); });
    ok("packing words known, groceries that start alike stay groceries", packed === "travel🛂 clothes👕 tech🔌 leisure🏖️ pantry🍚 pantry🥫 meat🐟 produce🥬");
    await p.evaluate(() => { const put = (id, d) => window.__store.set("lists/l1/items/" + id, { qty: "", cat: "other", icon: "🛒", done: false, at: 50, by: "u1", ...d });
      put("p1", { name: "Koffer" }); put("p2", { name: "Socken", catSet: true }); put("p3", { name: "Reiseadapter", cat: "Travel", icon: "⭐", catSet: true });
      window.__store.get("lists/l1").recents.sonnenbrille = { name: "Sonnenbrille", cat: "other", icon: "🛒", n: 1, last: 1 }; window.__fire(); });
    await p.waitForTimeout(300);
    const inCat = c => p.$$eval(`#items .aisle[data-cat="${c}"] .swipe`, e => e.map(x => x.textContent).join("|")).catch(() => "");
    const tv = await inCat("travel"), ot = await inCat("other");
    ok("old items under Other show the new emoji and category, hand-picked ones stay", /🧳.*Koffer/.test(tv) && /⭐.*Reiseadapter/.test(tv) && /🛒.*Socken/.test(ot));
    await p.click(".tab--add"); await p.fill("#qadd", "Sonnenbrille"); await p.waitForTimeout(150);
    ok("a word remembered as unknown uses the new vocabulary", (await p.textContent("#addpreview .ico-btn")) === "🕶️" && (await p.textContent("#addpreview .cat-chip")) === "Clothing");
    await p.keyboard.press("Escape"); await p.waitForTimeout(300);
    await shot("packing");
    await p.evaluate(() => { for (const k of ["p1", "p2", "p3"]) window.__store.delete("lists/l1/items/" + k); delete window.__store.get("lists/l1").recents.sonnenbrille; window.__fire(); });
    await p.waitForTimeout(200);

    // Own categories: type one while adding (remembered), and a typed built-in name maps to that aisle
    await p.click(".tab--add"); await p.waitForTimeout(300);
    await p.fill("#qadd", "Shampoo"); await p.waitForTimeout(50);
    ok("add sheet: text field and Add on one row, no title, no visible ✕", !(await p.$(".sheet.add h2")) && !(await p.$(".sheet.add .x")) && await (async () => { const y = sel => p.$eval(sel, e => Math.round(e.getBoundingClientRect().top + e.getBoundingClientRect().height / 2)); const b = await y("#qadd"), c = await y(".sheet.add .add-go"); return Math.abs(b - c) <= 2; })());
    await p.click("#addpreview .cat-chip"); await p.waitForTimeout(200);
    ok("add sheet category: no dropdown, suggestion chips instead", await p.$("input#acat:not([list])") !== null && !(await p.$("datalist")) && (await p.$$(".sheet.add .cat-sugs:not([hidden]) .chip")).length >= 5);
    await shot("add-cat");
    { const hs = await p.$$eval(".sheet.add .add-go, #qadd, #acat, .sheet.add .cat-pick button", es => es.map(e => Math.round(e.getBoundingClientRect().height)));
      ok("Add, OK and both fields have the same height", hs.length === 4 && hs.every(v => v === hs[0])); }
    await p.fill("#acat", "fro"); await p.waitForTimeout(100); await p.click(".sheet.add .cat-sugs .chip"); await p.waitForTimeout(200);
    ok("tapping a suggestion picks it", (await p.textContent("#addpreview .cat-chip")) === "Frozen" && !(await p.$("#acat")));
    await p.click("#addpreview .cat-chip"); await p.waitForTimeout(200);
    await p.fill("#acat", "Drogerie Müller"); await p.click(".cat-pick button"); await p.waitForTimeout(150);
    ok("typed category shows in the preview", (await p.textContent("#addpreview .cat-chip")) === "Drogerie Müller");
    await shot("category");
    await p.keyboard.press("Enter"); await p.waitForTimeout(400); await p.keyboard.press("Escape"); await p.waitForTimeout(300);
    const sh = await p.evaluate(() => [...window.__store].find(([k, v]) => k.startsWith("lists/l1/items/") && v.name === "Shampoo")?.[1]);
    ok("item saved with your category, remembered on the phone, shown as a heading", sh?.cat === "Drogerie Müller" && (await p.evaluate(() => JSON.parse(localStorage.getItem("ct-cats")).shampoo)) === "Drogerie Müller" && /Drogerie Müller/.test(await p.textContent(".items")));
    const rs = await p.$(".items .item-fg >> text=Shampoo"); await rs.evaluate(e => e.scrollIntoView({ block: "center" })); await p.waitForTimeout(300); const bs = await rs.boundingBox();
    await p.mouse.click(bs.x + 100, bs.y + bs.height / 2); await p.waitForTimeout(400);
    ok("category is a plain text field (no dropdown, no datalist)", await p.$("input#ecat:not([list])") !== null && !(await p.$(".sheet.edit datalist")));
    await p.fill("#ecat", ""); await p.focus("#ecat"); await p.waitForTimeout(100);
    ok("focusing the category shows suggestions", (await p.$$(".sheet.edit .cat-sugs:not([hidden]) .chip")).length >= 8);
    await p.type("#ecat", "dai"); await p.waitForTimeout(100);
    ok("typing filters the suggestions", JSON.stringify(await p.$$eval(".sheet.edit .cat-sugs .chip", e => e.map(x => x.textContent))) === JSON.stringify(["Dairy & eggs"]));
    await shot("edit-cat");
    await p.click(".sheet.edit .cat-sugs .chip"); await p.waitForTimeout(100);
    ok("tapping a suggestion fills the field", (await p.inputValue("#ecat")) === "Dairy & eggs" && await p.$(".sheet.edit .cat-sugs[hidden]") !== null);
    await p.fill("#ecat", "personal care"); await p.fill("#elabel", "dm");
    await p.click(".sheet.edit button[type=submit]"); await p.waitForTimeout(400);
    ok("typing a built-in category name (any language) maps to that aisle", (await p.evaluate(() => [...window.__store].find(([k, v]) => k.startsWith("lists/l1/items/") && v.name === "Shampoo")[1].cat)) === "care");
    ok("label is saved and shown on the row's right, like the amount", (await p.evaluate(() => [...window.__store].find(([k, v]) => k.startsWith("lists/l1/items/") && v.name === "Shampoo")[1].label)) === "dm"
      && (await p.textContent(".items .item-fg:has-text('Shampoo') .tag")) === "dm");
    await shot("label");
    { const names = await p.$$eval(".aisle[data-cat]", as => as.map(a => [...a.querySelectorAll(".item-name")].map(n => n.firstChild.textContent)));
      ok("inside each category, items are sorted A–Z", names.every(g => g.join("|") === [...g].sort((a, b) => a.localeCompare(b, "en", { sensitivity: "base", numeric: true })).join("|"))); }

    // Language switch
    await p.click("#acctbtn"); await p.click(".menu-item[lang=de]"); await p.waitForTimeout(200);
    ok("language switches to German", /Obst & Gemüse/.test(await p.textContent(".items")));
    { const r = await p.$(".items .item-fg >> text=Senf"); const b = await r.boundingBox(); await p.mouse.click(b.x + 100, b.y + b.height / 2); await p.waitForTimeout(400);
      await shot("edit-de"); await p.click(".sheet.edit .sheet-head .x"); await p.waitForTimeout(300); }
    await shot("list-de");
    await p.click("#acctbtn"); await p.click(".menu-item[lang=en]"); await p.waitForTimeout(200);

    // Create a list
    await p.click(".tab[data-tab=lists]"); await p.waitForTimeout(200);
    ok("the Lists tab has no create card", !(await p.$("#app #newname")));
    await p.click(".tab--add"); await p.waitForTimeout(300);
    ok("+ on the Lists tab opens the new-list sheet: one field, no title, no ✕", await p.$(".sheet.newlist #newname") !== null && (await p.$$(".sheet.newlist input")).length === 1 && !(await p.$(".sheet.newlist h2")) && !(await p.$(".sheet.newlist .x")));
    ok("placeholder explains name or code", /name/i.test(await p.getAttribute("#newname", "placeholder")) && /code/i.test(await p.getAttribute("#newname", "placeholder")));
    ok("Create is gray until something is typed", await p.$(".sheet.newlist .nl-go:disabled") !== null);
    { const label = async v => { await p.fill("#newname", v); await p.waitForTimeout(50); return (await p.textContent(".sheet.newlist .nl-go")).trim(); };
      ok("a code turns Create into Join; names stay Create", await label("abc123") === "Join" && await label("https://x.example/cartly/#join-ABC123") === "Join" && await label("Garten") === "Create" && await label("Weekend") === "Create"); }
    await shot("newlist-sheet");
    await p.fill("#newname", "Weekend"); await p.click(".sheet.newlist .nl-go"); await p.waitForTimeout(900);
    ok("sheet closes after creating", !(await p.$(".sheet.newlist")));
    ok("new list opens", (await p.textContent(".list-title")) === "Weekend");
    await shot("empty");
    await p.click(".empty.tappable"); await p.waitForTimeout(300);
    ok("tapping the empty list opens the add sheet", await p.$(".sheet.add") !== null);
    await shot("add-empty");
    ok("Add is gray until something is typed", await p.$(".sheet.add .add-go:disabled") !== null && await (async () => { await p.fill("#qadd", "  "); const a = await p.$(".sheet.add .add-go:disabled") !== null; await p.fill("#qadd", "x"); const b = await p.$(".sheet.add .add-go:not(:disabled)") !== null; await p.fill("#qadd", ""); return a && b; })());
    { const drag = async (sel, dy) => { const b = await (await p.$(sel)).boundingBox(); const x = b.x + b.width / 2, y = b.y + 12;
        await p.mouse.move(x, y); await p.mouse.down(); for (let i = 1; i <= 8; i++) await p.mouse.move(x, y + dy * i / 8); await p.mouse.up(); await p.waitForTimeout(350); };
      await drag(".sheet.add", 40);
      ok("a short drag down springs the sheet back", await p.$(".sheet.add") !== null && (await p.$eval(".sheet.add", e => e.style.transform)) === "");
      await drag(".sheet.add", 160);
      ok("swiping the add sheet down closes it", !(await p.$(".sheet.add")));
      await p.click(".empty.tappable"); await p.waitForTimeout(300); }
    await p.fill("#qadd", "Pizza"); await p.keyboard.press("Enter"); await p.waitForTimeout(400); await p.keyboard.press("Escape"); await p.waitForTimeout(200);
    ok("your emoji follows you to another list", /🎉/.test(await p.textContent(".items")));
    ok("a short list has no headings…", !(await p.$(".aisle h3")));
    { const r = await p.$(".items .item-fg >> text=Pizza"); const bb = await r.boundingBox();
      await p.mouse.click(bb.x + 100, bb.y + bb.height / 2); await p.waitForTimeout(400);
      await p.fill("#ecat", "Party");
      await p.click(".sheet.edit button[type=submit]"); await p.waitForTimeout(400); }
    ok("…until a category is chosen by hand: then headings always show", /Party/.test(await p.textContent(".aisle h3").catch(() => "")));

    // Tabs: Lists ↔ List, + from the Lists tab adds to the last list, reopening lands on the last list
    // The bar must stay put while switching tabs: same box, same element, no sideways overflow during the slide.
    const before = await p.evaluate(() => { window.__bar = document.querySelector(".tabbar"); const r = window.__bar.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].join() + "|" + document.documentElement.scrollWidth; });
    await p.evaluate(() => { window.__frames = []; const t0 = performance.now(); const f = () => { const r = document.querySelector(".tabbar").getBoundingClientRect(); window.__frames.push([r.x, r.y, r.width, r.height].join() + "|" + document.documentElement.scrollWidth); if (performance.now() - t0 < 500) requestAnimationFrame(f); }; requestAnimationFrame(f); });
    await p.click(".tab[data-tab=lists]"); await p.waitForTimeout(600);
    const frames = await p.evaluate(() => window.__frames), same = await p.evaluate(() => window.__bar === document.querySelector(".tabbar"));
    ok("tab bar stays perfectly still when switching tabs", same && frames.every(f => f === before));
    ok("Lists tab shows the list photo", await p.$(".list-row img.list-ico.photo") !== null);
    ok("Lists tab shows the overview", (await p.$$(".list-row")).length >= 2 && await p.$(".tab[data-tab=lists][aria-current=page]") !== null);
    await shot("tabs-lists");
    ok("List tab carries the last list's name", /Weekend/.test(await p.textContent(".tab[data-tab=list]")));
    ok("Lists is the left tab, the list the right one", (await p.$$eval(".tabbar .tab", t => t.map(e => e.dataset.tab).join())) === "lists,add,list");
    // Navigation stack: the list slides in from the right over Lists, and out to the right again
    await p.click(".tab[data-tab=list]"); await p.waitForTimeout(120);
    { const m = await p.evaluate(() => ({ cls: document.getElementById("app").className, x: new DOMMatrix(getComputedStyle(document.getElementById("app")).transform).m41, ghost: !!document.querySelector(".nav-ghost.push .list-row"), ids: document.querySelectorAll(".nav-ghost [id]").length }));
      ok("opening a list slides it in from the right over Lists", /nav-push/.test(m.cls) && m.x > 0 && m.ghost && m.ids === 0); }
    await p.waitForTimeout(450);
    ok("…and the slide cleans up after itself", !(await p.$(".nav-ghost")) && !/nav-/.test(await p.getAttribute("#app", "class")));
    await p.click(".tab[data-tab=lists]"); await p.waitForTimeout(120);
    { const m = await p.evaluate(() => { const g = document.querySelector(".nav-ghost.pop"); return { x: g ? new DOMMatrix(getComputedStyle(g).transform).m41 : 0, list: !!g?.querySelector(".list-title"), home: !!document.querySelector("#app .list-row") }; });
      ok("going back slides the list out to the right, Lists underneath", m.x > 0 && m.list && m.home); }
    await p.waitForTimeout(450);
    await p.emulateMedia({ reducedMotion: "reduce" });
    await p.click(".tab[data-tab=list]"); await p.waitForTimeout(30);
    ok("reduced motion: no slide", !(await p.$(".nav-ghost")) && (await p.textContent(".list-title")) === "Weekend");
    await p.click(".tab[data-tab=lists]"); await p.waitForTimeout(100);
    await p.emulateMedia({ reducedMotion: "no-preference" });
    await p.click(".tab--add"); await p.waitForTimeout(400);
    ok("+ on the Lists tab opens the new-list sheet, not the add sheet", await p.$(".sheet.newlist") !== null && !(await p.$(".sheet.add")));
    await p.click(".sheet-wrap", { position: { x: 10, y: 10 } }); await p.waitForTimeout(200);
    ok("tapping outside closes the new-list sheet", !(await p.$(".sheet.newlist")));
    await p.click(".tab[data-tab=lists]"); await p.waitForTimeout(300); await p.click(".tab--add"); await p.waitForTimeout(300);
    await p.fill("#newname", "xyz789"); await p.click(".sheet.newlist .nl-go"); await p.waitForTimeout(900);
    ok("typing a code and tapping Join opens that list", !(await p.$(".sheet.newlist")) && (await p.textContent(".list-title").catch(() => "")) === "Party Saturday");
    // (the fake database starts fresh on reload, so remember a list that exists there)
    await p.evaluate(() => localStorage.setItem("ct-last", "l2"));
    await p.goto("http://ct.local/index.html"); await p.waitForTimeout(800);
    ok("app opens on the last list", (await p.textContent(".list-title").catch(() => "")) === "Party Saturday");
  } else {
    await p.click(".tab[data-tab=lists]"); await p.waitForTimeout(300);
    await p.click(".tab--add"); await p.waitForTimeout(300);
    ok("guest's + opens join-by-code only", await p.$(".sheet.newlist #newname.code-input") !== null && (await p.textContent(".sheet.newlist .nl-go")).trim() === "Join");
    await shot("guest-join-sheet");
    await p.keyboard.press("Escape"); await p.waitForTimeout(200);
  }
  if (!process.env.GUEST) {
    // Shared from another app (Android share sheet → ./?share_title=…&share_text=…)
    await p.goto("http://ct.local/index.html?share_title=" + encodeURIComponent("Barista Espresso 1kg | Shop") + "&share_text=" + encodeURIComponent("Look at this https://shop.example/espresso"));
    await p.waitForTimeout(700);
    ok("shared link asks which list", (await p.textContent(".list-title")) === "Add to a list" && (await p.inputValue("#sname")) === "Barista Espresso 1kg" && new URL(p.url()).search === "");
    await shot("share");
    await p.click(".list-row >> text=Party Saturday"); await p.waitForTimeout(600);
    const it = await p.evaluate(() => [...window.__store].find(([k, v]) => k.startsWith("lists/l2/items/") && /Barista/.test(v.name))?.[1]);
    ok("shared item lands on the picked list with its link", (await p.textContent(".list-title")) === "Party Saturday" && it && it.link === "https://shop.example/espresso" && it.qty === "1kg");
    // The Amazon app: subject "Check this out on Amazon", product name in the text.
    await p.goto("http://ct.local/index.html?share_title=" + encodeURIComponent("Check this out on Amazon") + "&share_text=" + encodeURIComponent("Barilla Spaghetti n.5, 500g https://amzn.eu/d/abc123"));
    await p.waitForTimeout(700);
    ok("Amazon share uses the product name, not 'Check this out on Amazon'", (await p.inputValue("#sname")) === "Barilla Spaghetti n.5, 500g");
    await p.goto("http://ct.local/index.html?share_title=" + encodeURIComponent("Check this out at Amazon") + "&share_text=" + encodeURIComponent("Check this out at Amazon: https://amzn.eu/d/6Zx1aBcD"));
    await p.waitForTimeout(700);
    ok("Amazon share with only a link is named Amazon, not 'Check this out at Amazon'", (await p.inputValue("#sname")) === "Amazon");
  }
  // Dark mode screenshot
  await p.emulateMedia({ colorScheme: "dark" }); await p.goto("http://ct.local/index.html#list-l1"); await p.reload(); await p.waitForTimeout(700); await shot("list-dark");
  ok("no page errors", errs.length === 0); if (errs.length) console.log(errs.join("\n"));
  await b.close();
})();
