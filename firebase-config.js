// Firebase web app config for Cartly. These values are public by design;
// access to data is protected by firestore.rules.
export const firebaseConfig = {
  apiKey: "AIzaSyBJZtl5mXqXA6-_-Ejh2BeRSnIUbYFLYn8",
  authDomain: "cartly-2c938.firebaseapp.com",
  projectId: "cartly-2c938",
  storageBucket: "cartly-2c938.firebasestorage.app",
  messagingSenderId: "320270159589",
  appId: "1:320270159589:web:282d50aebc51cc274e8e0c"
};

// Page-title lookup for pasted links (tools/title-worker). Empty = off: names then come from the link address.
export const TITLE_API = "https://cartly-titles.diemmarkus.workers.dev";
