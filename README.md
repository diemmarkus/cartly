# Cartly

*Shop together · Gemeinsam einkaufen*

Shared shopping lists for the family. Create a list, invite people with a link, add items with the floating **+** (type "2 Milch" and the amount, aisle and emoji are filled in), and tick things off in the shop. Everyone on the list sees changes live.

## Features

- Several named lists, each shared with its own people (invite link or 6-character code)
- Google sign-in; guests can join a list with just a first name
- Add sheet with amounts ("500g Mehl", "Eier x10"), automatic aisle and emoji from ~2,000 English and German (incl. Austrian) words in `items.js`, for groceries and for packing lists (clothing, travel, electronics, sport & leisure), and one-tap suggestions of items the list buys often
- List grouped by aisle in shopping order; swipe right to tick off (or use the tick in the edit sheet), ticked items fly into "In the cart", **Clear** removes them (with Undo)
- Optional link per item: paste it with the item (or alone, and the name comes from the address); the 🔗 on the item opens it
- Tap an item to edit it (name, amount, link, category, emoji, share); swipe left = delete (with Undo)
- Share links into Cartly from other apps (Android, installed app): pick a list, the item gets the link
- English and German UI, light and dark mode, works offline (service worker + Firestore cache), installable as an app

## Stack

- Static site on GitHub Pages: `index.html`, `style.css`, `app.js`, `items.js`, `i18n.js`, `legal.js`. No build step, no npm dependencies.
- Firebase Authentication (Google + Anonymous) and Cloud Firestore for shared data
- Self-hosted fonts in `fonts/` (Plus Jakarta Sans, Figtree, JetBrains Mono; SIL Open Font License)

## Setup

1. Create a project at [console.firebase.google.com](https://console.firebase.google.com).
2. **Build → Authentication → Get started** → enable **Google** and **Anonymous**.
3. **Authentication → Settings → Authorized domains** → add `<your-username>.github.io`.
4. **Build → Firestore Database → Create database** (production mode, region `europe-west3` Frankfurt).
5. **Firestore → Rules** → paste `firestore.rules` → Publish.
6. **Project settings → Your apps → Web (`</>`)** → register an app, copy the config into `firebase-config.js`.
7. Repo **Settings → Pages** → Deploy from branch `main`, folder `/`.

## Data model

- `lists/{id}`: `name`, `code`, `createdBy`, `createdAt`, `touchedAt`, `members: {uid: {name}}`, `memberUids`, `recents: {key: {name, cat, icon, n, last}}` (suggestions, max 80), `openCount`
- `lists/{id}/items/{id}`: `name`, `qty`, `link`, `cat`, `icon`, `done`, `doneAt`, `doneBy`, `at`, `by`
- `codes/{code}`: `{listId}`

## Deploying changes

Run `python3 tools/bump-version.py` before committing. It gives `style.css`, `app.js` and the modules a new `?v=` number, so phones don't mix a fresh `app.js` with an old cached `i18n.js` (`sw.js` serves versioned files cache-first).

## Testing

`node tools/test/smoke.js` (and `GUEST=1 node tools/test/smoke.js`, `node tools/test/instant.js` for the instant start) runs the app against a fake Firebase with Playwright. `node tools/make-images.js` redraws the icons and link preview from `cartly-icon.svg`.
