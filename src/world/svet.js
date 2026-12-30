import SVET from '../data/svet.json' with { type: 'json' };
import ZONY from '../data/zones.json' with { type: 'json' };
import { DEG, clamp, smooth } from '../core/math.js';
import { pathDist } from './paths.js';
import { rimAt } from './forest.js';

/** Otvorený svet: jediné miesto, kde sa prevádzajú súradnice medzi krajom a svetom. Bez vykresľovania, číta ho hra, stavba krajov, mapa aj testy. */
export { SVET };
const T = Object.fromEntries(Object.entries(SVET.kraje).map(([id, { pos, rot, vys = 0 }]) => [id, { x: pos[0], z: pos[1], y: vys, rot: rot * DEG, s: Math.round(Math.sin(rot * DEG) * 1e9) / 1e9, c: Math.round(Math.cos(rot * DEG) * 1e9) / 1e9 }]));
export const KRAJE = Object.keys(T);
export const vSvete = (id) => T[id] ?? null;
/** Otočenie kraja v radiánoch; samostatné miesta otočené nie sú. */
export const rotKraja = (id) => T[id]?.rot ?? 0;
/** O koľko metrov kraj stojí nad lesom: hrad je na skale. */
export const vyskaKde = (id) => T[id]?.y ?? 0;
/** Bod kraja vo svete a naspäť. `o` je cieľ s poľami x a z, aby sa v snímke nevytvárali objekty. */
export function doSveta(id, x, z, o = {}) { const t = T[id]; o.x = t.x + x * t.c + z * t.s; o.z = t.z - x * t.s + z * t.c; return o; }
export function zoSveta(id, X, Z, o = {}) { const t = T[id], x = X - t.x, z = Z - t.z; o.x = x * t.c - z * t.s; o.z = x * t.s + z * t.c; return o; }
/** Bod z kraja `a` v súradniciach kraja `b`. */
const Q = { x: 0, z: 0 };
export function prevod(a, b, x, z, o = {}) { doSveta(a, x, z, Q); return zoSveta(b, Q.x, Q.z, o); }
/** O koľko sa zmení uhol pohľadu pri prechode z `a` do `b`. */
export const pootoc = (a, b) => rotKraja(a) - rotKraja(b);

/** Cesty z kraja k moru: suchá časť je pre každého, nad vodu a do nej smie iba hrdina. */
export const KU_MORU = SVET.more;
const SPOJE = Object.fromEntries(KRAJE.map((id) => [id, SVET.spoje.filter((s) => s.a === id || s.b === id)])), NIC = [];
export const spojeKraja = (id) => SPOJE[id] ?? NIC;
export const spoj = (a, b) => SVET.spoje.find((s) => (s.a === a && s.b === b) || (s.a === b && s.b === a)) ?? null;
export const druhy = (s, id) => (s.a === id ? s.b : s.a);

/** Prvý spoj tvorí les a mráz; stavba oboch krajov číta tieto hodnoty. */
export const LM = SVET.spoje[0], NOVE = SVET.spoje.slice(1);

// ---- komu bod patrí ------------------------------------------------------------
/** Tvar kraja: kruh alebo obdĺžnik. Les má výbežky, tie pozná `rimAt`. */
const TVAR = Object.fromEntries(KRAJE.map((id) => { const B = ZONY[id].bounds; return [id, id === 'pust' ? { r: 105 } : id === 'pristav' ? { x: 50, z: 44.5 } : B.r ? { r: B.r } : { x: B.x, z: B.z }]; })), P = { x: 0, z: 0 };
/** Vzdialenosť bodu sveta od okraja kraja; vnútri je záporná. */
export function odKraja(id, X, Z) {
  if (id === 'les') return Math.hypot(X, Z) - rimAt(X, Z); const t = T[id], q = TVAR[id]; if (q.r) return Math.hypot(X - t.x, Z - t.z) - q.r; zoSveta(id, X, Z, P); const a = Math.abs(P.x) - q.x, b = Math.abs(P.z) - q.z; return a > 0 && b > 0 ? Math.hypot(a, b) : Math.max(a, b);
}
const LESNE = (id) => id === 'les' || id === 'mraz';
/** O koľko metrov je bod za okrajom svojho kraja smerom k najbližšiemu susedovi: kladné číslo už patrí inému. Hranice všetkých krajov z toho vyjdú bez medzier a bez prekrytia. */
export function zaKrajom(id, X, Z) {
  // les a mráz delí čiara, k ostatným sa správajú ako jeden kraj
  const spolu = LESNE(id); let f = odKraja(id, X, Z), m = 1e9; for (let i = 0; i < KRAJE.length; i++) { const o = KRAJE[i]; if (o === id) continue; const q = odKraja(o, X, Z); if (spolu && LESNE(o)) f = Math.min(f, q); else if (q < m) m = q; }
  const d = (f - m) / 2; return spolu ? Math.max(d, id === 'les' ? LM.hranica - X : X - LM.hranica) : d;
}
export function komuPatri(X, Z) { let m = 1e9, kto = 'les'; for (let i = 0; i < KRAJE.length; i++) { const q = odKraja(KRAJE[i], X, Z); if (q < m) { m = q; kto = KRAJE[i]; } } return LESNE(kto) ? (X > LM.hranica ? 'les' : 'mraz') : kto; }
/** Vzdialenosť za hranicu spoja: kladná hodnota znamená, že bod sveta už leží v tom druhom kraji. */
export function zaHranicou(s, id, X, Z) { if (s === LM) return id === s.a ? s.hranica - X : X - s.hranica; return (odKraja(id, X, Z) - odKraja(druhy(s, id), X, Z)) / 2; }

