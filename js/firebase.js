import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import * as FS from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore-lite.js";
import { firebaseConfig } from "./firebase-config.js";

export const configured = !String(firebaseConfig.apiKey).startsWith("VOTRE");
export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
// Firestore « Lite » : même API pour ce site, mais bien plus léger à télécharger
export const db = FS.getFirestore(app);

export {
  onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword,
  signOut, sendPasswordResetEmail
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

export {
  collection, doc, getDoc, getDocs, setDoc, addDoc, updateDoc, deleteDoc,
  query, where, orderBy, limit, serverTimestamp, writeBatch
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore-lite.js";

// Nombre de documents d'une requête, sans les télécharger
export async function countDocs(q) {
  const fn = FS.getCountFromServer || FS.getCount;
  const snap = await fn(q);
  return snap.data().count;
}
