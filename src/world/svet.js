import SVET from '../data/svet.json' with { type: 'json' };
import { DEG, clamp, smooth } from '../core/math.js';
import { pathDist } from './paths.js';

/** Otvorený svet: jediné miesto, kde sa prevádzajú súradnice medzi krajom a svetom. Bez vykresľovania, číta ho hra, stavba krajov, mapa aj testy. */
export { SVET };
const T = Object.fromEntries(Object.entries(SVET.kraje).map(([id, { pos, rot }]) => [id, { x: pos[0], z: pos[1], rot: rot * DEG, s: Math.round(Math.sin(rot * DEG) * 1e9) / 1e9, c: Math.round(Math.cos(rot * DEG) * 1e9) / 1e9 }]));
export const vSvete = (id) => T[id] ?? null;
/** Otočenie kraja v radiánoch; samostatné miesta otočené nie sú. */
export const rotKraja = (id) => T[id]?.rot ?? 0;
/** Bod kraja vo svete a naspäť. `o` je cieľ s poľami x a z, aby sa v snímke nevytvárali objekty. */
export function doSveta(id, x, z, o = {}) { const t = T[id]; o.x = t.x + x * t.c + z * t.s; o.z = t.z - x * t.s + z * t.c; return o; }
export function zoSveta(id, X, Z, o = {}) { const t = T[id], x = X - t.x, z = Z - t.z; o.x = x * t.c - z * t.s; o.z = x * t.s + z * t.c; return o; }
/** Bod z kraja `a` v súradniciach kraja `b`. */
const Q = { x: 0, z: 0 };
export function prevod(a, b, x, z, o = {}) { doSveta(a, x, z, Q); return zoSveta(b, Q.x, Q.z, o); }
/** O koľko sa zmení uhol pohľadu pri prechode z `a` do `b`. */
export const pootoc = (a, b) => rotKraja(a) - rotKraja(b);

export const spojeKraja = (id) => SVET.spoje.filter((s) => s.a === id || s.b === id);
export const spoj = (a, b) => SVET.spoje.find((s) => (s.a === a && s.b === b) || (s.a === b && s.b === a)) ?? null;
export const druhy = (s, id) => (s.a === id ? s.b : s.a);
/** Vzdialenosť za hranicu: kladná hodnota znamená, že bod sveta už leží v tom druhom kraji. */
export const zaHranicou = (s, id, X) => (id === s.a ? s.hranica - X : X - s.hranica);

/** Prvý spoj tvorí les a mráz; stavba oboch krajov číta tieto hodnoty. */
export const LM = SVET.spoje[0];
/** Vzdialenosť od najbližšieho chodníka medzikraja. */
export const chodnikLM = (X, Z) => (X > -70 || X < -160 ? 99 : pathDist(X, Z, LM.chodniky));
/** Ako veľmi je bod v priechode: 1 na chodníku, 0 v kopcoch. */
export const priechod = (X, Z) => smooth(LM.sirka + 13, LM.sirka - 1, chodnikLM(X, Z));
/** Kde sa krajina už rovná do priechodu; vnútro oboch krajov ostáva, aké bolo. */
export const rovno = (X, Z) => priechod(X, Z) * smooth(-87, -101, X) * smooth(-147, -133, X);
export const potokLM = (X, Z) => (X > -112 || X < -140 ? 99 : pathDist(X, Z, [LM.potok]));
/** Podiel mrazu na tvare krajiny: v lese 0, za hranicou 1. */
export const mrazivo = (X) => smooth(-100, -132, X);
/** Prvý sneh: začína pri okraji lesa a na hranici už leží všade. */
export const prvySneh = (X, n) => smooth(-91, -113, X + (n - 0.5) * 15);

const N = { x: 0, z: 0, d: 0 };
/** Najbližší bod na chodníkoch spoja. */
function naChodniku(s, X, Z) {
  let bd = 1e9; for (const p of s.chodniky) for (let i = 0; i < p.length - 1; i++) { const [ax, az] = p[i], [bx, bz] = p[i + 1], dx = bx - ax, dz = bz - az, t = clamp(((X - ax) * dx + (Z - az) * dz) / (dx * dx + dz * dz), 0, 1), x = ax + dx * t, z = az + dz * t, d = Math.hypot(X - x, Z - z); if (d < bd) { bd = d; N.x = x; N.z = z; } }
  N.d = bd; return N;
}
const W = { x: 0, z: 0 }, K = { x: 0, z: 0 };
/** Priechod v okraji kraja pre `CollisionMap`: bod mimo kruhu smie ostať, ak je v medzikraji. Inak sa vráti na bližší z oboch okrajov. */
export function priechodKraja(id) {
  const L = spojeKraja(id); if (!L.length) return null;
  return (p, r, kx, kz) => {
    doSveta(id, p.x, p.z, W); let best = null, bd = Math.hypot(kx - p.x, kz - p.z);
    for (const s of L) { const n = naChodniku(s, W.x, W.z), R = s.sirka - r; if (n.d <= R) return; const u = R / n.d; if (n.d - R < bd) { bd = n.d - R; zoSveta(id, n.x + (W.x - n.x) * u, n.z + (W.z - n.z) * u, K); best = K; } }
    if (best) { p.x = best.x; p.z = best.z; } else { p.x = kx; p.z = kz; }
  };
}
