/** Prieskum sveta: ktoré miesta už hrdina videl. Mapa zvyšok zakryje oparom. V uloženej hre je to `life.mapa`, jeden krátky text na kraj. */
import { miesta } from './Ukazovatele.js';

/** Mriežka je pre všetky kraje rovnaká, aby starý záznam sedel aj po zväčšení kraja: 44 × 44 políčok po 8 metrov so stredom v nule. */
export const BUNKA = 8, POCET = 44, DOHLAD = 20;
const BAJTY = POCET * POCET / 8, osi = (v) => Math.floor(v / BUNKA) + POCET / 2;
export const stredBunky = (i) => [(i % POCET - POCET / 2 + 0.5) * BUNKA, (Math.floor(i / POCET) - POCET / 2 + 0.5) * BUNKA];
export const zabal = (b) => btoa(String.fromCharCode(...b));
/** Poškodený záznam nesmie pokaziť hru: kraj sa iba znova zahalí. */
export function rozbal(t) { const b = new Uint8Array(BAJTY); try { const s = atob(typeof t === 'string' ? t : ''); if (s.length === BAJTY) for (let i = 0; i < BAJTY; i++) b[i] = s.charCodeAt(i); } catch { /* prázdny kraj */ } return b; }
export const vidno = (b, i) => !!(b[i >> 3] & (1 << (i & 7)));
export function videl(b, x, z) { const a = osi(x), c = osi(z); return a >= 0 && c >= 0 && a < POCET && c < POCET && vidno(b, c * POCET + a); }
/** Odkryje okolie bodu; vráti true, keď pribudlo niečo nové. */
export function odkry(b, x, z, r = DOHLAD) {
  let nove = false; const n = Math.ceil(r / BUNKA), a = osi(x), c = osi(z);
  for (let j = Math.max(0, c - n); j <= Math.min(POCET - 1, c + n); j++) for (let i = Math.max(0, a - n); i <= Math.min(POCET - 1, a + n); i++) { const k = j * POCET + i; if (vidno(b, k) || Math.hypot((i - POCET / 2 + 0.5) * BUNKA - x, (j - POCET / 2 + 0.5) * BUNKA - z) > r) continue; b[k >> 3] |= 1 << (k & 7); nove = true; }
  return nove;
}
/** Hra rozohraná pred touto mapou o prieskume nič nevie. Doplní sa z príbehu: kde boli splnené úlohy a cesta medzi nimi. */
export function zPribehu({ zones, quests }, step, side = {}) {
  const M = {}, b = (z) => (M[z] ??= rozbal()), body = (q) => { const L = miesta(zones, q); let last = null; for (const [x, z] of L) { odkry(b(q.zone), x, z, 24); if (last) ciara(b(q.zone), last, [x, z]); last = [x, z]; } return L; }; let zone = null, at = null;
  for (const q of quests.main.slice(0, step)) { if (zones[q.zone].spawn && q.zone !== zone) { zone = q.zone; at = M[zone] ? null : zones[zone].spawn; } const L = body(q); if (at && L.length) ciara(b(zone), at, L[0]); if (L.length) at = L.at(-1); }
  for (const q of quests.side) if (['done', 'return'].includes(side[q.id]?.state)) { body(q); const n = zones[q.zone].npcs.find((x) => x.id === q.giver); if (n) odkry(b(q.zone), n.pos[0], n.pos[1]); }
  return Object.fromEntries(Object.entries(M).map(([z, v]) => [z, zabal(v)]));
}
function ciara(b, [x0, z0], [x1, z1]) { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / BUNKA); for (let i = 0; i <= n; i++) odkry(b, x0 + (x1 - x0) * i / (n || 1), z0 + (z1 - z0) * i / (n || 1), 16); }

export class Prieskum {
  constructor(game) { this.g = game; this.b = rozbal(); this.kde = -1; }
  enter(id) { const g = this.g, L = g.life; if (!L.mapa || typeof L.mapa !== 'object') L.mapa = zPribehu(g.data, g.quests.step, g.quests.side); this.id = id; this.b = rozbal(L.mapa[id]); this.kde = -1; this.tick(); }
  /** Bol už hrdina na tomto mieste? */
  pozna(id, x, z) { return videl(id === this.id ? this.b : rozbal(this.g.life.mapa?.[id]), x, z); }
  /** Zapisuje sa iba pri prechode na iné políčko, preto to snímku nestojí nič. V dome platí miesto pred dverami. */
  tick() { const g = this.g, p = g.homes?.now?.outside ?? g.hero?.pos; if (!p || !this.id) return; const k = osi(p.z) * POCET + osi(p.x); if (k === this.kde) return; this.kde = k; if (odkry(this.b, p.x, p.z)) (g.life.mapa ??= {})[this.id] = zabal(this.b); }
}
