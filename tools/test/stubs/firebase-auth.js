const user = { uid: "u1", displayName: "Markus Diem", isAnonymous: false, photoURL: null, email: "m@x" };
export const getAuth = () => ({});
export const initializeAuth = () => ({});
export const indexedDBLocalPersistence = {}, browserLocalPersistence = {}, browserSessionPersistence = {}, browserPopupRedirectResolver = {};
// window.__authDelay (ms) simulates a slow sign-in check.
export const onAuthStateChanged = (a, cb) => setTimeout(() => cb(user), window.__authDelay || 0);
export class GoogleAuthProvider {}
export const signInWithPopup = async () => {}; export const signInWithRedirect = async () => {};
export const signOut = async () => {}; export const signInAnonymously = async () => {};
export const updateProfile = async () => {}; export const linkWithPopup = async () => {};
