// Imprint (Impressum) and privacy policy, in English and German.
// Operator details below. This is a template, not legal advice.

export const OPERATOR = {
  name: "Markus Diem",
  street: "Leitgebgasse 7/25",
  city: "1050 Wien",
  country: "AT",          // "AT" (Austria) or "DE" (Germany): picks the legal references below
  email: "diemmarkus@gmail.com",
  firestoreRegion: "europe-west3 (Frankfurt)",
};

const COUNTRY = { AT: { en: "Austria", de: "Österreich" }, DE: { en: "Germany", de: "Deutschland" } };

const AUTHORITY = {
  AT: {
    en: "the Austrian Data Protection Authority (Datenschutzbehörde), Barichgasse 40–42, 1030 Vienna, dsb.gv.at",
    de: "der österreichischen Datenschutzbehörde, Barichgasse 40–42, 1030 Wien, dsb.gv.at",
  },
  DE: {
    en: "the data protection authority of your federal state, or any other EU supervisory authority",
    de: "der Datenschutzaufsichtsbehörde deines Bundeslandes oder jeder anderen Aufsichtsbehörde in der EU",
  },
};

// Storage on the device that the app needs to work. Strictly necessary, so no consent banner is needed
// (§ 165 (3) TKG 2021 in Austria, § 25 (2) TDDDG in Germany). Keep this list in sync with the code.
const STORAGE = [
  ["Firebase (IndexedDB)", "keeps you signed in and keeps a copy of your lists so they open offline", "hält dich angemeldet und speichert eine Kopie deiner Listen, damit sie auch offline aufgehen"],
  ["Service worker cache", "the app's own files, so it also opens offline", "die Dateien der App selbst, damit sie auch offline startet"],
  ["ct-lang", "your language choice", "deine Sprachwahl"],
  ["ct-theme", "your light/dark choice", "deine Wahl zwischen hell und dunkel"],
  ["ct-icons", "emojis you picked for items, so they come back on your other lists", "Emojis, die du für Artikel gewählt hast, damit sie auch auf deinen anderen Listen erscheinen"],
  ["ct-cats", "categories you picked for items, so they come back on your other lists", "Kategorien, die du für Artikel gewählt hast, damit sie auch auf deinen anderen Listen erscheinen"],
  ["ct-last", "which list you opened last, so the app starts there", "welche Liste du zuletzt geöffnet hast, damit die App dort startet"],
  ["ct-arch-seen", "which archived lists you have already seen, for the number on the archive button", "welche archivierten Listen du schon gesehen hast, für die Zahl am Archiv-Symbol"],
  ["ct-snap", "a copy of your lists as last shown (your name, the lists and the open list's items), so the app opens at once; removed when you sign out", "eine Kopie deiner Listen wie zuletzt angezeigt (dein Name, die Listen und die Artikel der offenen Liste), damit die App sofort aufgeht; wird beim Abmelden gelöscht"],
  ["ct-install-off", "that you closed the \u201cinstall as an app\u201d hint", "dass du den Hinweis \u201eals App installieren\u201c geschlossen hast"],
];

function imprint(l) {
  const o = OPERATOR, c = COUNTRY[o.country]?.[l] || "";
  const addr = [o.name, o.street, o.city + (c ? ", " + c : "")];
  const basis = o.country === "DE"
    ? (l === "de" ? "Angaben gemäß § 5 DDG und § 18 Abs. 2 MStV" : "Information under § 5 DDG and § 18 (2) MStV")
    : (l === "de" ? "Informationen gemäß § 5 ECG und Offenlegung gemäß § 25 MedienG" : "Information under § 5 ECG and disclosure under § 25 MedienG");
  return l === "de" ? {
    title: "Impressum",
    sections: [
      { h: "Betreiber", p: [basis, [...addr, "E-Mail: " + o.email].join("\n")] },
      { h: "Zweck", p: ["Cartly ist ein persönliches Projekt von mir: eine kleine App für gemeinsame Einkaufslisten. Ich verfolge damit keine kommerziellen Interessen, es gibt keine Werbung und keine kostenpflichtigen Funktionen.", "Ich hoffe, du hast Freude mit Cartly!"] },
      ...(o.country === "AT" ? [{ h: "Grundlegende Richtung", p: ["Werkzeug für gemeinsame Einkaufslisten. Keine redaktionellen Inhalte."] }] : []),
      ...(o.country === "DE" ? [{ h: "Verantwortlich für den Inhalt", p: [o.name + ", Anschrift wie oben"] }] : []),
      { h: "Haftung", p: ["Alle Angaben ohne Gewähr. Für Inhalte verlinkter Seiten sind deren Betreiber verantwortlich."] },
    ],
  } : {
    title: "Imprint",
    sections: [
      { h: "Operator", p: [basis, [...addr, "Email: " + o.email].join("\n")] },
      { h: "Purpose", p: ["Cartly is a personal project of mine: a small app for shared grocery lists. I have no commercial interest in it, and there are no ads and no paid features.", "I hope you enjoy Cartly!"] },
      ...(o.country === "AT" ? [{ h: "Editorial line", p: ["A tool for shared grocery lists. No editorial content."] }] : []),
      ...(o.country === "DE" ? [{ h: "Responsible for content", p: [o.name + ", address as above"] }] : []),
      { h: "Liability", p: ["All information without guarantee. Operators of linked sites are responsible for their content."] },
    ],
  };
}

