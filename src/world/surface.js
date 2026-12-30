import { clamp, fbm } from '../core/math.js';
import { LES_PATHS, WILD_PATHS, WITCH_PATH, GLADES } from './forest.js';
import { BOG, CINA, GLAD, PEVNOST, POOLS, RISA, onFarm, pathDist, streetDist } from './paths.js';

const LAKE = [52, 0, 25], WOODS = [...LES_PATHS, ...WITCH_PATH, ...WILD_PATHS];
/** Povrch pod nohami podľa toho, čo je na danom mieste naozaj nakreslené. `o`: {height, areas, home}. */
export function surfaceAt(zone, x, z, { height = 0, areas, home } = {}) {
  if (home) return home.c?.kind === 'kostol' ? 'kamen' : 'drevo';
  switch (zone) {
    case 'mesto': { if (Math.abs(x) >= 62 || Math.abs(z) >= 66) return Math.abs(x) < 4 ? 'kamen' : 'trava'; const d = streetDist(x, z); return d < 0.2 ? 'kamen' : d < 2.6 ? 'hlina' : onFarm(x, z) && (x > -50.6 || z > 51.6) ? 'hlina' : 'trava'; }
    case 'les': return x < -104 ? 'sneh' : height < -0.85 ? 'voda' : height > 6.5 && Math.hypot(x + 46, z + 42) < 55 ? 'sneh' : pathDist(x, z, WOODS) < 1.9 || Math.hypot(x + 22, z - 56) < 9 || Math.hypot(x - GLADES.polovnik[0], z - GLADES.polovnik[1]) < 4 ? 'hlina' : 'trava';
    case 'baziny': return height < -0.45 ? 'voda' : pathDist(x, z, BOG) < 1.6 || Math.hypot(x, z + 36) < 20 ? 'hlina' : height < -0.05 ? 'blato' : 'trava';
    case 'mraz': return 'sneh';
    case 'bezmena': return (Math.abs(x) < 60 && z > -68 && z < 44 && !(x < -26 && z < 17 && z > -14)) ? 'kamen' : pathDist(x, z, CINA) < 2.4 || z > 52 ? 'piesok' : 'trava';
    case 'gladiotia': return (Math.abs(x) < PEVNOST.x && z > PEVNOST.z0 && z < PEVNOST.z1) || pathDist(x, z, GLAD) < 2.4 || Math.hypot(x, z - 30) < 12 ? 'kamen' : fbm(x * 0.05 + 70, z * 0.05 + 70, 3) + clamp((height - 6) / 20, 0, 1) * 0.3 > 0.56 ? 'sneh' : 'trava';
    case 'pust': return Math.hypot(x - RISA.oaza[0], z - RISA.oaza[1]) < RISA.oaza[2] + 4 ? 'trava' : (x > RISA.mesto[0] && x < RISA.mesto[2] && z > RISA.mesto[1] && z < RISA.mesto[3]) || Math.hypot(x - RISA.nadvorie[0], z - RISA.nadvorie[1]) < 15 || Math.hypot(x - RISA.stlpy[0], z - RISA.stlpy[1]) < 11 || (Math.abs(x) < 15 && Math.abs(z + 60) < 9) ? 'kamen' : 'piesok';
    case 'pristav': return height < -0.62 ? 'voda' : z < 3 && z > -36 && (Math.abs(x + 14) < 2 || Math.abs(x - 8) < 2) ? 'drevo' : Math.hypot(x - 38, z + 14) < 12 ? 'kamen' : z < 4 ? 'hlina' : Math.abs(z - 10) < 3 || Math.abs(x) < 3 ? 'kamen' : 'trava';
    case 'ostrov': return height < -0.5 ? 'voda' : Math.hypot(x, z) > 36 ? 'piesok' : 'trava';
    case 'arena': case 'jaskyna': return 'hlina';
    case 'hrad': return areas?.has('zahrady') ? 'trava' : 'kamen';
    case 'svadba': return Math.abs(x) < 3 || Math.hypot(x, z + 13) < 6 ? 'kamen' : 'trava';
    default: return 'kamen';
  }
}
/** Ako blízko je voda: 1 na brehu, 0 ďaleko. */
export function waterNear(zone, x, z) {
  if (zone === 'les') return clamp(1 - (Math.hypot(x - LAKE[0], z - LAKE[1]) - LAKE[2]) / 20, 0, 1);
  if (zone === 'baziny') return clamp(1 - Math.min(...POOLS.map((p) => Math.hypot(x - p[0], z - p[1]) - p[2])) / 9, 0, 1);
  if (zone === 'pristav') return clamp(1 - (z + 4) / 34, 0, 1); if (zone === 'ostrov') return clamp((Math.hypot(x, z) - 26) / 20, 0, 1);
  if (zone === 'mesto') return clamp(1 - Math.hypot(x, z - 4) / 7, 0, 1) * 0.4; return 0;
}
