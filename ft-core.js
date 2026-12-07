// FOOD TRUCKS — accès Firebase (projet dédié foodtrucks-simulation, chemin games/<code>)
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getDatabase, ref, onValue, set, update, push, runTransaction, get } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyAbuUOH26TPYX1VjVCBvBFqh0fdUD3t6Tk",
  authDomain: "foodtrucks-simulation.firebaseapp.com",
  databaseURL: "https://foodtrucks-simulation-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "foodtrucks-simulation",
  storageBucket: "foodtrucks-simulation.firebasestorage.app",
  messagingSenderId: "533566518159",
  appId: "1:533566518159:web:43c5e3f2d77b70321151fa"
};
export const app = initializeApp(firebaseConfig);
export const db = getDatabase(app);
export { ref, onValue, set, update, push, runTransaction, get };

export function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
export function eur(n) { return Number(n).toLocaleString("fr-FR") + " €"; }
export function newCode() {
  const L = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  let c = ""; for (let i = 0; i < 4; i++) c += L[Math.floor(Math.random() * L.length)];
  return c;
}

// Décalage entre l'horloge de l'appareil et celle du serveur (chronos identiques partout)
let offset = 0;
onValue(ref(db, ".info/serverTimeOffset"), s => { offset = Number(s.val()) || 0; });
export const now = () => Date.now() + offset;

export const TEAM_COLORS = ["#ff5a5f", "#ffb400", "#3ccf91", "#5b8cff", "#c77dff", "#2ec4d6", "#ff8fab"];
export const tid = i => "t" + i;                    // identifiants non numériques : Firebase ne les transforme pas en tableau
export const rid = r => "r" + r;
export const ids = n => Array.from({ length: n }, (_, i) => tid(i + 1));
export const teamNo = id => Number(id.slice(1));

// config.events est stocké { r3: "viande", ... } ; le modèle attend { 3: "viande", ... }
export const eventsOf = cfg => { const o = {}; Object.keys((cfg && cfg.events) || {}).forEach(k => { if (cfg.events[k] && cfg.events[k] !== "none") o[Number(k.slice(1))] = cfg.events[k]; }); return o; };

// résultats { r: { id: ligne } } avec clés numériques
export function resByRound(g) {
  const o = {}; const res = (g && g.res) || {};
  Object.keys(res).forEach(k => { o[Number(k.slice(1))] = res[k]; });
  return o;
}
export const fmtClock = sec => { sec = Math.max(0, Math.ceil(sec)); return String(Math.floor(sec / 60)) + ":" + String(sec % 60).padStart(2, "0"); };
export const fmtHM = min => { min = Math.floor(min); return Math.floor(min / 60) + ":" + String(min % 60).padStart(2, "0"); };
export const signed = n => (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n).toLocaleString("fr-FR") + " €";
