import {
  auth, db, configured, onAuthStateChanged, signOut,
  doc, getDoc, getDocs, addDoc, collection, query, orderBy, serverTimestamp
} from "./firebase.js";
import { initParticles } from "./particles.js";

export const ROLES = {
  joueur: "Joueur",
  chef: "Chef de faction",
  juge: "Juge / Magistrat",
  admin: "Administrateur"
};

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const qs = (n) => new URLSearchParams(location.search).get(n);
export const safeName = (n) => n.replace(/[^\w.\-]/g, "_");

export const esc = (v) =>
  String(v ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export function fmtDate(ts) {
  if (!ts || !ts.toDate) return "";
  return ts.toDate().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
}

export function toast(msg, type = "info") {
  let box = $("#toasts");
  if (!box) {
    box = document.createElement("div");
    box.id = "toasts";
    document.body.append(box);
  }
  const t = document.createElement("div");
  t.className = `toast ${type}`;
  t.textContent = msg;
  box.append(t);
  setTimeout(() => t.remove(), 4500);
}

export function authError(err) {
  const m = {
    "auth/invalid-credential": "E-mail ou mot de passe incorrect.",
    "auth/user-not-found": "E-mail ou mot de passe incorrect.",
    "auth/wrong-password": "E-mail ou mot de passe incorrect.",
    "auth/email-already-in-use": "Cette adresse e-mail est déjà utilisée.",
    "auth/weak-password": "Mot de passe trop court (6 caractères minimum).",
    "auth/invalid-email": "Adresse e-mail invalide.",
    "auth/too-many-requests": "Trop de tentatives. Réessayez plus tard.",
    "permission-denied": "Action non autorisée avec votre rôle."
  };
  return m[err && err.code] || (err && err.message) || "Une erreur est survenue.";
}

export function linkify(text) {
  return esc(text).replace(/(https?:\/\/[^\s<]+)/g,
    '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>');
}

// Met en forme le texte d'une loi : "# Titre", "## Sous-titre", listes "- ", tableaux (colonnes séparées par une tabulation)
export function renderLaw(text) {
  const out = [];
  let para = [], list = [], rows = [];
  const flushPara = () => { if (para.length) { out.push(`<p>${para.join("<br>")}</p>`); para = []; } };
  const flushList = () => { if (list.length) { out.push(`<ul>${list.map((i) => `<li>${i}</li>`).join("")}</ul>`); list = []; } };
  const flushRows = () => {
    if (!rows.length) return;
    const n = Math.max(...rows.map((r) => r.length));
    const cells = (r, tag) => Array.from({ length: n }, (_, i) => `<${tag}>${esc(r[i] || "")}</${tag}>`).join("");
    out.push(`<div class="table-wrap"><table><thead><tr>${cells(rows[0], "th")}</tr></thead><tbody>${rows.slice(1).map((r) => `<tr>${cells(r, "td")}</tr>`).join("")}</tbody></table></div>`);
    rows = [];
  };
  const flushAll = () => { flushPara(); flushList(); flushRows(); };
  for (const raw of String(text ?? "").replace(/\r\n?/g, "\n").split("\n")) {
    const line = raw.trim();
    if (!line) { flushAll(); continue; }
    if (line.includes("\t")) { flushPara(); flushList(); rows.push(line.split("\t").map((c) => c.trim())); continue; }
    flushRows();
    const h = line.match(/^(#{1,2})\s+(.+)$/);
    if (h) { flushPara(); flushList(); out.push(h[1].length === 1 ? `<h3>${esc(h[2])}</h3>` : `<h4>${esc(h[2])}</h4>`); continue; }
    const li = line.match(/^[-•]\s+(.+)$/);
    if (li) { flushPara(); list.push(esc(li[1])); continue; }
    flushList();
    para.push(esc(line));
  }
  flushAll();
  return out.join("");
}

// Ordre d'affichage des lois d'un livre : champ "position" s'il existe, sinon référence
export const byPosition = (a, b) =>
  (a.position ?? 1e9) - (b.position ?? 1e9) ||
  String(a.number).localeCompare(String(b.number), "fr", { numeric: true });

export const wordCount = (t) => (String(t || "").trim().match(/\S+/g) || []).length;

const EMBLEM = `<svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true"><path fill="#4b1f87" d="M6 0h4v1h-4zM4 1h8v1h-8zM3 2h2v1h-2zM11 2h2v1h-2zM2 3h1v1h-1zM13 3h1v1h-1zM1 4h2v1h-2zM13 4h2v1h-2zM1 5h1v1h-1zM14 5h1v1h-1zM0 6h2v1h-2zM14 6h2v1h-2zM0 7h2v1h-2zM14 7h2v1h-2zM0 8h2v1h-2zM14 8h2v1h-2zM0 9h2v1h-2zM14 9h2v1h-2zM1 10h1v1h-1zM14 10h1v1h-1zM1 11h2v1h-2zM13 11h2v1h-2zM2 12h1v1h-1zM13 12h1v1h-1zM3 13h2v1h-2zM11 13h2v1h-2zM4 14h8v1h-8zM6 15h4v1h-4z"/><path fill="#8b3df0" d="M5 2h2v1h-2zM9 2h2v1h-2zM3 3h2v1h-2zM6 3h1v1h-1zM9 3h4v1h-4zM2 5h1v1h-1zM4 5h3v1h-3zM9 5h5v1h-5zM2 6h5v1h-5zM9 6h5v1h-5zM2 9h5v1h-5zM9 9h5v1h-5zM2 10h5v1h-5zM9 10h5v1h-5zM3 12h4v1h-4zM9 12h4v1h-4zM5 13h2v1h-2zM9 13h2v1h-2z"/><path fill="#d8b8ff" d="M7 2h2v1h-2zM7 3h2v1h-2zM3 4h1v1h-1zM5 4h8v1h-8zM7 5h2v1h-2zM7 6h2v1h-2zM2 7h12v1h-12zM2 8h12v1h-12zM7 9h2v1h-2zM7 10h2v1h-2zM3 11h10v1h-10zM7 12h2v1h-2zM7 13h2v1h-2z"/><path fill="#f3e8ff" d="M5 3h1v1h-1zM4 4h1v1h-1zM3 5h1v1h-1z"/></svg>`;

let booksMenuHtml = null;
async function booksMenu() {
  if (booksMenuHtml) return booksMenuHtml;
  let books = null;
  try {
    const c = JSON.parse(sessionStorage.getItem("onu-books") || "null");
    if (c && Date.now() - c.t < 300000) books = c.books;
  } catch (e) { /* ignore */ }
  if (!books) {
    try {
      const s = await getDocs(query(collection(db, "books"), orderBy("order")));
      books = s.docs.map((d) => ({ id: d.id, order: d.data().order, title: d.data().title }));
      try { sessionStorage.setItem("onu-books", JSON.stringify({ t: Date.now(), books })); } catch (e) { /* ignore */ }
    } catch (e) { books = []; }
  }
  booksMenuHtml = `<a href="lois.html">Tous les livres</a>` +
    books.map((b) => `<a href="livre.html?id=${esc(b.id)}">Livre ${esc(b.order)} — ${esc(b.title)}</a>`).join("");
  return booksMenuHtml;
}

function closeMenu() {
  const m = $("#lois-menu"), b = $("#lois-btn");
  if (m && b) { m.classList.add("hidden"); b.setAttribute("aria-expanded", "false"); }
}
document.addEventListener("click", (e) => { const dd = $("#lois-dd"); if (dd && !dd.contains(e.target)) closeMenu(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeMenu(); });

function renderChrome(user, profile) {
  const role = profile && profile.role;
  const here = location.pathname.split("/").pop() || "index.html";
  const link = (href, label, pages = [href]) =>
    `<a href="${href}"${pages.includes(here) ? ' aria-current="page"' : ""}>${label}</a>`;

  const nav = [
    link("index.html", "Accueil"),
    `<div class="dropdown" id="lois-dd">
       <button type="button" id="lois-btn" class="nav-btn${["lois.html", "livre.html", "loi.html"].includes(here) ? " current" : ""}" aria-haspopup="true" aria-expanded="false">Lois ▾</button>
       <div class="menu hidden" id="lois-menu"></div>
     </div>`,
    link("factions.html", "Factions", ["factions.html", "faction.html"])
  ];
  if (role === "chef") nav.push(link("chef.html", "Ma faction"));
  if (role === "juge" || role === "admin") nav.push(link("juge.html", "Espace judiciaire"));
  if (role === "admin") nav.push(link("admin.html", "Administration"), link("import.html", "Import"));

  const auth_ = user
    ? `<a class="user-chip" href="compte.html" title="Mon compte">${esc((profile && profile.pseudo) || user.email)}</a>
       <button id="logout" class="btn secondary small" type="button">Déconnexion</button>`
    : `<a class="btn secondary small" href="connexion.html">Connexion</a>
       <a class="btn small" href="connexion.html#inscription">Créer un compte</a>`;

  const header = $("#site-header");
  if (header) {
    header.innerHTML = `<div class="bar">
      <a class="brand" href="index.html">
        <span class="emblem">${EMBLEM}</span>
        <span class="brand-text"><strong>Organisation des Nations Unies</strong><small>Journal officiel du serveur</small></span>
      </a>
      <nav aria-label="Navigation principale">${nav.join("")}</nav>
      <div class="auth">${auth_}</div>
    </div>`;
    const lo = $("#logout");
    if (lo) lo.onclick = async () => { await signOut(auth); location.href = "index.html"; };
    const btn = $("#lois-btn"), menu = $("#lois-menu");
    btn.onclick = async (e) => {
      e.stopPropagation();
      if (!menu.classList.contains("hidden")) { closeMenu(); return; }
      menu.classList.remove("hidden");
      btn.setAttribute("aria-expanded", "true");
      menu.innerHTML = booksMenuHtml || '<span class="menu-note">Chargement…</span>';
      menu.innerHTML = await booksMenu();
    };
  }
  const footer = $("#site-footer");
  if (footer) {
    footer.innerHTML = `<div class="container">Site de jeu de rôle : l’ONU présentée ici est une institution fictive du serveur. Site non officiel, sans lien avec Mojang ou Microsoft.</div>`;
  }
}

export function guard(user, profile, roles) {
  const main = $("#main");
  const fail = (html) => { main.innerHTML = `<div class="notice">${html}</div>`; return false; };
  if (!user) return fail('Vous devez être connecté pour accéder à cette page. <a href="connexion.html">Se connecter</a>');
  if (!profile) return fail("Votre profil est introuvable. Déconnectez-vous puis reconnectez-vous.");
  if (roles && !roles.includes(profile.role)) return fail("Cette page est réservée à un autre rôle.");
  return true;
}

export function onReady(cb) {
  if (!configured) {
    renderChrome(null, null);
    const main = $("#main");
    if (main) main.insertAdjacentHTML("afterbegin",
      '<div class="notice warn">Le site n’est pas encore relié à Firebase. Renseignez <code>js/firebase-config.js</code>.</div>');
    return;
  }
  onAuthStateChanged(auth, async (user) => {
    let profile = null;
    if (user) {
      try {
        const s = await getDoc(doc(db, "users", user.uid));
        if (s.exists()) profile = { id: s.id, ...s.data() };
      } catch (e) { console.error(e); }
    }
    renderChrome(user, profile);
    try { await cb(user, profile); }
    catch (e) { console.error(e); toast(authError(e), "error"); }
  });
}

export async function submitFactionRequest(uid, pseudo, { name, description, proof }) {
  await addDoc(collection(db, "factionRequests"), {
    uid, pseudo, factionName: name, description, proof,
    status: "pending", createdAt: serverTimestamp()
  });
}

initParticles();
