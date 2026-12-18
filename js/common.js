import {
  auth, db, configured, onAuthStateChanged, signOut,
  doc, getDoc, addDoc, collection, serverTimestamp, selectDocs
} from "./firebase.js";

export const ROLES = {
  joueur: "Joueur",
  chef: "Chef de faction",
  juge: "Juge / Magistrat",
  jugechef: "Magistrat & chef de faction",
  admin: "Administrateur",
  serveur: "Serveur Minecraft (plugin)"
};

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const qs = (n) => new URLSearchParams(location.search).get(n);
export const safeImg = (u) =>
  (/^https:\/\/\S+$/.test(u || "") || /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(u || "")) ? u : "";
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
    const h = line.match(/^(#{1,6})\s+(.+)$/);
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

const EMBLEM = `<svg viewBox="0 0 40 40" aria-hidden="true"><defs><linearGradient id="eg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#009edb"/><stop offset="1" stop-color="#00587d"/></linearGradient></defs><circle cx="20" cy="20" r="17" fill="none" stroke="url(#eg)" stroke-width="2.2"/><ellipse cx="20" cy="20" rx="7.5" ry="17" fill="none" stroke="url(#eg)" stroke-width="1.6"/><path d="M3.5 20h33M6 11.5h28M6 28.5h28" stroke="url(#eg)" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>`;

let booksMenuHtml = null;
const menuHtml = (books) => `<a href="lois.html">Tous les livres</a>` +
  books.map((b) => `<a href="livre.html?id=${esc(b.id)}">Livre ${esc(b.order)} — ${esc(b.title)}</a>`).join("");

async function refreshBooks() {
  try {
    const books = await selectDocs("books", ["order", "title"], { orderBy: "order" });
    try { localStorage.setItem("onu-books", JSON.stringify({ t: Date.now(), books })); } catch (e) { /* ignore */ }
    booksMenuHtml = menuHtml(books);
    const m = $("#lois-menu");
    if (m && !m.classList.contains("hidden")) m.innerHTML = booksMenuHtml;
  } catch (e) { if (!booksMenuHtml) booksMenuHtml = menuHtml([]); }
  return booksMenuHtml;
}
// Menu des lois : affiché depuis la mémoire du navigateur, mis à jour en arrière-plan
async function booksMenu() {
  if (booksMenuHtml) return booksMenuHtml;
  let cached = null;
  try { cached = JSON.parse(localStorage.getItem("onu-books") || "null"); } catch (e) { /* ignore */ }
  if (cached && Array.isArray(cached.books)) {
    booksMenuHtml = menuHtml(cached.books);
    if (Date.now() - cached.t > 300000) refreshBooks();
    return booksMenuHtml;
  }
  return refreshBooks();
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
    link("factions.html", "Factions", ["factions.html", "faction.html"]),
    link("joueurs.html", "Joueurs", ["joueurs.html", "profil.html", "classement.html"])
  ];
  if (role === "chef" || role === "jugechef") nav.push(link("chef.html", "Ma faction"));
  if (role === "juge" || role === "jugechef" || role === "admin") nav.push(link("juge.html", "Espace judiciaire", ["juge.html", "import.html", "annonces.html"]));
  if (role === "admin") nav.push(link("admin.html", "Administration"));

  const pseudo = (profile && profile.pseudo) || (user && user.email) || "";
  const roleLabel = profile && ROLES[profile.role] ? ROLES[profile.role] : "";
  const custom = profile && safeImg(profile.avatar);
  const avatarSrc = custom || (profile && profile.pseudo ? "https://minotar.net/helm/" + encodeURIComponent(profile.pseudo) + "/64.png" : "");
  const auth_ = user
    ? `<a class="user-chip" href="compte.html" title="Mon compte">
         <span class="uc-avatar"><span>${esc(pseudo.slice(0, 1).toUpperCase())}</span>${avatarSrc ? `<img ${custom ? "" : 'class="mc" '}src="${esc(avatarSrc)}" alt="" onerror="this.remove()">` : ""}</span>
         <span class="uc-text"><strong>${esc(pseudo)}</strong>${roleLabel ? `<small>${esc(roleLabel)}</small>` : ""}</span>
       </a>`
    : `<a class="btn secondary small" href="connexion.html">Connexion</a>
       <a class="btn accent small" href="connexion.html#inscription">Créer un compte</a>`;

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
    const btn = $("#lois-btn"), menu = $("#lois-menu");
    btn.addEventListener("pointerenter", () => { booksMenu(); }, { once: true });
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

// Session mémorisée pour afficher tout de suite le bon bandeau, avant la réponse de Firebase
const readSession = () => { try { return JSON.parse(localStorage.getItem("onu-session") || "null"); } catch (e) { return null; } };
const writeSession = (profile) => {
  try {
    if (profile) localStorage.setItem("onu-session", JSON.stringify({ pseudo: profile.pseudo, role: profile.role, avatar: profile.avatar || "" }));
    else localStorage.removeItem("onu-session");
  } catch (e) { /* ignore */ }
};

let settled = false, resolveAuth;
export const authReady = new Promise((r) => { resolveAuth = r; });

// eager : true -> la page charge ses données tout de suite, sans attendre la connexion
// (le callback reçoit alors la promesse authReady pour récupérer l'utilisateur plus tard)
export function onReady(cb, { eager = false } = {}) {
  const cached = readSession();
  renderChrome(cached ? { cached: true } : null, cached);

  const run = async (user, profile) => {
    try { await cb(user, profile, authReady); }
    catch (e) { console.error(e); toast(authError(e), "error"); }
  };

  if (!configured) {
    const main = $("#main");
    if (main) main.insertAdjacentHTML("afterbegin",
      '<div class="notice warn">Le site n’est pas encore relié à Firebase. Renseignez <code>js/firebase-config.js</code>.</div>');
    return;
  }
  setTimeout(() => { booksMenu(); }, 1500);   // prépare le menu « Lois » pendant que la page s'affiche
  if (eager) run(null, null);

  onAuthStateChanged(auth, async (user) => {
    let profile = null;
    if (user) {
      try {
        const [s, ps] = await Promise.all([
          getDoc(doc(db, "users", user.uid)),
          getDoc(doc(db, "profiles", user.uid)).catch(() => null)
        ]);
        if (s.exists()) profile = { id: s.id, ...s.data(), avatar: ps && ps.exists() ? (ps.data().avatarImg || "") : "" };
      } catch (e) { console.error(e); }
    }
    renderChrome(user, profile);
    writeSession(user ? profile : null);
    if (!settled) { settled = true; resolveAuth({ user, profile }); }
    if (!eager) await run(user, profile);
  });
}

export async function submitFactionRequest(uid, pseudo, { name, description, proof }) {
  await addDoc(collection(db, "factionRequests"), {
    uid, pseudo, factionName: name, description, proof,
    status: "pending", createdAt: serverTimestamp()
  });
}


// Déconnexion (accessible depuis « Mon compte »)
export async function logout() {
  try { await signOut(auth); } finally {
    try { localStorage.removeItem("onu-session"); } catch (e) { /* ignore */ }
    location.href = "index.html";
  }
}
