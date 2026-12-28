import { clamp } from '../core/math.js';

const segDist = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
/** Vzdialenosť bodu od najbližšieho chodníka. */
export const pathDist = (x, z, ps) => { let d = 1e9; for (const p of ps) for (let i = 0; i < p.length - 1; i++) d = Math.min(d, segDist(x, z, p[i], p[i + 1])); return d; };
/** Miesta, ktoré musia ostať voľné od stromov a skál. */
export const points = (def) => [...def.props.map((p) => p.pos), ...(def.taj ?? []).map((p) => p.pos), ...def.portals.filter((p) => p.flag).map((p) => p.pos), ...def.npcs.map((n) => n.pos), ...def.portals.filter((p) => !p.back).map((p) => p.pos), ...Object.values(def.groups).flat().map((g) => [g[1], g[2]]), def.spawn];

/** Chodníky bažín a mrazivého kraja. */
export const BOG = [[[0, 82], [2, 64], [-1, 46], [0, 28], [-2, 8], [0, -14], [0, -46]], [[-1, 46], [-22, 40], [-44, 28], [-54, 6], [-50, -14]], [[0, 28], [22, 34], [45, 38], [56, 14], [47, -6], [36, -24]], [[56, 14], [62, -20]]];
/** Kaluže, do ktorých sa nedá vojsť: [x, z, polomer]. */
export const POOLS = [[-18, 60, 7], [22, 58, 9], [-18, 12, 6], [18, 15, 7], [-22, -10, 9], [26, -4, 7], [-66, 24, 8], [30, 50, 6], [-38, 46, 6], [70, 28, 7], [-66, -20, 8], [66, -2, 5], [-34, -44, 7], [34, -46, 8], [-58, 60, 7], [52, 60, 8]];
export const ICE = [[[0, 82], [0, 60], [-14, 50], [-28, 42]], [[0, 60], [24, 50], [48, 44]], [[0, 60], [4, 34], [2, 10], [-4, -14], [-12, -32], [-12, -46]], [[-4, -14], [24, -26], [52, -34]]];
/** Ulice mesta: dve široké a dve bočné, v strede námestie. Záporná vzdialenosť je dlažba. */
const STREETS = [[[-52, 4], [52, 4]], [[0, -62], [0, 62]], [[-24, 40], [-24, -36]], [[25, 40], [25, -36]]], MAIN = STREETS.slice(0, 2), SIDE = STREETS.slice(2);
export const streetDist = (x, z) => Math.min(pathDist(x, z, MAIN) - 4.2, pathDist(x, z, SIDE) - 2.4, Math.hypot(x, z - 4) - 15.5);
export const onFarm = (x, z) => x > -60 && x < -40.6 && z > 40.6 && z < 63;
