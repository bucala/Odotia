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
/** Cesty Ríše faraóna Laftu: karavánna trasa k oáze, ulice Záharu, pyramída, obelisky a duny. */
export const PUST = [[[-106, 30], [-80, 30], [-56, 38], [-32, 42]], [[-32, 42], [-14, 30], [8, 23], [34, 23], [52, 23]], [[36, 23], [36, 12]], [[36, -6], [36, -18], [42, -30], [44, -44]], [[44, -42], [22, -56], [8, -60]], [[8, -60], [-20, -54], [-50, -50]], [[45, 23], [45, 40], [52, 56], [60, 72]], [[-32, 42], [-44, 6], [-52, -28], [-50, -50]]];
/** Pevné miesta púšte: stred a polomer. Kód kraja, úlohy aj zvuky sa pýtajú sem. */
/** Cesty Gladiotie: z mrazu a od hradu na námestie, hore bránou do pevnosti a k ohniskám za domami. */
export const GLAD = [[[0, 82], [1, 66], [0, 50], [0, 24]], [[82, -6], [66, 4], [44, 14], [18, 24], [0, 24]], [[0, 24], [0, 8], [0, -9], [0, -36]], [[0, 30], [-24, 34], [-46, 28]], [[18, 24], [28, 40], [42, 48]]];
/** Pevnosť Gladiotie: obdĺžnik hradieb a výška skalnej terasy. */
export const PEVNOST = { x: 42, z0: -66, z1: -9, y: 4, kruh: [0, -23, 8.5], dvor: [-28, -48], tron: [0, -59] };
export const RISA = { oaza: [-30, 44, 9], studna: [36, 3, 8], nadvorie: [44, -42, 15], palac: [0, -60], stlpy: [-52, -50, 12], duny: [62, 74, 20], mesto: [8, -18, 64, 40] };
/** Cesty Mesta za púšťou: dva priechody z púšte k bráne, hlavná ulica do paláca, záhrada, dielňa strojov a ohňostrojná veža. */
export const CINA = [[[-30, 72], [-24, 60], [-9, 53], [0, 46]], [[40, 72], [29, 60], [11, 53], [0, 46]], [[0, 46], [0, 30], [0, 6], [0, -16], [0, -40]], [[0, 6], [-22, 6], [-32, 5]], [[0, 6], [22, 6], [40, 4]], [[0, 23], [24, 23], [38, 28]], [[-24, 60], [-56, 44], [-66, 20], [-64, -6]]];
/** Palác: terasa nad mestom, nádvorie s vojskom, trónna sieň a záhrada štyroch období. */
export const PALAC = { x: 34, z0: -67, z1: -15, y: 4, dvor: [0, -28, 9.5], tron: [0, -59], zahrada: [-40, 3], rybnik: [-41, 3, 6.4], stroj: [43, 0], ohnostroj: [43, 29] };
