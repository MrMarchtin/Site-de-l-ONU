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

// ---------- Lecture allégée : ne télécharge que les champs demandés ----------
function decodeValue(v) {
  if ("stringValue" in v) return v.stringValue;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return v.doubleValue;
  if ("booleanValue" in v) return v.booleanValue;
  if ("nullValue" in v) return null;
  if ("timestampValue" in v) { const d = new Date(v.timestampValue); return { seconds: Math.floor(d / 1000), toDate: () => d }; }
  if ("arrayValue" in v) return (v.arrayValue.values || []).map(decodeValue);
  if ("mapValue" in v) return decodeFields(v.mapValue.fields || {});
  return null;
}
function decodeFields(f) { const o = {}; for (const k in f) o[k] = decodeValue(f[k]); return o; }

// selectDocs("laws", ["title","number"], { where: ["bookId", id], orderBy: "createdAt", desc: true, limit: 6 })
// -> [{ id, title, number }, ...] ; les gros champs (texte des lois, images) ne sont pas téléchargés.
export async function selectDocs(col, fields, { where: w, orderBy: ob, desc = false, limit: lim } = {}) {
  try {
    const sq = { from: [{ collectionId: col }], select: { fields: fields.map((f) => ({ fieldPath: f })) } };
    if (w) sq.where = { fieldFilter: { field: { fieldPath: w[0] }, op: "EQUAL", value: { stringValue: w[1] } } };
    if (ob) sq.orderBy = [{ field: { fieldPath: ob }, direction: desc ? "DESCENDING" : "ASCENDING" }];
    if (lim) sq.limit = lim;
    const res = await fetch(
      `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(firebaseConfig.projectId)}/databases/(default)/documents:runQuery?key=${encodeURIComponent(firebaseConfig.apiKey)}`,
      { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ structuredQuery: sq }) });
    if (!res.ok) throw new Error("REST " + res.status);
    const rows = await res.json();
    return rows.filter((r) => r.document).map((r) => ({ id: r.document.name.split("/").pop(), ...decodeFields(r.document.fields || {}) }));
  } catch (e) {
    // repli : lecture classique avec le SDK (tous les champs)
    const parts = [];
    if (w) parts.push(FS.where(w[0], "==", w[1]));
    if (ob) parts.push(FS.orderBy(ob, desc ? "desc" : "asc"));
    if (lim) parts.push(FS.limit(lim));
    const snap = await FS.getDocs(FS.query(FS.collection(db, col), ...parts));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  }
}
