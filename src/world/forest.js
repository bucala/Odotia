import { angDiff, smooth } from '../core/math.js';

/** Tvar Čarovného lesa: stará kruhová časť a tri výbežky pre divú zver. Bez závislosti od vykresľovania, číta ho aj mapa kraja. */
export const LES_PATHS = [[[-4, 98], [-8, 80], [-16, 66], [-22, 56], [-12, 40], [8, 26], [24, 14]], [[8, 26], [-1, 4], [-12, -12], [-26, -24], [-46, -42]], [[-1, 4], [5, -34], [10, -66], [12, -98]], [[24, 14], [34, 38], [40, 44]], [[5, -34], [38, -36], [70, -34], [84, -18]], [[-34, 50], [-60, 24]], [[24, 14], [44, 40], [62, 64]], [[-60, 24], [-76, 8], [-88, -2]]];
/** Chodník k domu bosorky; od starých chodníkov je oddelený, aby sa nimi nepohol zvyšok lesa. */
export const WITCH_PATH = [[[-8, 80], [4, 84], [14, 80], [20, 76]]];
/** Chodníky vo výbežkoch, z rovnakého dôvodu zvlášť. */
export const WILD_PATHS = [[[84, -18], [104, -30], [126, -46], [137, -70], [112, -92], [84, -64], [70, -34]], [[-60, 24], [-62, 50], [-83, 83]], [[-88, -2], [-91, -28], [-85, -58], [-77, -85]]];
/** Čistinky: [x, z, polomer]. Na prvej sa pasie mustang. */
export const GLADES = { mustang: [127, -46, 18], polovnik: [-83, 83, 11], jelene: [-77, -85, 11] };
/** Domček škriatkov a rovinka okolo neho. */
export const HRBOL = [70, -56], ROVINA = 8.5;
const DEG = Math.PI / 180, LOBES = [[-27, 37, 17, 70], [-132, 28, 12, 40], [135, 29, 12, 45]].map(([a, w, e, d]) => [a * DEG, w * DEG, e * DEG, d]);
export const RIM = 99;
/** Vzdialenosť okraja lesa od stredu v smere daného bodu. */
export function rimAt(x, z) { const a = Math.atan2(z, x); let r = RIM; for (const [c, w, e, d] of LOBES) r += d * smooth(w, w - e, Math.abs(angDiff(c, a))); return r; }
