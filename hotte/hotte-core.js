// LA HOTTE AUX BONNES AFFAIRES — modèle et accès Firebase (chemin hotte/<code>, même projet que les food trucks)
import { db, ref, onValue, set, update, push, runTransaction, get, esc, eur, newCode, now } from "../ft-core.js";
export { db, ref, onValue, set, update, push, runTransaction, get, esc, eur, newCode, now };

// Catalogue fictif : 8 cadeaux (prix catalogue en euros)
export const CATALOGUE = [
  { id: "i0", name: "Casque audio sans fil", emoji: "🎧", base: 80 },
  { id: "i1", name: "Manette de jeu", emoji: "🎮", base: 55 },
  { id: "i2", name: "Écharpe en cachemire", emoji: "🧣", base: 60 },
  { id: "i3", name: "Coffret de chocolats", emoji: "🍫", base: 30 },
  { id: "i4", name: "Bougie parfumée de luxe", emoji: "🕯️", base: 25 },
  { id: "i5", name: "Jeu de société", emoji: "🎲", base: 40 },
  { id: "i6", name: "Montre connectée", emoji: "⌚", base: 120 },
  { id: "i7", name: "Peluche géante", emoji: "🧸", base: 35 }
];
// Jours avant Noël : le professeur fait avancer le calendrier
export const DAYS = [21, 14, 7, 3, 1];
export const RARETE = { faible: 0.9, moyenne: 0.7, forte: 0.5 };

// Même logique que la billetterie ONDES, appliquée à chaque cadeau
// Cartes événement : un aléa commun à toute la classe, tiré à chaque nouvelle date (multiplicateur de prix par cadeau)
export const EVENTS = {
  calme: { emoji: "☀️", titre: "Journée calme", txt: "Rien de spécial aujourd'hui : les prix suivent seulement le stock et la date.", lecon: "Sans événement, le prix évolue avec la demande et le stock restant (yield management).", fx: () => 1 },
  froid: { emoji: "🥶", titre: "Vague de froid", txt: "Il fait très froid sur toute la France : tout le monde veut une écharpe bien chaude.", lecon: "Un facteur externe (la météo) fait varier la demande, donc le prix.", fx: it => it.id === "i2" ? 1.3 : 1 },
  buzz: { emoji: "📱", titre: "Buzz sur les réseaux sociaux", txt: "Un influenceur présente le casque audio et la montre connectée : ils deviennent la tendance de Noël.", lecon: "Un effet de mode fait monter la demande : l'entreprise peut relever son prix.", fx: it => (it.id === "i0" || it.id === "i6") ? 1.25 : 1 },
  concurrent: { emoji: "🏷️", titre: "Le concurrent casse ses prix", txt: "Un grand concurrent annonce 15 % de remise sur tous ses cadeaux.", lecon: "La concurrence pèse sur les prix : la Hotte s'aligne pour ne pas perdre ses clients.", fx: () => 0.85 },
  greve: { emoji: "🚚", titre: "Grève des livreurs", txt: "Les livraisons sont retardées : les stocks fondent et le réassort coûte plus cher.", lecon: "Une tension sur l'approvisionnement augmente les coûts et les prix.", fx: () => 1.1 },
  prime: { emoji: "💶", titre: "Prime de fin d'année", txt: "Beaucoup de salariés touchent leur prime : les clients ont plus de pouvoir d'achat.", lecon: "Quand le pouvoir d'achat monte, le consentement à payer augmente.", fx: () => 1.15 },
  pub: { emoji: "📺", titre: "Pub TV sur le chocolat et les jeux", txt: "Une publicité passe en prime time pour le coffret de chocolats et le jeu de société.", lecon: "La communication stimule la demande pour un produit précis.", fx: it => (it.id === "i3" || it.id === "i5") ? 1.25 : 1 }
};
export function drawEvent(used) {
  const pool = Object.keys(EVENTS).filter(k => k !== "calme" && !(used || []).includes(k));
  return pool.length ? pool[Math.floor(Math.random() * pool.length)] : "calme";
}

