// LE CHALET DU MARCHÉ DE NOËL — modèle pur (règles cachées aux élèves)
export const PRODUCTS = [
  { id: "p0", emoji: "🍷", name: "Vin chaud", cost: 2, ref: 6, stock: 60 },
  { id: "p1", emoji: "🍪", name: "Pain d'épices", cost: 1, ref: 3, stock: 90 },
  { id: "p2", emoji: "🕯️", name: "Bougie artisanale", cost: 6, ref: 18, stock: 30 }
];
export const DAYS = [
  { label: "Samedi 19", f: 1.0, note: "week-end" },
  { label: "Dimanche 20", f: 1.0, note: "week-end" },
  { label: "Lundi 21", f: 0.6, note: "semaine calme" },
  { label: "Mardi 22", f: 0.7, note: "semaine calme" },
  { label: "Mercredi 23", f: 1.2, note: "veille de la veille" },
  { label: "Jeudi 24", f: 1.8, note: "dernier jour : ce qui reste est perdu" }
];
export const EVENTS = { none: { label: "Temps normal", icon: "⛅", k: 1 }, neige: { label: "Il neige : ambiance magique", icon: "🌨️", k: 1.25 }, pluie: { label: "Il pleut : le marché se vide", icon: "☔", k: 0.7 } };
export const ELAST = 1.5, SHARE_EXP = 3, SPILL = 0.5, STEP = 0.5;
export const SUMF = DAYS.reduce((s, d) => s + d.f, 0);
export const DEMAND_MULT = 1.3;
export const baseDemand = p => DEMAND_MULT * p.stock / SUMF;   // par équipe et par jour (facteur 1) au prix de référence : 30 % de plus que le stock sur la durée
export const priceMin = p => p.cost, priceMax = p => p.ref * 2.5;   // vente à perte interdite : prix >= coût d'achat

export function validate(dec) {
  const err = [];
  PRODUCTS.forEach(p => {
    const v = Number(dec && dec.prices && dec.prices[p.id]);
    if (!isFinite(v) || v <= 0) err.push("Fixez votre prix : " + p.name);
    else if (v < priceMin(p)) err.push(p.name + " : vente à perte interdite, le prix doit être au moins " + priceMin(p) + " € (votre coût d'achat)");
    else if (v > priceMax(p)) err.push(p.name + " : prix trop élevé (maximum " + priceMax(p) + " €)");
  });
  const f = Number(dec && dec.forecast);
  if (!isFinite(f) || f < 0 || dec.forecast === "" || dec.forecast == null) err.push("Indiquez le nombre d'unités que vous pensez vendre");
  return err;
}
export const startStock = () => { const o = {}; PRODUCTS.forEach(p => { o[p.id] = p.stock; }); return o; };
export const refPrices = () => { const o = {}; PRODUCTS.forEach(p => { o[p.id] = p.ref; }); return o; };

// Allocation d'une demande D entre équipes ayant du stock
function allocate(D, teams) { // teams: [{id, price, stock}]
  const out = {}; teams.forEach(t => { out[t.id] = 0; });
  let S = teams.filter(t => t.stock > 0);
  if (!S.length || D <= 0) return out;
  const avg = S.reduce((s, t) => s + t.price, 0) / S.length;
  const w = t => Math.pow(t.price / avg, -SHARE_EXP);
  const pass = (dem, set) => {
    const W = set.reduce((s, t) => s + w(t), 0); let given = 0;
    set.forEach(t => { const room = t.stock - out[t.id]; const a = Math.min(room, dem * w(t) / W); out[t.id] += a; given += a; });
    return dem - given;
  };
  const unmet = pass(D, S);
  if (unmet > 1e-9) { const S2 = S.filter(t => t.stock - out[t.id] > 1e-9); if (S2.length) pass(unmet * SPILL, S2); }
  teams.forEach(t => { out[t.id] = Math.min(t.stock, Math.round(out[t.id])); });
  return out;
}

// decs : { id: {prices:{p0..}, forecast} } ; stock : { id: {p0..} } ; r : index manche ; ev : clé événement
export function resolveRound(r, ev, ids, decs, stock) {
  const day = DAYS[r], k = (EVENTS[ev] || EVENTS.none).k, res = {};
  ids.forEach(id => { res[id] = { sold: {}, rev: 0, cogs: 0, margin: 0, units: 0, stockAfter: {}, prices: decs[id].prices, forecast: Number(decs[id].forecast) || 0 }; });
  const avgP = {};
  PRODUCTS.forEach(p => {
    const teams = ids.map(id => ({ id, price: Number(decs[id].prices[p.id]), stock: stock[id][p.id] }));
    const av = teams.reduce((s, t) => s + t.price, 0) / teams.length; avgP[p.id] = av;
    const D = ids.length * baseDemand(p) * day.f * k * Math.pow(av / p.ref, -ELAST);
    const a = allocate(D, teams);
    teams.forEach(t => {
      const q = a[t.id], R = res[t.id];
      R.sold[p.id] = q; R.rev += q * t.price; R.cogs += q * p.cost; R.units += q; R.stockAfter[p.id] = t.stock - q;
    });
  });
  ids.forEach(id => { const R = res[id]; R.margin = R.rev - R.cogs; R.err = Math.abs(R.forecast - R.units); R.avgP = avgP; });
  return res;
}
export const stockCost = () => PRODUCTS.reduce((s, p) => s + p.stock * p.cost, 0);
export const leftCost = st => PRODUCTS.reduce((s, p) => s + (st[p.id] || 0) * p.cost, 0);

