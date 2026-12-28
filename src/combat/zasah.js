import { angDiff, yawTo } from '../core/math.js';
import { spodok, vrch } from './vyska.js';

/** Kam rana dopadla, rozhoduje o tom, koľko uberie. Zvieratá, drak a chrbtica bez ľudskej postavy majú iba telo. */
export const ZONY = {
  hlava: { od: 0.8, moje: 1.5, boss: 1.35, naMna: 1.25, text: 'Hlava' }, telo: { od: 0.34, moje: 1, boss: 1, naMna: 1 }, nohy: { od: -1, moje: 0.8, boss: 0.8, naMna: 0.8, text: 'Nohy' },
};
export const CHRBAT = 1.25;
const zviera = (c) => c.form || c.def.model === 'vlk' || c.def.model === 'pirri' || c.def.telo === 'zviera';

/** Zóna podľa výšky zásahu vo svete. */
export function zona(c, y) { if (zviera(c)) return 'telo'; const a = spodok(c), k = (y - a) / (vrch(c) - a); return k > ZONY.hlava.od ? 'hlava' : k > ZONY.telo.od ? 'telo' : 'nohy'; }
/** Výška stredu zóny vo svete. */
export function vyskaZony(c, z) { const a = spodok(c), H = vrch(c) - a; return a + H * (zviera(c) ? 0.5 : z === 'hlava' ? 0.9 : z === 'nohy' ? 0.18 : 0.6); }
/** Prišla rana od chrbta? */
export const zozadu = (c, od) => Math.abs(angDiff(c.yaw, yawTo(c.pos, od))) > 2.1;

/** Násobok poškodenia a nápis pre jednu mierenú ranu. */
export function rana(src, dst, y, od) {
  const z = zona(dst, y), Z = ZONY[z], mine = src.team === 'hero'; let k = mine ? (dst.def.boss ? Z.boss : Z.moje) : Z.naMna; const chrbat = mine && !dst.def.boss && zozadu(dst, od); if (chrbat) k *= CHRBAT;
  return { zona: z, k, text: Z.text ?? (chrbat ? 'Od chrbta' : null) };
}
/** Zásah do nôh na chvíľu spomalí. */
export function kuli(dst) { if (!dst.def.boss && !dst.immortal) dst.addBuff('noha', { speed: 0.68 }, 1.6); }

/** Kam mieri nepriateľ: začiatočník do trupu, skúsený občas na hlavu alebo na nohy. */
export function vyberZonu(c, w) { const s = c.mods.skill, r = w.random(); return r < 0.05 + s * 0.2 ? 'hlava' : r < 0.17 + s * 0.28 ? 'nohy' : 'telo'; }
