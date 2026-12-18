// Badges des joueurs et des factions
import { esc } from "./common.js";

// Badge de rôle (automatique, déduit du rôle du compte)
export const ROLE_BADGES = {
  joueur: { name: "Citoyen", icon: "🪪", color: "#8fb0ff" },
  chef:   { name: "Chef de faction", icon: "👑", color: "#f2c14e" },
  juge:   { name: "Magistrat", icon: "⚖️", color: "#4aa8e8" },
  jugechef: { name: "Magistrat & chef de faction", icon: "⚖️", color: "#0d9488" },
  admin:  { name: "Administrateur", icon: "🛡️", color: "#ff7a9c" },
  serveur: { name: "Serveur Minecraft", icon: "🖥️", color: "#64748b" }
};

export function roleBadgeHtml(role) {
  const r = ROLE_BADGES[role] || ROLE_BADGES.joueur;
  return `<span class="role-pill" style="--bc:${r.color}">${r.icon} ${esc(r.name)}</span>`;
}

// Joueurs : badges débloqués automatiquement. stats = { supports, bioLen, hasImage }
export const PLAYER_AUTO = [
  { id: "first-support", name: "Premier soutien", icon: "🤝", color: "#34d399", desc: "Soutient une faction.", hint: "Soutenir une faction.", test: (s) => s.supports >= 1 },
  { id: "loyal", name: "Supporter engagé", icon: "❤️", color: "#ff7a9c", desc: "Soutient 3 factions.", hint: "Soutenir 3 factions.", test: (s) => s.supports >= 3 },
  { id: "patron", name: "Grand mécène", icon: "🌟", color: "#f2c14e", desc: "Soutient 5 factions.", hint: "Soutenir 5 factions.", test: (s) => s.supports >= 5 },
  { id: "biographer", name: "Biographe", icon: "📖", color: "#7db4ff", desc: "A rédigé sa biographie.", hint: "Écrire une biographie d’au moins 50 caractères.", test: (s) => s.bioLen >= 50 },
  { id: "styled", name: "Style affirmé", icon: "🎨", color: "#4aa8e8", desc: "A personnalisé son profil.", hint: "Ajouter une image à son profil.", test: (s) => s.hasImage }
];

// Joueurs : distinctions décernées par l'administration (stockées dans profiles/{uid}.badges)
export const PLAYER_SPECIAL = [
  { id: "founder", name: "Fondateur", icon: "🌟", color: "#f2c14e", desc: "A participé à la création du serveur.", hint: "Décerné par l’administration." },
  { id: "veteran", name: "Vétéran", icon: "🏅", color: "#94a3b8", desc: "Présent depuis les débuts.", hint: "Décerné par l’administration." },
  { id: "legend", name: "Légende", icon: "🔥", color: "#ff8a4c", desc: "Une figure marquante du serveur.", hint: "Décerné par l’administration." },
  { id: "ambassador", name: "Ambassadeur", icon: "🌍", color: "#4aa8e8", desc: "Représente le serveur avec brio.", hint: "Décerné par l’administration." },
  { id: "contributor", name: "Contributeur", icon: "🛠️", color: "#34d399", desc: "A contribué au développement du serveur.", hint: "Décerné par l’administration." },
  { id: "pioneer", name: "Pionnier", icon: "🚩", color: "#7db4ff", desc: "Un des premiers installés.", hint: "Décerné par l’administration." }
];

// Factions : badges débloqués automatiquement.
// stats = { level, members, supporters, conquests, posts, historyLen, hasBanner, hasLogo }
export const FACTION_AUTO = [
  { id: "identity", name: "Identité visuelle", icon: "🎨", color: "#7db4ff", desc: "Bannière et logo définis.", hint: "Définir une bannière et un logo.", test: (s) => s.hasBanner && s.hasLogo },
  { id: "chroniclers", name: "Chroniqueurs", icon: "📜", color: "#4aa8e8", desc: "A écrit sa propre histoire.", hint: "Rédiger une histoire de 300 caractères.", test: (s) => s.historyLen >= 300 },
  { id: "first-conquest", name: "Première conquête", icon: "🚩", color: "#ff8a4c", desc: "A enregistré une conquête.", hint: "Enregistrer une conquête.", test: (s) => s.conquests >= 1 },
  { id: "conquerors", name: "Conquérants", icon: "⚔️", color: "#ff7a9c", desc: "5 conquêtes enregistrées.", hint: "Enregistrer 5 conquêtes.", test: (s) => s.conquests >= 5 },
  { id: "town-criers", name: "Crieurs publics", icon: "📣", color: "#f2c14e", desc: "5 annonces publiées.", hint: "Publier 5 annonces.", test: (s) => s.posts >= 5 },
  { id: "popular", name: "Populaire", icon: "❤️", color: "#ff7a9c", desc: "10 soutiens reçus.", hint: "Atteindre 10 soutiens.", test: (s) => s.supporters >= 10 },
  { id: "acclaimed", name: "Plébiscite", icon: "🌟", color: "#f2c14e", desc: "25 soutiens reçus.", hint: "Atteindre 25 soutiens.", test: (s) => s.supporters >= 25 },
  { id: "big-family", name: "Grande famille", icon: "🏘️", color: "#34d399", desc: "10 joueurs ou plus.", hint: "Réunir 10 joueurs.", test: (s) => s.members >= 10 },
  { id: "city", name: "Cité bâtie", icon: "🏙️", color: "#4aa8e8", desc: "Niveau III atteint.", hint: "Atteindre le niveau III.", test: (s) => s.level >= 3 },
  { id: "great-power", name: "Grande puissance", icon: "👑", color: "#f2c14e", desc: "Niveau V atteint.", hint: "Atteindre le niveau V.", test: (s) => s.level >= 5 }
];

// Factions : distinctions décernées par l'administration (stockées dans factions/{id}.badges)
export const FACTION_SPECIAL = [
  { id: "peace", name: "Artisans de paix", icon: "🕊️", color: "#8fd9f3", desc: "Reconnus pour leur rôle dans la paix.", hint: "Décerné par l’administration." },
  { id: "champion", name: "Champions de guerre", icon: "🏆", color: "#f2c14e", desc: "Vainqueurs d’un conflit officiel.", hint: "Décerné par l’administration." },
  { id: "ally", name: "Alliés de l’ONU", icon: "🤝", color: "#4aa8e8", desc: "Partenaires privilégiés de l’ONU.", hint: "Décerné par l’administration." },
  { id: "pillar", name: "Pilier du serveur", icon: "🏛️", color: "#7db4ff", desc: "Une faction incontournable.", hint: "Décerné par l’administration." }
];

// Combine badges automatiques et distinctions ; granted = ids décernés par l'administration
export function resolveBadges(auto, special, stats, granted = []) {
  return [
    ...auto.map((b) => ({ ...b, unlocked: !!b.test(stats) })),
    ...special.map((b) => ({ ...b, unlocked: granted.includes(b.id) }))
  ];
}

// Grille de badges : débloqués en couleur, verrouillés grisés avec l'indice pour les obtenir
export function badgeGridHtml(badges) {
  return `<div class="badge-grid">${badges.map((b) => `
    <div class="bdg ${b.unlocked ? "on" : "off"}" style="--bc:${b.color}" title="${esc(b.unlocked ? b.desc : b.hint)}">
      <span class="bdg-i">${b.icon}</span><strong>${esc(b.name)}</strong>
      <small>${esc(b.unlocked ? b.desc : b.hint)}</small>
    </div>`).join("")}</div>`;
}
