const store = new Map(); const subs = new Set();
const list = { name: "Family", code: "ABC123", createdBy: "u1", createdAt: 1, touchedAt: 1,
  members: { u1: { name: "Markus" }, u2: { name: "Anna" } }, memberUids: ["u1", "u2"],
  recents: { milch: { name: "Milch", cat: "dairy", icon: "🥛", n: 5, last: 1 }, bananen: { name: "Bananen", cat: "produce", icon: "🍌", n: 3, last: 1 }, kaffee: { name: "Kaffee", cat: "breakfast", icon: "☕", n: 2, last: 1 } } };
store.set("lists/l1", list);
store.set("codes/ABC123", { listId: "l1" });
store.set("lists/l1/items/i1", { name: "Brot", qty: "", cat: "bakery", icon: "🍞", done: false, at: 1, by: "u2" });
store.set("lists/l1/items/i2", { name: "Tomaten", qty: "500g", cat: "produce", icon: "🍅", done: false, at: 2, by: "u1" });
store.set("lists/l1/items/i3", { name: "Butter", qty: "", cat: "dairy", icon: "🧈", done: true, doneAt: 3, at: 3, by: "u1" });
store.set("lists/l2", { ...list, name: "Party Saturday", code: "XYZ789", createdAt: 2, touchedAt: 0, members: { u1: { name: "Markus" } }, memberUids: ["u1"], recents: {} });
store.set("codes/XYZ789", { listId: "l2" });
const fire = () => setTimeout(() => subs.forEach(f => f()), 0);
export const getFirestore = () => ({});
export const doc = (db, ...p) => ({ path: p.join("/") });
export const collection = (db, ...p) => ({ path: p.join("/"), coll: true });
export const query = (c) => ({ ...c, q: true });
export const where = () => ({});
const snapDoc = (path) => ({ id: path.split("/").pop(), exists: () => store.has(path), data: () => store.get(path) });
export const onSnapshot = (ref, a, b) => { const cb = typeof a === "function" ? a : b;
  const f = () => {
    if (ref.coll) {
      const pre = ref.path + "/"; const docs = [...store.keys()].filter(k => k.startsWith(pre) && !k.slice(pre.length).includes("/")).map(snapDoc);
      // window.__dataDelay (ms) simulates a slow network for expense lists.
      const send = () => cb({ docs, empty: !docs.length, metadata: { fromCache: false } });
      if (window.__dataDelay && pre.endsWith("/items/")) setTimeout(send, window.__dataDelay); else send();
    } else cb({ ...snapDoc(ref.path), metadata: { fromCache: false } });
  };
  subs.add(f); f(); return () => subs.delete(f);
};
export const getDoc = async ref => snapDoc(ref.path);
export const getDocs = async ref => { const pre = ref.path + "/"; const docs = [...store.keys()].filter(k => k.startsWith(pre) && !k.slice(pre.length).includes("/")).map(snapDoc); return { docs, empty: !docs.length }; };
export const setDoc = async (ref, d) => { store.set(ref.path, d); fire(); await new Promise(r => setTimeout(r, 300)); };
export const updateDoc = async (ref, d) => {
  const cur = structuredClone(store.get(ref.path));
  for (const [path, v] of Object.entries(d)) {
    // "recents.milch" and "members.u3" are nested field paths, as in Firestore.
    const keys = path.split("."), last = keys.pop(); let o = cur;
    for (const k of keys) o = o[k] = (o[k] && typeof o[k] === "object") ? o[k] : {};
    if (v && v.__op === "union") o[last] = [...new Set([...(o[last] || []), ...v.a])];
    else if (v && v.__op === "remove") o[last] = (o[last] || []).filter(x => !v.a.includes(x));
    else if (v && v.__op === "delete") delete o[last];
    else o[last] = v;
  }
  store.set(ref.path, cur); fire();
};
export const deleteDoc = async ref => { store.delete(ref.path); fire(); };
export const arrayUnion = (...a) => ({ __op: "union", a });
export const arrayRemove = (...a) => ({ __op: "remove", a });
window.__store = store; // tests can read and change the fake database
export const deleteField = () => ({ __op: "delete" });
export class FieldPath { constructor(...a) { this.a = a; } }
window.__fire = fire;

export const initializeFirestore = () => ({});
export const persistentLocalCache = o => o;
export const persistentMultipleTabManager = () => ({});
