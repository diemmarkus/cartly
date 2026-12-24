// UI strings for Cartly. English is the default; German is picked when the browser prefers it,
// and the switch in the avatar menu overrides both (remembered on this device).
// Values can be plain strings with {placeholders}, or {one, other} for plurals (pass {n}).

const DICT = {
  en: {
    "lang.switch": "DE", "lang.switchTitle": "Auf Deutsch wechseln",
    "brand.tag": "Shop together",
    loading: "Loading…", someone: "Someone", you: "you",
    undo: "Undo", save: "Save", cancel: "Cancel", close: "Close", add: "Add", back: "Back", delete: "Delete", edit: "Edit",

    "err.loadLists": "Couldn't load your lists. Reload the page.",
    "err.noCode": "No list has that code. Check the six characters and try again.",
    "err.noCodeDeleted": "No list has that code. It may have been deleted.",
    "err.generic": "That didn't work. Please try again.",

    "auth.signInGoogle": "Sign in with Google", "auth.signOut": "Sign out", "auth.saveGoogle": "Save with Google",
    "auth.signInFailed": "Sign-in didn't work. Please try again.", "auth.saved": "Saved – you can now sign in with Google anywhere.",
    "auth.googleInUse": "That Google account already uses Cartly. Sign out and sign in with Google instead.",
    "auth.googleFailed": "Couldn't connect Google. Please try again.",
    "menu.account": "Account", "menu.guest": "Guest on this device",
    "theme.dark": "Dark mode", "theme.light": "Light mode",

    "signin.headline": "Shopping lists for the whole family",
    "signin.invited": "You're invited to a shopping list",
    "signin.pitch": "One list everybody can add to. Tick things off in the shop and everyone sees it straight away.",
    "signin.startOwn": "Start your own lists", "signin.signInToCreate": "Sign in with Google to create lists and share them.",
    "signin.orGoogle": "Or join with Google", "signin.anyDevice": "Then the list is on every device you sign in on.",
    "signin.gotCode": "Got a list code?", "signin.joinAsGuest": "Join as a guest",
    "signin.justName": "Just your first name, no account needed.",
    "signin.firstName": "First name", "signin.namePh": "e.g. Anna",
    "signin.needName": "Please enter your first name.", "signin.needCode": "The list code has six characters.",
    "signin.guestOff": "Guest access isn't switched on yet. Please sign in with Google.",
    "signin.offline": "No connection. Check your internet and try again.",
    "signin.guestFailed": "Couldn't join as a guest ({code}).",
    listCode: "List code", joinList: "Join",

    "arch.archive": "Archive", "arch.restore": "Restore", "arch.done": "{name} archived", "arch.restored": "{name} is back in your lists", "arch.failed": "That didn't work. Try again.",
    "arch.show": "Show archived lists", "arch.hide": "Back to your lists", "arch.title": "Archived lists", "arch.hint": "Only hidden for you. Swipe → to put a list back, ← to delete it.", "arch.allArchived": "All your lists are archived. Tap the archive button to see them.",
    "home.yourLists": "Your lists", "home.people": { one: "Just you", other: "{n} people" },
    "home.empty": "No lists yet. Tap here to create one.",
    "home.emptyGuest": "No lists yet. Tap here to join one with its code.",
    "home.newList": "New list", "home.newListPh": "List name, e.g. Family", "home.nameOrCode": "List name or join code", "home.create": "Create",
    "home.joinCode": "Or join with a code", "home.joinTitle": "Join a list", "home.listName": "Name",

    "list.people": { one: "1 person", other: "{n} people" },
    "list.empty": "The list is empty. Tap + to add something.",
    "list.allDone": "Everything's in the cart!",
    "list.missing": "This list no longer exists.",
    "list.settings": "List settings", "list.rename": "List name",
    "invite.share": "Share invite link", "invite.copyCode": "Copy list code",
    "invite.text": "Join my shopping list “{name}” on Cartly",
    "invite.copied": "Invite link copied", "invite.codeCopied": "List code copied",
    "del.button": "Delete list", "del.confirm": "Delete “{name}” and all its items for everyone?", "del.done": "“{name}” deleted",
    "leave.button": "Leave list", "leave.short": "Leave", "leave.confirm": "Leave “{name}”? You can join again with the code.",

    "add.title": "Add", "add.label": "What do you need?", "add.ph": "2 milk, bread…",
    "item.alreadyShort": "{name} (already on the list)",
    "paste.added": { one: "1 item added", other: "{n} items added" },
    "item.deleted": "{name} removed", "item.openLink": "Open link ({host})",
    "move.title": "Move {name} to", "move.new": "Or a new category", "move.ok": "Move", "qty.less": "One less", "qty.more": "One more", "edit.title": "Edit item", "item.share": "Share item", "item.tick": "Tick off", "item.untick": "Put back on the list", "item.copied": "Item copied", "edit.name": "Item", "edit.qty": "Amount", "edit.link": "Link (optional)", "edit.namePh": "What do you need?", "edit.qtyPh": "Amount", "edit.linkPh": "Link to the product (optional)", "edit.label": "Label", "edit.labelPh": "Label", "edit.aisle": "Category", "cat.typePh": "Pick or type a category", "cat.change": "Change category", "edit.icon": "Emoji", "icon.change": "Change emoji", "icon.typeOwn": "Or type any emoji ⌨️",
    "cart.title": { one: "In the cart · 1", other: "In the cart · {n}" }, "cart.clear": "Clear",
    "cart.cleared": { one: "1 item cleared", other: "{n} items cleared" },

    "cat.produce": "Fruit & veg", "cat.bakery": "Bakery", "cat.dairy": "Dairy & eggs", "cat.meat": "Meat & fish", "cat.deli": "Deli", "cat.breakfast": "Breakfast & coffee",
    "cat.frozen": "Frozen", "cat.pantry": "Pantry", "cat.drinks": "Drinks", "cat.snacks": "Snacks & sweets",
    "cat.household": "Household", "cat.care": "Personal care", "cat.baby": "Baby", "cat.pets": "Pets", "cat.clothes": "Clothing", "cat.travel": "Travel", "cat.tech": "Electronics", "cat.leisure": "Sport & leisure", "cat.other": "Other",

    "tab.nav": "Main", "tab.list": "List", "tab.lists": "Lists",
    "photo.add": "Add a photo", "photo.change": "Change photo", "photo.remove": "Remove photo", "photo.failed": "Couldn't use that photo. Please try another.",
    "share.title": "Add to a list", "share.pick": "Which list?", "share.added": "{name} added",
    "install.title": "Install Cartly as an app", "install.body": "Opens from your home screen, full screen and fast, even offline.", "install.btn": "Install", "install.menu": "Install app", "install.dismiss": "Not now",
    "install.ios": "In Safari tap Share, then \u201cAdd to Home Screen\u201d.",
    "app.updated": "A new version is ready", "app.reload": "Reload",
    "legal.imprint": "Imprint", "legal.privacy": "Privacy",
  },
  de: {
    "lang.switch": "EN", "lang.switchTitle": "Switch to English",
    "brand.tag": "Gemeinsam einkaufen",
    loading: "Lädt…", someone: "Jemand", you: "du",
    undo: "Rückgängig", save: "Speichern", cancel: "Abbrechen", close: "Schließen", add: "Hinzufügen", back: "Zurück", delete: "Löschen", edit: "Bearbeiten",

    "err.loadLists": "Deine Listen konnten nicht geladen werden. Lade die Seite neu.",
    "err.noCode": "Zu diesem Code gibt es keine Liste. Prüf die sechs Zeichen und versuch es nochmal.",
    "err.noCodeDeleted": "Zu diesem Code gibt es keine Liste. Vielleicht wurde sie gelöscht.",
    "err.generic": "Das hat nicht geklappt. Bitte nochmal versuchen.",

    "auth.signInGoogle": "Mit Google anmelden", "auth.signOut": "Abmelden", "auth.saveGoogle": "Mit Google sichern",
    "auth.signInFailed": "Anmeldung hat nicht geklappt. Bitte nochmal versuchen.", "auth.saved": "Gesichert – du kannst dich jetzt überall mit Google anmelden.",
    "auth.googleInUse": "Dieses Google-Konto nutzt Cartly schon. Melde dich ab und mit Google wieder an.",
    "auth.googleFailed": "Google konnte nicht verbunden werden. Bitte nochmal versuchen.",
    "menu.account": "Konto", "menu.guest": "Gast auf diesem Gerät",
    "theme.dark": "Dunkler Modus", "theme.light": "Heller Modus",

    "signin.headline": "Einkaufslisten für die ganze Familie",
    "signin.invited": "Du bist zu einer Einkaufsliste eingeladen",
    "signin.pitch": "Eine Liste, auf die alle schreiben können. Im Geschäft abhaken – und alle sehen es sofort.",
    "signin.startOwn": "Eigene Listen anlegen", "signin.signInToCreate": "Mit Google anmelden, um Listen anzulegen und zu teilen.",
    "signin.orGoogle": "Oder mit Google beitreten", "signin.anyDevice": "Dann ist die Liste auf jedem Gerät, auf dem du angemeldet bist.",
    "signin.gotCode": "Hast du einen Listencode?", "signin.joinAsGuest": "Als Gast beitreten",
    "signin.justName": "Nur dein Vorname, kein Konto nötig.",
    "signin.firstName": "Vorname", "signin.namePh": "z. B. Anna",
    "signin.needName": "Bitte gib deinen Vornamen ein.", "signin.needCode": "Der Listencode hat sechs Zeichen.",
    "signin.guestOff": "Gastzugang ist noch nicht aktiviert. Bitte mit Google anmelden.",
    "signin.offline": "Keine Verbindung. Prüf dein Internet und versuch es nochmal.",
    "signin.guestFailed": "Beitritt als Gast hat nicht geklappt ({code}).",
    listCode: "Listencode", joinList: "Beitreten",

    "arch.archive": "Archivieren", "arch.restore": "Zurückholen", "arch.done": "{name} archiviert", "arch.restored": "{name} ist wieder bei deinen Listen", "arch.failed": "Das hat nicht geklappt. Bitte nochmal versuchen.",
    "arch.show": "Archivierte Listen zeigen", "arch.hide": "Zurück zu deinen Listen", "arch.title": "Archiv", "arch.hint": "Nur für dich ausgeblendet. → wischen holt eine Liste zurück, ← löscht sie.", "arch.allArchived": "Alle deine Listen sind archiviert. Tipp auf das Archiv-Symbol, um sie zu sehen.",
    "home.yourLists": "Deine Listen", "home.people": { one: "Nur du", other: "{n} Personen" },
    "home.empty": "Noch keine Listen. Tipp hier, um eine anzulegen.",
    "home.emptyGuest": "Noch keine Listen. Tipp hier, um einer mit Code beizutreten.",
    "home.newList": "Neue Liste", "home.newListPh": "Listenname, z. B. Familie", "home.nameOrCode": "Listenname oder Beitrittscode", "home.create": "Anlegen",
    "home.joinCode": "Oder mit Code beitreten", "home.joinTitle": "Liste beitreten", "home.listName": "Name",

    "list.people": { one: "1 Person", other: "{n} Personen" },
    "list.empty": "Die Liste ist leer. Tipp auf +, um etwas hinzuzufügen.",
    "list.allDone": "Alles im Wagerl!",
    "list.missing": "Diese Liste gibt es nicht mehr.",
    "list.settings": "Listeneinstellungen", "list.rename": "Listenname",
    "invite.share": "Einladungslink teilen", "invite.copyCode": "Listencode kopieren",
    "invite.text": "Komm auf meine Einkaufsliste „{name}“ bei Cartly",
    "invite.copied": "Einladungslink kopiert", "invite.codeCopied": "Listencode kopiert",
    "del.button": "Liste löschen", "del.confirm": "„{name}“ samt allen Einträgen für alle löschen?", "del.done": "„{name}“ gelöscht",
    "leave.button": "Liste verlassen", "leave.short": "Verlassen", "leave.confirm": "„{name}“ verlassen? Mit dem Code kannst du wieder beitreten.",

    "add.title": "Hinzufügen", "add.label": "Was brauchst du?", "add.ph": "2 Milch, Brot…",
    "item.alreadyShort": "{name} (steht schon drauf)",
    "paste.added": { one: "1 Eintrag hinzugefügt", other: "{n} Einträge hinzugefügt" },
    "item.deleted": "{name} entfernt", "item.openLink": "Link öffnen ({host})",
    "move.title": "{name} verschieben nach", "move.new": "Oder eine neue Kategorie", "move.ok": "Verschieben", "qty.less": "Eins weniger", "qty.more": "Eins mehr", "edit.title": "Bearbeiten", "item.share": "Eintrag teilen", "item.tick": "Abhaken", "item.untick": "Zurück auf die Liste", "item.copied": "Eintrag kopiert", "edit.name": "Artikel", "edit.qty": "Menge", "edit.link": "Link (optional)", "edit.namePh": "Was brauchst du?", "edit.qtyPh": "Menge", "edit.linkPh": "Link zum Produkt (optional)", "edit.label": "Label", "edit.labelPh": "Label", "edit.aisle": "Kategorie", "cat.typePh": "Kategorie wählen oder eintippen", "cat.change": "Kategorie ändern", "edit.icon": "Emoji", "icon.change": "Emoji ändern", "icon.typeOwn": "Oder ein beliebiges Emoji tippen ⌨️",
    "cart.title": { one: "Im Wagerl · 1", other: "Im Wagerl · {n}" }, "cart.clear": "Leeren",
    "cart.cleared": { one: "1 Eintrag entfernt", other: "{n} Einträge entfernt" },

    "cat.produce": "Obst & Gemüse", "cat.bakery": "Backwaren", "cat.dairy": "Milchprodukte & Eier", "cat.meat": "Fleisch & Fisch", "cat.deli": "Feinkost & Wurst", "cat.breakfast": "Frühstück & Kaffee",
    "cat.frozen": "Tiefkühl", "cat.pantry": "Vorrat", "cat.drinks": "Getränke", "cat.snacks": "Snacks & Süßes",
    "cat.household": "Haushalt", "cat.care": "Drogerie", "cat.baby": "Baby", "cat.pets": "Tierbedarf", "cat.clothes": "Kleidung", "cat.travel": "Reise", "cat.tech": "Elektronik", "cat.leisure": "Sport & Freizeit", "cat.other": "Sonstiges",

    "tab.nav": "Navigation", "tab.list": "Liste", "tab.lists": "Listen",
    "photo.add": "Foto hinzufügen", "photo.change": "Foto ändern", "photo.remove": "Foto entfernen", "photo.failed": "Das Foto hat nicht geklappt. Probier ein anderes.",
    "share.title": "Auf eine Liste", "share.pick": "Welche Liste?", "share.added": "{name} hinzugefügt",
    "install.title": "Cartly als App", "install.body": "Startet vom Homescreen, im Vollbild, schnell und auch offline.", "install.btn": "Installieren", "install.menu": "App installieren", "install.dismiss": "Nicht jetzt",
    "install.ios": "In Safari auf Teilen tippen, dann \u201eZum Home-Bildschirm\u201c.",
    "app.updated": "Eine neue Version ist da", "app.reload": "Neu laden",
    "legal.imprint": "Impressum", "legal.privacy": "Datenschutz",
  },
};

