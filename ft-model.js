// FOOD TRUCKS — modèle de jeu (fonctions pures, sans Firebase)
// Règles de marché cachées aux élèves : ne pas les afficher dans les pages équipe.

export const R = {
  marketPerTeam: 400, ref: 10, sens: 3, pubScore: 1.3, premScore: 1.6, pubMarket: 0.02, spill: 0.5,
  cfBase: 1800, pub: 300, prem: 350, sal: 400, planchaPrice: 2400, nRounds: 5,
  cv: 4.0, cvPlancha: 3.0, cap: 450, capSal: 650, premSlots: 2,
  pMin: 8, pMax: 15
};

// Calendrier par défaut des événements : manche -> événement
export const DEFAULT_EVENTS = { 3: "viande", 4: "orage", 5: "emplacement" };

export const EVENT_INFO = {
  viande: { titre: "Hausse du prix de la viande", texte: "Le pain et le steak haché coûtent 0,50 € de plus par repas, à partir de cette manche." },
  orage: { titre: "Orage annoncé", texte: "La météo prévoit de l'orage : la fréquentation du festival sera nettement plus faible aujourd'hui." },
  emplacement: { titre: "Hausse du droit d'emplacement", texte: "Le droit d'emplacement augmente de 200 € par manche, à partir de cette manche." }
};

// Effets cumulés des événements jusqu'à la manche r
export function effects(events, r) {
  let cvPlus = 0, cfPlus = 0, demand = 1;
  for (const k of Object.keys(events || {})) {
    const rr = Number(k), e = events[k];
    if (e === "viande" && rr <= r) cvPlus += 0.5;
    if (e === "emplacement" && rr <= r) cfPlus += 200;
    if (e === "orage" && rr === r) demand = 0.6;
  }
  return { cvPlus, cfPlus, demand };
}

export const capOf = (hired) => (hired ? R.capSal : R.cap);

// Ce que l'équipe a le droit de choisir à la manche r
export function allowed(r, status) {
  return {
    plancha: (r === 1 || r === 2) && !status.plancha,
    pub: r >= 2,
    hire: r >= 2 && !status.hired,
    premium: r >= 3
  };
}

// Vérifie une décision ; renvoie la liste des erreurs
export function validate(r, status, d) {
  const err = [], a = allowed(r, status);
  if (!Number.isInteger(d.price) || d.price < R.pMin || d.price > R.pMax) err.push(`Le prix doit être un nombre entier de ${R.pMin} à ${R.pMax} €.`);
  const cap = capOf(status.hired || (d.hire && a.hire));
  if (!Number.isInteger(d.qty) || d.qty < 0 || d.qty > cap) err.push(`Les repas préparés : de 0 à ${cap}.`);
  if (d.plancha && !a.plancha) err.push("La plancha ne peut plus être achetée.");
  if (d.pub && !a.pub) err.push("La publicité n'est pas encore disponible.");
  if (d.hire && !a.hire) err.push("Le salarié n'est pas disponible.");
  if (d.premium && !a.premium) err.push("L'emplacement premium n'est pas encore disponible.");
  if (!Number.isInteger(d.forecast)) err.push("Indiquez votre résultat prévu (nombre entier d'euros).");
  return err;
}

// Décision effective : décision saisie, sinon reconduction du prix et de la quantité
export function effective(r, status, raw, prev) {
  const a = allowed(r, status);
  const base = raw || { price: prev ? prev.price : 10, qty: prev ? prev.qty : 400 };
  const price = Math.min(R.pMax, Math.max(R.pMin, Math.round(base.price)));
  const hire = !!(raw && raw.hire && a.hire);
  const qty = Math.max(0, Math.min(capOf(status.hired || hire), Math.round(base.qty)));
  return {
    price, qty,
    pub: !!(raw && raw.pub && a.pub),
    premium: !!(raw && raw.premium && a.premium),
    hire,
    plancha: !!(raw && raw.plancha && a.plancha),
    forecast: raw && Number.isInteger(raw.forecast) ? raw.forecast : null,
    reconduit: !raw
  };
}

export function points(gap) { return gap === null ? 0 : gap <= 50 ? 3 : gap <= 150 ? 2 : gap <= 300 ? 1 : 0; }

