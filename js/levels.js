// Système de niveaux des factions (score de 0 à 100 points)
export const ROMAN = ["", "I", "II", "III", "IV", "V"];

export const LEVELS = [
  { n: 1, name: "Établissement", min: 0, max: 19, intro: "Faction récemment créée.",
    criteria: ["Au moins 2 membres actifs.", "Un territoire officiellement déclaré.", "Une base principale construite."] },
  { n: 2, name: "Communauté", min: 20, max: 39, intro: "Faction qui commence à s’organiser.",
    criteria: ["Au moins 3 membres actifs.", "Territoire aménagé et identifiable.", "Première activité économique ou commerciale.", "Au moins une infrastructure collective."] },
  { n: 3, name: "Cité", min: 40, max: 59, intro: "Faction structurée et autonome.",
    criteria: ["Au moins 5 membres actifs.", "Ville organisée avec plusieurs bâtiments.", "Économie régulière.", "Au moins un projet collectif terminé.", "Relations diplomatiques établies."] },
  { n: 4, name: "Puissance", min: 60, max: 79, intro: "Faction influente sur le serveur.",
    criteria: ["Au moins 7 membres actifs.", "Infrastructures développées.", "Plusieurs activités économiques.", "Plusieurs projets collectifs réalisés.", "Relations diplomatiques avec d’autres factions."] },
  { n: 5, name: "Grande puissance", min: 80, max: 100, intro: "Faction majeure du serveur.",
    criteria: ["Au moins 10 membres actifs.", "Territoire fortement développé.", "Économie importante et diversifiée.", "Projets d’envergure.", "Influence diplomatique reconnue."] }
];

export const clampPoints = (p) => Math.max(0, Math.min(100, Math.round(Number(p) || 0)));

export function levelFor(points) {
  const p = clampPoints(points);
  return LEVELS.find((l) => p >= l.min && p <= l.max) || LEVELS[0];
}

export function progressInfo(points) {
  const p = clampPoints(points);
  const level = levelFor(p);
  const next = LEVELS.find((l) => l.n === level.n + 1) || null;
  return { points: p, level, next, toNext: next ? next.min - p : 0 };
}