function privacy(l) {
  const o = OPERATOR, c = COUNTRY[o.country]?.[l] || "", auth = AUTHORITY[o.country]?.[l] || AUTHORITY.DE[l];
  const contact = `${o.name}, ${o.street}, ${o.city}${c ? ", " + c : ""}, ${o.email}`;
  const storage = STORAGE.map(([k, en, de]) => `• ${k}: ${l === "de" ? de : en}`);
  return l === "de" ? {
    title: "Datenschutzerklärung",
    sections: [
      { h: "Verantwortlicher", p: [contact] },
      { h: "Kurz gesagt", p: ["Cartly speichert nur, was für eure gemeinsamen Einkaufslisten nötig ist. Kein Tracking, keine Analyse-Tools, keine Werbung, kein Verkauf von Daten."] },
      { h: "Welche Daten wir verarbeiten", p: [
        "Konto: Wenn du dich mit Google anmeldest, erhalten wir deinen Namen, deine E-Mail-Adresse, dein Profilbild und eine technische Nutzer-ID von Google. Als Gast speichern wir nur den Vornamen, den du eingibst, und eine anonyme Nutzer-ID.",
        "Listen: Listenname, Listencode, die Namen der Mitglieder sowie die Einträge (Artikel, Menge, Kategorie, wer ihn hinzugefügt und wer ihn abgehakt hat), häufig gekaufte Artikel als Vorschläge und selbst gewählte Emojis für Artikel. Wenn du einem Artikel einen Link gibst, speichern wir den Link und die Adresse des Produktfotos dieser Seite beim Artikel und in den Vorschlägen der Liste.",
        "Alle Mitglieder einer Liste sehen diese Daten, einschließlich deines Namens und der Links. Wer den Einladungslink oder Listencode hat, kann der Liste beitreten.",
      ] },
      { h: "Zweck und Rechtsgrundlage", p: [
        "Wir verarbeiten diese Daten, um dir die App bereitzustellen, die du nutzen willst (Art. 6 Abs. 1 lit. b DSGVO). Server-Protokolle beim Hosting dienen dem sicheren Betrieb (berechtigtes Interesse, Art. 6 Abs. 1 lit. f DSGVO).",
        "Du bist weder gesetzlich noch vertraglich verpflichtet, Daten anzugeben; ohne Anmeldung (mit Google oder als Gast) kannst du Cartly aber nicht nutzen.",
      ] },
      { h: "Dienste, die wir nutzen", p: [
        `Firebase Authentication und Cloud Firestore (Google Ireland Ltd., Gordon House, Barrow Street, Dublin 4, Irland): Anmeldung und Speicherung der Listen. Die Datenbank liegt in der Region ${o.firestoreRegion}. Der Programmcode von Firebase wird von Servern von Google (www.gstatic.com) geladen, dein Google-Profilbild ebenfalls von Google; dabei wird deine IP-Adresse an Google übermittelt.`,
        "Cloudflare Workers (Cloudflare, Inc., USA): Wenn ein Artikel einen Link hat, fragt die App einen kleinen Dienst auf Cloudflare nach dem Titel und dem Produktfoto dieser Seite. Dabei werden der Link und deine IP-Adresse an Cloudflare übermittelt. Der Dienst ruft die Seite dann selbst ab; der Shop sieht also eine Anfrage von Cloudflare, nicht von dir. Der Dienst speichert nichts und führt keine Protokolle, und er antwortet nur auf Anfragen von Cartly.",
        "Produktfotos: Das Foto wird direkt vom Bildserver des Shops geladen (etwa von Amazon), wie jedes Bild auf einer Website. Dieser Server sieht dabei deine IP-Adresse, aber nicht, von welcher Seite du kommst (es wird kein Referrer mitgeschickt). Was diese Server protokollieren, liegt nicht in meiner Hand. Die Fotos sehen alle Mitglieder der Liste.",
        "Shop-Symbole: Gibt ein Shop kein Produktfoto heraus, zeigt die App stattdessen sein Symbol. Es kommt vom Shop selbst oder über den Cloudflare-Dienst von DuckDuckGos Symbol-Dienst; dorthin wird nur der Name der Website (etwa mueller.at) geschickt, nicht deine IP-Adresse und nicht der Link.",
        "GitHub Pages (GitHub B.V., Niederlande, Tochter der GitHub Inc., USA): Hosting der Website. Beim Aufruf verarbeitet GitHub technisch notwendige Daten wie deine IP-Adresse.",
        "Google, GitHub und Cloudflare sind nach dem EU-US Data Privacy Framework zertifiziert; eine Übermittlung in die USA stützt sich darauf (Art. 45 DSGVO) sowie auf Standardvertragsklauseln.",
      ] },
      { h: "Speicherung auf deinem Gerät", p: ["Schriftarten werden von Cartly selbst ausgeliefert, nicht von Google. Cartly setzt keine Tracking-Cookies. Im Browser-Speicher liegen nur Daten, die für die Funktion nötig sind:", ...storage] },
      { h: "Speicherdauer", p: [
        "Listen bleiben gespeichert, bis die Person, die die Liste erstellt hat, sie löscht; dabei werden alle Einträge mitgelöscht. Einzelne Einträge können jederzeit gelöscht werden.",
        "Dein Konto und deine Daten löschen wir auf Anfrage per E-Mail.",
      ] },
      { h: "Deine Rechte", p: [
        "Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung, Datenübertragbarkeit und Widerspruch (Art. 15–21 DSGVO). Schreib dafür einfach an " + o.email + ".",
        "Du kannst dich außerdem bei einer Aufsichtsbehörde beschweren, etwa bei " + auth + ".",
        "Es findet keine automatisierte Entscheidungsfindung oder Profilbildung statt.",
      ] },
      { h: "Stand", p: ["Dezember 2026"] },
    ],
  } : {
    title: "Privacy policy",
    sections: [
      { h: "Controller", p: [contact] },
      { h: "In short", p: ["Cartly stores only what it needs for your shared grocery lists. No tracking, no analytics, no ads, and no selling of data."] },
      { h: "What data we process", p: [
        "Account: if you sign in with Google, we receive your name, email address, profile picture and a technical user ID from Google. As a guest, we only store the first name you enter and an anonymous user ID.",
        "Lists: list name, list code, the names of its members, plus the items (name, quantity, category, who added and who ticked them), frequently bought items as suggestions and emojis picked for items. If you give an item a link, we store the link and the address of that page's product photo with the item and in the list's suggestions.",
        "Everyone on a list can see its data, including your name and the links. Anyone with the invite link or list code can join the list.",
      ] },
      { h: "Purpose and legal basis", p: [
        "We process this data to provide the app you choose to use (Art. 6 (1)(b) GDPR). Hosting server logs keep the service secure (legitimate interest, Art. 6 (1)(f) GDPR).",
        "You are not required by law or contract to provide data, but you can't use Cartly without signing in (with Google or as a guest).",
      ] },
      { h: "Services we use", p: [
        `Firebase Authentication and Cloud Firestore (Google Ireland Ltd., Gordon House, Barrow Street, Dublin 4, Ireland): sign-in and storing lists. The database is in the ${o.firestoreRegion} region. The Firebase program code is loaded from Google's servers (www.gstatic.com), and so is your Google profile picture; both send your IP address to Google.`,
        "Cloudflare Workers (Cloudflare, Inc., USA): when an item has a link, the app asks a small service on Cloudflare for that page's title and product photo. This sends the link and your IP address to Cloudflare. The service then fetches the page itself, so the shop sees a request from Cloudflare, not from you. The service stores nothing and keeps no logs, and it only answers requests from Cartly.",
        "Product photos: the photo is loaded straight from the shop's image server (for example Amazon's), like any picture on a web page. That server sees your IP address, but not which page you came from (no referrer is sent). What those servers log is outside my control. Everyone on the list sees the photos.",
        "Shop icons: when a shop gives out no product photo, the app shows the shop's icon instead. It comes from the shop itself or, through the Cloudflare service, from DuckDuckGo's icon service; only the site's name (such as mueller.at) is sent there, not your IP address and not the link.",
        "GitHub Pages (GitHub B.V., Netherlands, a subsidiary of GitHub Inc., USA): hosting the website. When you visit, GitHub processes technically necessary data such as your IP address.",
        "Google, GitHub and Cloudflare are certified under the EU-US Data Privacy Framework; transfers to the USA rely on it (Art. 45 GDPR) and on standard contractual clauses.",
      ] },
      { h: "Storage on your device", p: ["Fonts are served by Cartly itself, not by Google. Cartly sets no tracking cookies. Browser storage only holds what the app needs to work:", ...storage] },
      { h: "How long we keep data", p: [
        "Lists are kept until the person who created the list deletes it, which also deletes all its items. Single items can be deleted at any time.",
        "We delete your account and data on request by email.",
      ] },
      { h: "Your rights", p: [
        "You have the right to access, rectification, erasure, restriction of processing, data portability and to object (Art. 15–21 GDPR). Just write to " + o.email + ".",
        "You can also lodge a complaint with a supervisory authority, for example " + auth + ".",
        "There is no automated decision-making or profiling.",
      ] },
      { h: "Last updated", p: ["December 2026"] },
    ],
  };
}

export const legalDoc = (kind, lang) => (kind === "imprint" ? imprint : privacy)(lang === "de" ? "de" : "en");