export const LANGS = Object.keys(DICT);
const LOCALES = { en: "en-GB", de: "de-AT" };
const KEY = "ct-lang";

function detect() {
  try { const s = localStorage.getItem(KEY); if (DICT[s]) return s; } catch {}
  for (const l of navigator.languages || [navigator.language || ""]) {
    const base = String(l).toLowerCase().split("-")[0];
    if (DICT[base]) return base;
  }
  return "en";
}

export let lang = detect();
let plural = new Intl.PluralRules(LOCALES[lang]);
document.documentElement.lang = lang;

export function setLang(l) {
  if (!DICT[l]) return;
  lang = l; plural = new Intl.PluralRules(LOCALES[l]);
  document.documentElement.lang = l;
  try { localStorage.setItem(KEY, l); } catch {}
}

export const locale = () => LOCALES[lang];

// A typed aisle name back to its key, in either language ("Obst & Gemüse" or "fruit & veg" → "produce").
let catKeys = null; // category name in either language → its key
export function catKeyFor(label) {
  if (!catKeys) { catKeys = new Map(); for (const d of Object.values(DICT)) for (const [k, v] of Object.entries(d)) { const n = String(v).toLocaleLowerCase(); if (k.startsWith("cat.") && !catKeys.has(n)) catKeys.set(n, k.slice(4)); } }
  return catKeys.get(String(label || "").trim().toLocaleLowerCase()) || null;
}

export function t(key, vars = {}) {
  let v = DICT[lang][key] ?? DICT.en[key] ?? key;
  if (typeof v === "object") v = v[plural.select(vars.n ?? 0)] ?? v.other;
  return v.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
}
