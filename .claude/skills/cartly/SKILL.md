---
name: cartly
description: How Cartly (this repo) is built, deployed and changed safely — architecture, data model, conventions and how to test. Read before changing anything in diemmarkus/cartly.
---

# Cartly

Shared grocery lists, built as a sibling of MoneTrip (diemmarkus/monetrip) with the same stack and conventions.

- Live: https://diemmarkus.github.io/cartly/ (GitHub Pages, branch `main`, folder `/`)
- Owner: Markus (`diemmarkus`). Tests on his Android phone, reports with screenshots. Edits German wording himself: keep his phrasing.
- No build step, no framework, no npm dependencies. Plain ES modules.

## Files

| File | What it is |
|---|---|
| `app.js` | The whole app: Firebase, state, views (`h()` builds DOM, `render()` redraws `#app` and restores input values by `id`), actions. |
| `items.js` | `CATS` (aisles in shopping order), `CAT_ICON`, `RULES` (aisle, emoji, EN/DE keywords), `guess(name)` (longest keyword wins; ≤3-letter keywords must be whole words), `parseQuick("2 Milch")` → `{name, qty}`. Add vocabulary here; keywords match word starts, so check a new short one doesn't catch groceries ("pass" vs "passata"). Hyphens and apostrophes in names become spaces, so write keywords that way ("t shirt"). `relearn(item)` upgrades old "Other"/🛒 items to newly added words when shown. |
| `i18n.js` | `DICT.en` / `DICT.de`; every UI string, incl. `cat.<aisle>`. New aisle → add both names. |
| `legal.js` | Imprint and privacy (Austrian law). Operator details are Markus's real ones. Keep `STORAGE` in sync with localStorage keys (`ct-lang`, `ct-theme`, `ct-snap`, ...). |
| `sw.js` | Offline cache, same as MoneTrip: page stale-while-revalidate, `?v=` files cache-first. `warm()` prefetches every file the page names on install and when a new deploy arrives (before telling open pages), so starts and update reloads need no network. |
| `firestore.rules` | Not deployed by git: Markus pastes them into the Firebase console. |
| `tools/bump-version.py` | Run before every commit. |
| `tools/test/smoke.js` | Playwright against fake Firebase (`tools/test/stubs/`: list `l1` Family with Markus+Anna, list `l2`). |
| `tools/test/instant.js` | Instant start: copy shown before Firebase loads, taps saved later, copy removed on sign-out. |

## Behaviour

- Instant start (speed): app.js does not import Firebase statically; it loads the SDK with `import()` (`fbLoaded`) and draws the last screen from `ct-snap` in localStorage (me, lists, open list + items; `saveSnap` after renders, `dropSnap` on sign-out) right away. Until then `doc()`/`collection()` return lazy refs and `setDoc`/`updateDoc`/`deleteDoc` queue (`withFs`); `onSnapshot`/`getDoc` wait for `authReady`. `onAuth` keeps the copy when the same uid signs in (`same`), and only attaches listeners (`listenList`) so open sheets stay open. Use the wrapped Firebase functions in app.js; for anything new from the SDK use `fs.`/`A.` after `fbLoaded`. Auth uses `initializeAuth` and leaves out the popup/redirect helper (phones load an iframe from Google with it, before auth resolves) when a Google user's copy exists; sign-in calls pass `A.browserPopupRedirectResolver` themselves. Never-signed-in devices see sign-in before Firebase loads.