export function priceOf(it, sold, j, ev) {
  const f = sold / it.stock;
  let k = 0.8 + 0.2 * f + 0.8 * f * f;
  if (j <= 7 && f < 0.60) k *= (0.55 + 0.03 * j);        // déstockage avant Noël si ça ne part pas
  else if (j <= 14 && f >= 0.60) k *= (1 + (14 - j) * 0.01); // rareté : ça monte
  if (ev && EVENTS[ev]) k *= EVENTS[ev].fx(it);
  return Math.min(it.ceil, Math.max(it.floor, Math.round(it.base * k)));
}

// Stocks calculés d'après l'effectif attendu : chaque cadeau est souhaité par environ 3N/8 élèves
export function makeItems(N, ratio) {
  const demanders = Math.max(2, Math.round(3 * N / 8));
  const stock = Math.max(2, Math.round(demanders * ratio));
  return CATALOGUE.map(c => Object.assign({}, c, { stock, floor: Math.round(c.base * 0.4), ceil: Math.round(c.base * 2) }));
}

// Liste de 3 cadeaux pour le k-ième élève inscrit (répartition équilibrée) ; valeur privée = 1,15 à 1,60 × prix catalogue
export function wishesFor(k, rng = Math.random) {
  const w = {};
  for (let s = 0; s < 3; s++) {
    const c = CATALOGUE[(3 * (k - 1) + s) % CATALOGUE.length];
    w[c.id] = Math.round(c.base * (1.15 + rng() * 0.45));
  }
  return w;
}
export const budgetOf = wishes => Object.keys(wishes).reduce((s, id) => s + CATALOGUE.find(c => c.id === id).base, 0);

// Résultat d'un joueur : satisfaction = somme (valeur − prix payé) ; économie = somme (prix catalogue − prix payé)
export function scoreOf(pl) {
  const b = pl.bought || {}, ids = Object.keys(b);
  let sat = 0, eco = 0, best = 0, spent = 0;
  ids.forEach(id => {
    const base = CATALOGUE.find(c => c.id === id).base, v = (pl.wishes || {})[id] || 0, p = b[id].price;
    sat += v - p; eco += base - p; spent += p; best = Math.max(best, (base - p) / base);
  });
  return { n: ids.length, sat, eco, best, spent };
}

// Palmarès : renvoie les titres décernés
export function titres(players) {
  const L = Object.keys(players || {}).map(id => Object.assign({ id, name: players[id].name }, scoreOf(players[id])));
  if (!L.length) return { liste: [], titres: [] };
  const by = (f) => L.slice().sort((a, b) => f(b) - f(a) || b.sat - a.sat);
  const liste = by(x => x.sat);
  const T = [];
  T.push({ k: "pere", emoji: "🎅", titre: "Père Noël des bonnes affaires", who: liste[0], txt: "la plus grande satisfaction (valeur des cadeaux moins prix payés)" });
  const used = new Set([liste[0].id]);
  const pick = (f) => by(f).find(x => !used.has(x.id)) || by(f)[0];
  const e = pick(x => x.eco); used.add(e.id);
  T.push({ k: "lutin", emoji: "🧝", titre: "Lutin économe", who: e, txt: "la plus grosse économie par rapport aux prix catalogue" });
  const c = pick(x => x.best); used.add(c.id);
  if (c.best > 0) T.push({ k: "chasseur", emoji: "🎯", titre: "Chasseur de promos", who: c, txt: "la plus forte remise sur un seul cadeau (" + Math.round(c.best * 100) + " %)" });
  const g = L.slice().sort((a, b) => a.n - b.n || a.sat - b.sat)[0];
  T.push({ k: "grinch", emoji: "🧌", titre: "Le Grinch (a trop attendu)", who: g, txt: g.n === 0 ? "aucun cadeau sous le sapin" : "seulement " + g.n + " cadeau" + (g.n > 1 ? "x" : "") + " sous le sapin" });
  return { liste, titres: T };
}
export const fmtJ = j => j === 1 ? "Réveillon : J-1" : "J-" + j;
