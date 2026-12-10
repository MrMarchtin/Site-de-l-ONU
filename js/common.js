import {
  auth, db, configured, onAuthStateChanged, signOut,
  doc, getDoc, addDoc, collection, serverTimestamp
} from "./firebase.js";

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
    "permission-denied": "Action non autorisée avec votre rôle.",
    "unauthorized": "Envoi du fichier non autorisé."
  };
  return m[err && err.code] || (err && err.message) || "Une erreur est survenue.";
}

const EMBLEM = `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="16" fill="none" stroke="currentColor" stroke-width="2"/><ellipse cx="20" cy="20" rx="7" ry="16" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M4 20h32M7 11h26M7 29h26" stroke="currentColor" stroke-width="1.5" fill="none"/></svg>`;

function renderChrome(user, profile) {
  const role = profile && profile.role;
  const links = [
    ["index.html", "Accueil"],
    ["index.html#livres", "Livres des lois"],
    ["factions.html", "Factions"]
  ];
  if (role === "chef") links.push(["chef.html", "Ma faction"]);
  if (role === "juge" || role === "admin") links.push(["juge.html", "Espace judiciaire"]);
  if (role === "admin") links.push(["admin.html", "Administration"]);
  links.push(user ? ["compte.html", "Mon compte"] : ["connexion.html", "Connexion"]);

  const here = location.pathname.split("/").pop() || "index.html";
  const nav = links
    .map(([href, label]) => {
      const active = href === here ? ' aria-current="page"' : "";
      return `<a href="${href}"${active}>${label}</a>`;
    })
    .join("");

  const header = $("#site-header");
  if (header) {
    header.innerHTML = `<div class="bar">
      <a class="brand" href="index.html">
        <span class="emblem">${EMBLEM}</span>
        <span class="brand-text"><strong>Organisation des Nations Unies</strong><small>Journal officiel du serveur</small></span>
      </a>
      <nav>${nav}${user ? '<button id="logout" class="link-btn" type="button">Déconnexion</button>' : ""}</nav>
    </div>`;
    const lo = $("#logout");
    if (lo) lo.onclick = async () => { await signOut(auth); location.href = "index.html"; };
  }
  const footer = $("#site-footer");
  if (footer) {
    footer.innerHTML = `<div class="container">Document de jeu de rôle : l’ONU présentée ici est une institution fictive du serveur.</div>`;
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

export function linkify(text) {
  return esc(text).replace(/(https?:\/\/[^\s<]+)/g,
    '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>');
}

export async function submitFactionRequest(uid, pseudo, { name, description, proof }) {
  await addDoc(collection(db, "factionRequests"), {
    uid, pseudo, factionName: name, description, proof,
    status: "pending", createdAt: serverTimestamp()
  });
}