// ---- brány ------------------------------------------------------------------------
const ZATVORENE = new Set();
/** Stav brán určuje príbeh; hra ho nastaví pri vstupe a pri každej novej úlohe. */
export function nastavBrany(otvorena) { let zmena = false; for (const s of SVET.spoje) { const z = !otvorena(s); if (z !== ZATVORENE.has(s.id)) { zmena = true; if (z) ZATVORENE.add(s.id); else ZATVORENE.delete(s.id); } } return zmena; }
export const jeZatvoreny = (s) => ZATVORENE.has(s.id);

// ---- les a mráz -------------------------------------------------------------------
/** Vzdialenosť od najbližšieho chodníka medzikraja. */
export const chodnikLM = (X, Z) => (X > -70 || X < -160 ? 99 : pathDist(X, Z, LM.chodniky));
/** Ako veľmi je bod v priechode: 1 na chodníku, 0 v kopcoch. */
export const priechod = (X, Z) => smooth(LM.sirka + 13, LM.sirka - 1, chodnikLM(X, Z));
/** Kde sa krajina už rovná do priechodu; vnútro oboch krajov ostáva, aké bolo. */
export const rovno = (X, Z) => priechod(X, Z) * smooth(-87, -101, X) * smooth(-147, -133, X);
export const potokLM = (X, Z) => (X > -112 || X < -140 ? 99 : pathDist(X, Z, [LM.potok]));
/** Podiel mrazu na tvare krajiny: v lese 0, za hranicou 1. */
export const mrazivo = (X) => smooth(-100, -132, X);
/** Kam až siaha zima okolo Mrazivého kraja. */
export const zima = (X, Z) => smooth(72, 36, odKraja('mraz', X, Z));
/** Prvý sneh: začína pri okraji lesa a na hranici s mrazom už leží všade. */
export const prvySneh = (X, n, Z) => smooth(-91, -113, X + (n - 0.5) * 15) * zima(X, Z);

// ---- ostatné medzikraje --------------------------------------------------------------
for (const s of [...NOVE, ...KU_MORU]) { const L = s.chodniky.flat(), k = 26; s.ram = [Math.min(...L.map((p) => p[0])) - k, Math.min(...L.map((p) => p[1])) - k, Math.max(...L.map((p) => p[0])) + k, Math.max(...L.map((p) => p[1])) + k]; }
export const vRame = (s, X, Z) => X > s.ram[0] && Z > s.ram[1] && X < s.ram[2] && Z < s.ram[3];
/** Vzdialenosť od najbližšieho chodníka nových medzikrajov. */
export function chodnikSveta(X, Z) { let d = 99; for (let i = 0; i < NOVE.length; i++) if (vRame(NOVE[i], X, Z)) d = Math.min(d, pathDist(X, Z, NOVE[i].chodniky)); for (let i = 0; i < KU_MORU.length; i++) if (vRame(KU_MORU[i], X, Z)) d = Math.min(d, pathDist(X, Z, KU_MORU[i].chodniky)); return d; }

const N = { x: 0, z: 0, d: 0 };
/** Najbližší bod na chodníkoch spoja. */
function naChodniku(s, X, Z) {
  let bd = 1e9; for (const p of s.chodniky) for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1], ax = a[0], az = a[1], dx = b[0] - ax, dz = b[1] - az, t = clamp(((X - ax) * dx + (Z - az) * dz) / (dx * dx + dz * dz), 0, 1), x = ax + dx * t, z = az + dz * t, d = Math.hypot(X - x, Z - z); if (d < bd) { bd = d; N.x = x; N.z = z; } }
  N.d = bd; return N;
}
const W = { x: 0, z: 0 }, K = { x: 0, z: 0 };
/** Priechod v okraji kraja pre `CollisionMap`: bod mimo kraja smie ostať, ak je v otvorenom medzikraji. Inak sa vráti na bližší z oboch okrajov. */
export function priechodKraja(id) {
  const M = KU_MORU.filter((s) => s.kraj === id), L = [...spojeKraja(id), ...M], S = L.length + M.length; if (!S) return null; for (const s of M) L.push(s.voda);
  return (p, r, kx, kz, hrdina) => {
    doSveta(id, p.x, p.z, W); let best = null, bd = Math.hypot(kx - p.x, kz - p.z);
    for (let i = 0; i < L.length; i++) { const s = L[i]; if ((i >= S - M.length && !hrdina) || ZATVORENE.has(s.id) || (s.ram && !vRame(s, W.x, W.z))) continue; const n = naChodniku(s, W.x, W.z), R = s.sirka - r; if (n.d <= R) return; const u = R / n.d; if (n.d - R < bd) { bd = n.d - R; zoSveta(id, n.x + (W.x - n.x) * u, n.z + (W.z - n.z) * u, K); best = K; } }
    if (best) { p.x = best.x; p.z = best.z; } else { p.x = kx; p.z = kz; }
  };
}
