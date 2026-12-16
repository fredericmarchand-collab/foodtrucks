import { rankings as rankingsLocal } from "./ch-model.js";
export { db, ref, onValue, set, update, push, runTransaction, get, esc, eur, newCode, now, fmtClock } from "../ft-core.js";
export const tid = n => "t" + n;
export const teamNo = id => Number(id.slice(1));
export const rk = r => "r" + r;
export const COLORS = ["#ff6b6b", "#f4c542", "#7be0a8", "#6ea8ff", "#c792ea", "#4dd0e1", "#ffab91", "#e0e0e0", "#f48fb1", "#aed581"];
export const num = n => Number(n).toLocaleString("fr-FR", { maximumFractionDigits: 1 });
export const money = n => (n < 0 ? "−" : "") + Math.abs(Math.round(n * 100) / 100).toLocaleString("fr-FR", { maximumFractionDigits: 2 }) + " €";
export const signed = n => (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(Math.round(n)).toLocaleString("fr-FR") + " €";
export const WINDOW = 150;
// {r0:{t1:{...}}} -> {0:{t1:{...}}}
export const resByR = g => { const o = {}; const R = (g && g.res) || {}; Object.keys(R).forEach(k => { o[Number(k.slice(1))] = R[k]; }); return o; };
export const teamIds = g => Object.keys((g && g.teams) || {}).sort((a, b) => teamNo(a) - teamNo(b));
export function titres(ids, T, names) {
  const { byRes, byFc } = rankingsLocal(ids, T);
  const out = [];
  if (byRes.length) out.push({ emoji: "🏆", titre: "Maître du marché de Noël", id: byRes[0], txt: "le meilleur résultat final" });
  if (byFc.length) { const f = byFc.find(i => i !== byRes[0]) || byFc[0]; out.push({ emoji: "🎯", titre: "Le Devin du marché", id: byFc[0], txt: "la meilleure prévision de ventes" }); }
  const un = ids.slice().sort((a, b) => T[b].unsold - T[a].unsold)[0];
  if (un && T[un].unsold > 0) out.push({ emoji: "🧌", titre: "Le Grinch des invendus", id: un, txt: "le plus de stock perdu à Noël (" + Math.round(T[un].unsold) + " € de marchandise)" });
  return out;
}