// Stock d'une équipe avant la manche r, à partir des résultats {r: {id: ligne}}
export function stockBefore(id, r, resByR) {
  const st = startStock();
  for (let i = 0; i < r; i++) { const L = resByR[i] && resByR[i][id]; if (L) PRODUCTS.forEach(p => { st[p.id] -= (L.sold && L.sold[p.id]) || 0; }); }
  return st;
}
// décision effective (reconduction)
export function effective(dec, prev) {
  const base = prev || { prices: refPrices(), forecast: 0 };
  const o = { prices: {}, forecast: base.forecast };
  PRODUCTS.forEach(p => { const v = Number(dec && dec.prices && dec.prices[p.id]); o.prices[p.id] = isFinite(v) && v > 0 ? v : base.prices[p.id]; });
  if (dec && dec.forecast !== undefined && dec.forecast !== "" && isFinite(Number(dec.forecast))) o.forecast = Number(dec.forecast);
  return o;
}
// Totaux : { id: {rev, cogs, margin, unsoldCost, result, errSum, units} } sur les manches résolues
export function totals(ids, resByR, upTo) {
  const T = {};
  ids.forEach(id => {
    let rev = 0, cogs = 0, margin = 0, err = 0, n = 0, units = 0;
    for (let r = 0; r <= upTo; r++) { const L = resByR[r] && resByR[r][id]; if (L) { rev += L.rev; cogs += L.cogs; margin += L.margin; err += L.err; units += L.units; n++; } }
    const st = stockBefore(id, upTo + 1, resByR), unsold = leftCost(st);
    T[id] = { rev, cogs, margin, unsold, result: margin - unsold, err, n, units, left: st };
  });
  return T;
}
export function rankings(ids, T) {
  const byRes = ids.slice().sort((a, b) => T[b].result - T[a].result || T[b].rev - T[a].rev);
  const byFc = ids.slice().sort((a, b) => T[a].err - T[b].err);
  return { byRes, byFc };
}

// ---------- Leçons du jour (notions de cours) ----------
export const LESSON_INTRO = {
  icon: "📘", titre: "Avant d'ouvrir : coût, prix et marge",
  notion: "Marge unitaire = prix de vente − coût d'achat. Le coût d'achat est le prix plancher : en dessous, c'est une vente à perte (interdite). Le prix « constaté sur le marché » est un repère de la concurrence, pas une obligation.",
  reco: "Pour chaque produit, calculez votre marge par pièce avant de fixer le prix. Rappel : le stock est déjà payé, donc ce qui reste invendu le 24 est une perte sèche."
};
export const LESSONS = [
  { icon: "📉", titre: "Le prix et la demande (élasticité)", notion: "Quand le prix monte, la demande baisse ; quand il baisse, elle augmente. L'élasticité-prix mesure cette sensibilité : plus elle est forte, plus une hausse de prix fait perdre de clients.",
    reco: "Comparez vos ventes à votre prévision. Beaucoup plus vendu que prévu : votre prix était sans doute trop bas, vous pouviez gagner plus par pièce. Beaucoup moins : il était trop haut." },
  { icon: "🎯", titre: "Prévoir ses ventes : l'écart prévision / réalité", notion: "Écart = |prévision − ventes réelles|. Le taux d'écoulement = unités vendues ÷ stock disponible. Une bonne prévision permet de calibrer le stock et le prix.",
    reco: "Calculez votre taux d'écoulement de deux jours. Au rythme actuel, votre stock durera-t-il jusqu'au jeudi 24 ? Ni trop tôt (rupture), ni trop tard (invendus)." },
  { icon: "🌦️", titre: "Les jours creux et le coût d'opportunité", notion: "Une unité vendue un jour calme à bas prix ne pourra plus être vendue le jour du pic à prix fort : c'est le coût d'opportunité. Brader n'est pas toujours rentable quand la demande est faible.",
    reco: "Gardez-vous du stock pour le pic ? Si vous bradez en semaine, vous risquez la rupture avant le 24. Si vous ne bradez pas, vous gardez des invendus : arbitrez." },
  { icon: "📦", titre: "Rupture de stock ou invendus ?", notion: "Deux coûts s'opposent. La rupture : ventes perdues et clients déçus. L'invendu : marchandise payée et perdue. Le bon niveau de stock et de prix minimise les deux.",
    reco: "Divisez votre stock restant par le nombre de jours qui restent. Comparez avec vos ventes quotidiennes : devez-vous monter ou baisser vos prix pour finir à zéro le 24 ?" },
  { icon: "✈️", titre: "Le yield management (prix dynamique)", notion: "Les compagnies aériennes, les hôtels et les trains adaptent leurs prix à la demande et au stock restant : plus c'est demandé et rare, plus c'est cher. C'est le yield management (ou revenue management).",
    reco: "Demain (le 24), la demande est à son maximum et votre stock est limité. Quel prix permet de vendre tout votre stock sans le brader ? Regardez le prix moyen du marché." },
  { icon: "🎄", titre: "Bilan : le prix juste n'existe pas", notion: "Le bon prix dépend du moment, de la concurrence, du stock et de la demande. Les meilleurs chalets ont adapté leurs prix jour après jour et réduit l'écart entre prévision et réalité.",
    reco: "Au palmarès, comparez votre stratégie à celle du vainqueur : quel jour a-t-il augmenté ses prix, et quel jour les a-t-il baissés ?" }
];