- New-list sheet (`newListSheet`): one field `#newname` + `.nl-go`; `joinCodeIn()` turns Create into Join for an invite link or a 6-char code with a digit or in capitals (so 6-letter names still create). Guests: Join only. No title, no visible ✕.
- Lists: anyone signed in with Google can create; guests (anonymous auth + first name) can only join by code/link. Creator can rename/delete; others can leave.
- Archive (like MoneTrip): per person, `archivedBy: [uid]` on the list doc (`isArchived`, `setArchived` with Undo). Swipe a Lists row left to archive; the archive icon next to "Your lists" (badge = archived since last look, `ct-arch-seen`) shows the archive. There swipe right restores, swipe left deletes (creator, for everyone: `deleteList` fetches the items with `getDocs` when the list isn't open) or leaves (others), both after `confirm`. Members may update the list, so no rule change was needed.
- Adding: floating `#fab` opens the add sheet (✕ · title · Add). Sheet stays open after each item; Enter adds. Duplicate open items are not added twice (amount updated). Each add bumps `recents` on the list (shared suggestions; hand-picked aisle/icon stick).
- Links: a URL typed or pasted in the add sheet is stored as `item.link` (`splitLink`, `safeLink` http(s) only; a link alone is named by `nameFromLink`). Remembered in `recents`, editable in the edit sheet, opened by the 🔗 on the row (doesn't tick).
- Edit sheet: no field titles (placeholders say what each is for, aria-labels keep the names). Emoji is one button left of the name; tapping opens `iconPicker` (`ui.editPicker = "icon"`). Category is a select-style button (`#ecatbtn`) that opens a chip list from `catOptions()` plus a new-category input (`#ecatnew`); value goes to `ui.editCat` and a hidden `ecat` input. No `<datalist>` here: Android shows no list for it.
- Sharing an item: share icon in the edit sheet head (`shareItem`): `navigator.share({text: name, url: link})`, or `{text: name}` without a link; no Web Share → copies to the clipboard.
- Share target (Android, installed app): manifest `share_target` GET → `?share_title/share_text/share_url`; `readShare()` keeps it in sessionStorage across sign-in, `shareView()` asks which list. iOS Safari has no share target support.
- Page titles: a link added without a name is renamed to the page title via `TITLE_API` (firebase-config.js; empty = off), served by `tools/title-worker/worker.js` on Cloudflare.
- Product photos: the same worker also returns `image` (og/twitter image, JSON-LD, Amazon `landingImage`). Every item added with a link gets `item.img` (`enrichFromLink`), shown by `itemPic()` where the emoji is (white rounded tile; emoji if it fails to load, `badPics`). Remembered in recents with the link. Edit sheet: a new link fetches a new photo; picking an emoji by hand removes it. No product photo (Amazon stand-in, Müller bot check): the shop icon instead (worker `icon`: apple-touch-icon/icon link or the stand-in logo; else `TITLE_API/icon?host=` which proxies DuckDuckGo's icon service).
- Navigation: bottom `tabbar()` Lists · raised + · List (last list in localStorage `ct-last`, app opens on it). Works like a navigation stack: `openList` sets `navAnim="push"` (the list slides in from the right), `goHome` sets `"pop"` (it slides out to the right); `render()` moves the old page into a fixed `.nav-ghost` and animates `#app.nav-push/pop` (transform only, skipped with reduced motion; `openList(id, false)` at start). Lists scroll position is restored on pop. Swipe: finger left opens the list, right goes back (not on item rows).
- Own emojis: `iconPicker()` in add (tap the preview emoji) and edit sheets, any emoji via keyboard (`oneEmoji`). Remembered in the list doc's `icons` map (`iconUpd`; never evicted, unlike `recents`; picking the vocabulary emoji again deletes the entry), in list `recents` and on the phone (`ct-icons`). `iconFor` order: picked > this list's `icons` > this list's recents (if not the vocabulary emoji) > any of your lists' `icons` (so family on another list and your other devices get it) > phone > vocabulary.
- Avatars: members.{uid} = {name, photo}; own entry synced once per session (`syncMyMember`); `peopleStack()` on Lists rows and under the list title (`.head-people`, only when the list has more than one person; tap opens the settings panel, which names everyone). The share button (`.share-list`, invite link) is in the list header. The list code is not shown anywhere, but joining by code still works.
- Up to 5 open items: flat list; more: grouped by aisle, headings text only. Swipe rows run edge to edge in the card. Tab bar lives in `#navhost` outside `#app` (updated in place; body `overflow-x:clip`) so it never jumps.
- List photo: `photo` on the list doc (256 px square JPEG data URL, <90 KB, `shrinkPhoto`), set by tapping the header picture or title, changed in the settings panel (tap the title): one row photo icon (× badge removes) · name field · Save.
- Categories: `item.cat` is a built-in key or a typed name (`catFromInput` maps typed built-in names in EN/DE via `catKeyFor`). Add sheet: tap the category chip; edit sheet: input + datalist. Remembered in recents and `ct-cats`. Custom categories group A–Z before "Other". Headings show only above 5 items, unless an item has `catSet` (category chosen by hand), then always.
- Item rows: long press (HOLD_MS) on a grouped list lifts the row for drag and drop onto another `.aisle[data-cat]` (`startDrag`; render() is held while `drag` is set, so a drag that never ends freezes the app: `lost` ends it on blur, another touch or a redrawn row; live updates redraw through `liveRender`, at most every 150 ms; touchmove is blocked; auto-scroll near edges); on a flat list it opens the category picker (`moveSheet`). Both set catSet; the following click is swallowed. Add sheet: `parseList` (items.js) splits what is typed at commas and semicolons (not between digits, in brackets or inside links). A pasted multi-line list goes in at once (`addMany`, one Undo): one item per line without its bullet, a heading (line before bullets, ending in ":" or `#`) is the category of the lines below, for this list only; a line splits at commas only when it reads like an enumeration. A `;` in the edit sheet's name splits the item on save (`saveEdit` → `addMany`). `#qadd` is a textarea because an input drops line breaks; Enter submits. Plain counts >1 get −/+ (`qtyBox`); − at 2 clears the amount. List title toggles the settings panel (the only way in; no ⋯ button), rendered right under the title; the photo square picks a photo.
- UI icons: one inline line-icon set (`IC` + `icon()`/`iconEl()` in app.js, currentColor, round caps). No emoji or text glyphs for UI chrome; emojis only for items.
- Items grouped by aisle, A–Z inside each (flat short lists keep the order added). Optional `item.label` (free text ≤20, edit sheet next to category) shows as a `.tag` pill left of the amount. Category fields (add and edit sheet) and the label are plain inputs with suggestion chips while focused (`sugField`, `catField`), never a datalist (Android draws a dropdown arrow). Sheets have no field labels; placeholders explain. Add sheet: one top row text field · Add (CSS grid on the form; #qadd must stay a direct child of the form), no title, no visible ✕ (sr-only close button). Every sheet closes by swiping down (`sheetSwipe`, dispatches a click on its .sheet-wrap), tapping outside or Esc. Rows have no checkbox. Tap a row opens the edit sheet (a check mark `.edit-tick` right after the title: saves edits, toggles done, closes); swipe right ticks/unticks; swipe left deletes (Undo). Ticked rows linger `SETTLE_MS`, then `settle()` animates: a copy flies to the cart bar, the row (or its emptied aisle) closes up, the cart bar bumps; skipped with reduced motion. Clear deletes ticked items with Undo.
- `openCount` on the list doc is kept in sync while a list is open, for the home screen pill.

## Workflow

1. `git pull` first. 2. Change; strings in both languages. 3. `python3 tools/bump-version.py`. 4. `node --check --input-type=module < app.js`, `node tools/test/smoke.js`, `GUEST=1 node tools/test/smoke.js`, `node tools/test/instant.js`. 5. Commit, push to `main`. 6. If `firestore.rules` changed, give Markus the full block to paste.

## Icons

Icon files are referenced with a fixed `?v=N` (manifest, index.html) and the service worker cache name is `cartly-vN`. After changing any icon, raise both, or phones keep the old icon. Installed Android apps refresh their home-screen icon only when Chrome re-checks the manifest (can take a day) — reinstall to see it at once.

## Taste

Same as MoneTrip: mobile first, dense but tappable, few toasts, icons over text where obvious. Logo: market bag with leaf, violet `#5B21B6` (cartly-icon.svg, cartly-mark.svg uses currentColor, cartly-maskable.svg; source files and generator in the project files `cartly-logo/`). Wordmark lowercase "cartly", Plus Jakarta Sans 800, -0.03em. Accent `#5B21B6` light / `#7c3aed` dark, white ink.
