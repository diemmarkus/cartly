// Instant start: the app shows the last screen from the phone's copy before Firebase has loaded,
// taps made meanwhile are saved once it is there, and signing out removes the copy.
//   node tools/test/instant.js        (fake Firebase from tools/test/stubs, loaded 1.5 s late)
const { chromium } = require("playwright");
const path = require("path"), fs = require("fs");
const ROOT = path.resolve(__dirname, "../.."), STUBS = path.join(__dirname, "stubs");

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, locale: "en-GB" });
  const errs = []; p.on("pageerror", e => errs.push(e.message)); p.on("console", m => { if (m.type() === "error") errs.push(m.text()); });
  let late = 0, signedOut = false;
  await p.route("https://www.gstatic.com/firebasejs/**", async r => {
    const u = r.request().url();
    const f = u.includes("auth") ? "firebase-auth.js" : u.includes("firestore") ? "firebase-firestore.js" : "firebase-app.js";
    if (late) await new Promise(ok => setTimeout(ok, late));
    let body = fs.readFileSync(path.join(STUBS, f), "utf8");
    if (signedOut) body = body.replace("cb(user)", "cb(null)");
    r.fulfill({ body, contentType: "text/javascript" });
  });
  await p.route("http://ct.local/**", r => {
    const rel = new URL(r.request().url()).pathname.replace(/^\//, "") || "index.html";
    if (rel === "sw.js") return r.fulfill({ status: 404, body: "" });
    r.fulfill({ path: path.join(ROOT, rel) });
  });
  const ok = (name, cond) => { console.log((cond ? "ok   " : "FAIL ") + name); if (!cond) process.exitCode = 1; };

  await p.goto("http://ct.local/index.html#list-l1"); await p.waitForTimeout(1600);
  const snap = await p.evaluate(() => JSON.parse(localStorage.getItem("ct-snap") || "null"));
  ok("the last screen is kept on the phone", snap?.me?.uid === "u1" && snap.lists.length === 2 && snap.list?.id === "l1" && snap.list.items.length === 3);

  late = 2500;
  await p.goto("http://ct.local/index.html"); await p.waitForTimeout(150);
  ok("next start shows the list at once, before Firebase is there",
    (await p.textContent(".list-title").catch(() => "")) === "Family" && (await p.$$(".items .swipe")).length === 2 && !(await p.$("#splash:not(.done)")));
  { const b = await (await p.$(".items .item-fg:has-text('Brot')")).boundingBox(); await p.mouse.move(b.x + 100, b.y + b.height / 2); await p.mouse.down(); for (let i = 1; i <= 10; i++) await p.mouse.move(b.x + 100 + i * 20, b.y + b.height / 2); await p.mouse.up(); } await p.waitForTimeout(1000); // ticked rows linger in place for a moment
  ok("ticking works right away", /2/.test(await p.textContent(".cart-toggle")));
  await p.click(".tab--add"); await p.waitForTimeout(300);
  await p.fill("#qadd", "Käse"); await p.keyboard.press("Enter"); await p.waitForTimeout(100);
  ok("adding works right away", (await p.$$(".items .swipe")).length >= 2 && await p.$(".sheet.add") !== null);
  await p.waitForTimeout(2000);
  const st = await p.evaluate(() => Object.fromEntries([...window.__store].filter(([k]) => k.startsWith("lists/l1/items/")).map(([k, v]) => [v.name, v])));
  ok("both were saved once Firebase arrived", st.Brot?.done === true && !!st["Käse"]);
  ok("the add sheet stayed open while it synced", await p.$(".sheet.add") !== null);

  signedOut = true; late = 300;
  await p.goto("http://ct.local/index.html"); await p.waitForTimeout(1000);
  ok("signed out elsewhere: sign-in shows and the copy is gone", await p.$(".gbtn") !== null && await p.evaluate(() => localStorage.getItem("ct-snap")) === null);

  // A phone that never signed in (first visit from an invite): the sign-in page shows before Firebase arrives.
  late = 2500; await p.evaluate(() => localStorage.clear());
  await p.goto("http://ct.local/index.html"); await p.waitForTimeout(300);
  ok("first visit shows sign-in at once", await p.$(".gbtn") !== null);
  await p.waitForTimeout(2600);
  await p.goto("http://ct.local/index.html?i#join-ABC234"); await p.waitForTimeout(300);
  ok("invite page: Google first, then guest with one unlabelled name field", await p.evaluate(() => {
    const g = document.querySelector(".gbtn"), n = document.querySelector("#gfirst");
    return !!(g.compareDocumentPosition(n) & Node.DOCUMENT_POSITION_FOLLOWING) && !n.closest("label") && !!n.getAttribute("aria-label") && !document.querySelector("#gcode");
  }));
  ok("Join lines up with the name field", await p.evaluate(() => {
    const a = document.querySelector("#gfirst").getBoundingClientRect(), c = document.querySelector(".guest-row button").getBoundingClientRect();
    return a.top === c.top && a.height === c.height;
  }));
  await p.waitForTimeout(2600);

  ok("no page errors", errs.length === 0); if (errs.length) console.log(errs.join("\n"));
  await b.close();
})();
