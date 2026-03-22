// scripts/firebase.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { 
  getFirestore, 
  collection, 
  getDocs,
  getDoc,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  Timestamp,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

import { 
  getAuth, 
  signInAnonymously 
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";

import { 
  getStorage 
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-storage.js";

let app;
let firestore;
let authInstance;
let storageInstance;

export function initFirebase() {
  if (app) return app;

  const firebaseConfig = {
    apiKey: "AIzaSyCH5470hcpqDIi5vUwDQwuVxN518esdYRU",
    authDomain: "sistem-perpustakaan-9b0a1.firebaseapp.com",
    projectId: "sistem-perpustakaan-9b0a1",
    storageBucket: "sistem-perpustakaan-9b0a1.appspot.com",
    messagingSenderId: "582101109384",
    appId: "1:582101109384:web:579c72cc336fa589fd2d3d",
    measurementId: "G-8XN92SL1HC"
  };

  app = initializeApp(firebaseConfig);
  firestore = getFirestore(app);
  authInstance = getAuth(app);
  storageInstance = getStorage(app);

  return app;
}

export const db = () => firestore;
export const auth = () => authInstance;
export const storage = () => storageInstance;

export async function ensureAnonAuth() {
  const a = authInstance;
  if (a.currentUser) return a.currentUser;

  try {
    const cred = await signInAnonymously(a);
    return cred.user;
  } catch (e) {
    console.error("Anon auth gagal:", e);
    throw e;
  }
}

// Export semua fungsi Firestore untuk kemudahan
export { 
  collection, 
  getDocs,
  getDoc,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  Timestamp,
  serverTimestamp
};