// Calcule une manche.
// teams : [{ id, raw, prev, status:{plancha,hired} }]  (raw = décision saisie ou null)
// retourne { rows: {id: résultat}, status: {id: nouveau statut}, meta:{demandTotal, candidates, draw} }
export function resolveRound(r, teams, events, rng = Math.random) {
  const fx = effects(events, r);
  const eff = teams.map(t => {
    const e = effective(r, t.status, t.raw, t.prev);
    const st = { plancha: t.status.plancha || 0, hired: t.status.hired || 0 };
    if (e.plancha) st.plancha = r;
    if (e.hire) st.hired = r;
    return { id: t.id, e, st };
  });

  // Emplacements premium : tirage au sort s'il y a plus de candidats que de places
  const cands = eff.filter(x => x.e.premium).map(x => x.id);
  let draw = cands.slice();
  if (cands.length > R.premSlots) {
    const a = cands.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    draw = a.slice(0, R.premSlots);
  }
  eff.forEach(x => { x.prem = draw.includes(x.id); });

  // Marché
  const n = eff.length;
  const avg = eff.reduce((s, x) => s + x.e.price, 0) / n;
  const npub = eff.filter(x => x.e.pub).length;
  const D = R.marketPerTeam * n * Math.pow(avg / R.ref, -1) * (1 + R.pubMarket * npub) * fx.demand;
  const sc = eff.map(x => Math.pow(x.e.price / avg, -R.sens) * (x.e.pub ? R.pubScore : 1) * (x.prem ? R.premScore : 1));
  const S = sc.reduce((a, b) => a + b, 0);
  const dem = sc.map(s => D * s / S);
  const cap = eff.map(x => Math.min(x.e.qty, capOf(x.st.hired)));
  let sold = dem.map((d, i) => Math.min(d, cap[i]));
  const lost = dem.reduce((s, d, i) => s + (d - sold[i]), 0) * R.spill;
  const room = cap.map((c, i) => c - sold[i]);
  const Rm = room.reduce((a, b) => a + b, 0);
  if (Rm > 0) sold = sold.map((s, i) => s + Math.min(room[i], lost * room[i] / Rm));

  const rows = {}, status = {};
  eff.forEach((x, i) => {
    const vendus = Math.floor(sold[i] + 1e-9), prep = cap[i];
    const cvUnit = (x.st.plancha ? R.cvPlancha : R.cv) + fx.cvPlus;
    const dot = x.st.plancha ? R.planchaPrice / (R.nRounds + 1 - x.st.plancha) : 0;
    const cfDetail = {
      base: R.cfBase + fx.cfPlus, pub: x.e.pub ? R.pub : 0, prem: x.prem ? R.prem : 0,
      sal: x.st.hired ? R.sal : 0, plancha: dot
    };
    const cf = cfDetail.base + cfDetail.pub + cfDetail.prem + cfDetail.sal + cfDetail.plancha;
    const marge = x.e.price - cvUnit;
    const ca = vendus * x.e.price, cvTot = prep * cvUnit;
    const result = Math.round(ca - cvTot - cf);
    const gap = x.e.forecast === null ? null : Math.abs(result - x.e.forecast);
    rows[x.id] = {
      price: x.e.price, prep, vendus, invendus: prep - vendus, demande: Math.round(dem[i]),
      pub: x.e.pub, premCand: x.e.premium, prem: x.prem, hire: x.e.hire, hired: !!x.st.hired,
      plancha: !!x.st.plancha, buyPlancha: x.e.plancha, reconduit: x.e.reconduit,
      cvUnit, marge, cf, cfDetail, ca, cvTot, result,
      sr: marge > 0 ? Math.ceil(cf / marge) : null,
      forecast: x.e.forecast, gap, pts: r === 0 ? 0 : points(gap),
      cout_invendus: (prep - vendus) * cvUnit
    };
    status[x.id] = x.st;
  });
  return { rows, status, meta: { demandTotal: Math.round(D), candidates: cands, draw, avgPrice: Math.round(avg * 100) / 100 } };
}

// Totaux et classements à partir de res = { r: { id: row } }
export function totals(res, ids) {
  const out = {};
  ids.forEach(id => { out[id] = { cum: 0, pts: 0, byRound: {} }; });
  for (const r of Object.keys(res || {})) {
    if (Number(r) === 0) continue;
    for (const id of ids) {
      const row = res[r] && res[r][id]; if (!row) continue;
      out[id].cum += row.result; out[id].pts += row.pts; out[id].byRound[r] = out[id].cum;
    }
  }
  return out;
}

// Calendrier de séance prévu (minutes depuis le début de séance) : fin de chaque manche
export const PLAN_END = { 0: 25, 1: 40, 2: 55, 3: 67, 4: 79, 5: 91 };
export const debateSeconds = (r, accel) => accel ? 300 : (r <= 2 ? 420 : 360);
export const WINDOW_SECONDS = 120;
