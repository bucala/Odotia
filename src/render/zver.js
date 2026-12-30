import { sculpt } from './sculpt.js';
import { T, ball, loft } from './rig.js';
import * as THREE from 'three';

const E = (x, y, z, sx, sy, sz, bone, k = 0.03) => ({ a: [x, y, z], r: 1, s: [sx, sy, sz], bone, k }), C = (a, b, r, r2, bone, k = 0.03) => ({ a, b, r, r2, bone, k });
export { C, E };
/** Stavba tela podľa druhu. Trup sú tri elipsoidy [šírka, výška, dĺžka, stred y], krk tri polomery, `lg` hrúbka holení, `arm` sila stehien a pliec. Miery sú pred zväčšením. */
export const BUILD = {
  pes: { chest: [0.1, 0.142, 0.17, 0.65], belly: [0.086, 0.108, 0.24, 0.682], hips: [0.088, 0.112, 0.14, 0.675], neck: [0.118, 0.106, 0.08], back: 0.768, lg: 1.12, arm: 0.95 },
  lev: { chest: [0.142, 0.178, 0.2, 0.638], belly: [0.118, 0.136, 0.26, 0.655], hips: [0.12, 0.14, 0.16, 0.655], neck: [0.15, 0.138, 0.112], back: 0.79, lg: 1.75, arm: 1.45 },
  kon: { chest: [0.122, 0.158, 0.2, 0.65], belly: [0.132, 0.15, 0.25, 0.645], hips: [0.122, 0.142, 0.17, 0.668], neck: [0.128, 0.09, 0.064], back: 0.775, lg: 0.98, arm: 1.1 },
  krava: { chest: [0.15, 0.172, 0.21, 0.64], belly: [0.182, 0.176, 0.28, 0.618], hips: [0.152, 0.142, 0.16, 0.67], neck: [0.13, 0.1, 0.076], back: 0.79, lg: 1.22, arm: 1.12, square: 1 },
  jelen: { chest: [0.096, 0.14, 0.18, 0.655], belly: [0.098, 0.118, 0.24, 0.668], hips: [0.092, 0.118, 0.145, 0.678], neck: [0.098, 0.068, 0.048], back: 0.768, lg: 0.8, arm: 0.88 },
  koza: { chest: [0.108, 0.146, 0.18, 0.645], belly: [0.128, 0.142, 0.24, 0.64], hips: [0.104, 0.122, 0.145, 0.672], neck: [0.102, 0.076, 0.056], back: 0.768, lg: 0.92, arm: 0.9 },
  prasa: { chest: [0.155, 0.165, 0.21, 0.635], belly: [0.178, 0.178, 0.29, 0.622], hips: [0.158, 0.162, 0.18, 0.64], neck: [0.148, 0.128, 0.1], back: 0.782, lg: 1.3, arm: 1.25 },
  diviak: { chest: [0.138, 0.182, 0.2, 0.66], belly: [0.132, 0.155, 0.26, 0.645], hips: [0.112, 0.13, 0.15, 0.645], neck: [0.15, 0.122, 0.092], back: 0.8, lg: 1.15, arm: 1.1 },
  tava: { chest: [0.118, 0.165, 0.2, 0.645], belly: [0.135, 0.15, 0.25, 0.655], hips: [0.108, 0.13, 0.155, 0.672], neck: [0.1, 0.068, 0.05], line: [[0.66, 0.29], [0.7, 0.462], [0.872, 0.53]], back: 0.782, lg: 0.96, arm: 0.92, hump: [0.078, 0.125, 0.135, 0.845, -0.07] },
  zajac: { chest: [0.125, 0.16, 0.18, 0.655], belly: [0.15, 0.175, 0.2, 0.68], hips: [0.17, 0.205, 0.17, 0.685], neck: [0.125, 0.108, 0.092], back: 0.845, lg: 1.5, arm: 1.2, haunch: 1 },
};
/** Stredová čiara krku a jej polomery: hlava sa napája na jej koniec, hriva a obojok sa jej držia. */
export const neckLine = ({ neck: [a, b, c], line: [p, q, r] = KRK }) => [[...p, a], [...q, b], [...r, c]];
const KRK = [[0.665, 0.265], [0.79, 0.415], [0.868, 0.525]];
/** Trup, krk a nohy štvornožca z jedného kusa: svaly plynule prechádzajú do seba a na kĺboch nie sú švy. `paw` je laba, `tail` hrúbka huňatého chvosta. */
export function trunk(bones, kind, { paw, tail = 0 } = {}) {
  const Q = BUILD[kind], { lg, arm } = Q, [N0, N1, N2] = neckLine(Q), e = ([x, y, z, cy], cz, bone, k) => E(0, cy, cz, x, y, z, bone, k);
  const P = [
    e(Q.chest, 0.19, 'chest', 0.08), e(Q.belly, -0.05, 'spine', 0.09), e(Q.hips, -0.3, 'hips', 0.08), E(0, Q.chest[3] - Q.chest[1] * 0.42, 0.33, Q.chest[0] * 0.62, 0.085, 0.07, 'chest', 0.07),
    C([0, Q.back - 0.036, 0.2], [0, Q.back - 0.05, -0.06], 0.04, 0.032, 'chest', 0.07), C([0, Q.back - 0.05, -0.06], [0, Q.back - 0.062, -0.27], 0.032, 0.03, 'hips', 0.07), C([0, Q.back - 0.062, -0.27], [0, Q.back - 0.105, -0.41], 0.03, 0.028, 'hips', 0.08),
    C([0, N0[0], N0[1]], [0, N1[0], N1[1]], N0[2], N1[2], 'chest', 0.08), C([0, N1[0], N1[1]], [0, N2[0], N2[1]], N1[2], N2[2], 'neck', 0.06),
  ];
  if (Q.square) P.push(E(0.095, 0.755, -0.34, 0.035, 0.03, 0.04, 'hips', 0.06), E(-0.095, 0.755, -0.34, 0.035, 0.03, 0.04, 'hips', 0.06), C([0, 0.53, 0.32], [0, 0.7, 0.44], 0.03, 0.03, 'chest', 0.07)); // bedrá a lalok kravy
  if (Q.hump) { const [x, y, z, cy, cz] = Q.hump; P.push(E(0, cy, cz, x, y, z, 'spine', 0.09)); }
  if (tail) P.push(C([0, 0.7, -0.42], [0, 0.66, -0.57], 0.022, 0.03 * tail, 'tail1', 0.03), C([0, 0.66, -0.57], [0, 0.61, -0.75], 0.03 * tail, 0.036 * tail, 'tail2', 0.02), C([0, 0.61, -0.75], [0, 0.585, -0.93], 0.036 * tail, 0.013 * tail, 'tail3', 0.02));
  for (const [k, L] of [[1, 'L'], [-1, 'R']]) {
    const x = 0.1 * k, F = 'legF' + L, G = 'lowF' + L, B = 'legB' + L, J = 'lowB' + L, w = Q.chest[0] / 0.118, h = Q.hips[0] / 0.118;
    // predná noha: plece, predlaktie, zápästie, holeň so šľachou vzadu, spenka
    P.push(E(0.07 * k * w, 0.63, 0.225, 0.045 * arm, 0.115, 0.08, 'chest', 0.06), C([0.082 * k * w, 0.565, 0.262], [x, 0.41, 0.24], 0.054 * arm, 0.033 * lg, F, 0.05), C([x, 0.41, 0.24], [x, 0.315, 0.25], 0.033 * lg, 0.0245 * lg, F, 0.02), E(x, 0.297, 0.257, 0.0235 * lg, 0.032, 0.026 * lg, G, 0.03), C([x, 0.275, 0.254], [x, 0.1, 0.257], 0.0195 * lg, 0.0175 * lg, G, 0.02), C([x, 0.27, 0.24], [x, 0.1, 0.242], 0.011 * lg, 0.012 * lg, G, 0.02), E(x, 0.08, 0.256, 0.0212 * lg, 0.024, 0.025 * lg, G, 0.02));
    // zadná noha: sval stehna, koleno, predkolenie, päta s výbežkom, holeň
    P.push(E(0.074 * k * h, 0.6, -0.3, 0.054 * arm, 0.142, 0.118, 'hips', 0.06), C([0.086 * k * h, 0.53, -0.262], [x, 0.415, -0.285], 0.07 * arm, 0.044 * lg, B, 0.05), C([x, 0.42, -0.295], [x, 0.33, -0.368], 0.041 * lg, 0.0225 * lg, B, 0.03), E(x, 0.312, -0.383, 0.02 * lg, 0.032, 0.025 * lg, J, 0.02), C([x, 0.325, -0.398], [x, 0.36, -0.385], 0.0115 * lg, 0.009 * lg, J, 0.03), C([x, 0.29, -0.38], [x, 0.1, -0.338], 0.0205 * lg, 0.018 * lg, J, 0.02), E(x, 0.08, -0.334, 0.0215 * lg, 0.024, 0.025 * lg, J, 0.02));
    if (Q.haunch) P.push(E(0.115 * k, 0.56, -0.25, 0.075, 0.145, 0.135, 'hips', 0.05));
    for (const [n, z] of [[G, 0.262], [J, -0.326]]) if (paw) P.push(E(x, 0.036, z + 0.012, 0.031 * lg, 0.028, 0.04, n, 0.03)); else P.push(C([x, 0.078, z - 0.004], [x, 0.045, z + 0.01], 0.0185 * lg, 0.0215 * lg, n, 0.02));
  }
  return sculpt(P, bones, { cell: 0.0145, k: 0.03, soft: 0.03 });
}
/** Koniec nohy: kopyto rozšírené k zemi (delené u párnokopytníkov), alebo prsty laby s pazúrmi. */
export function feet(paw, lg = 1, split) {
  const out = []; for (const [L, k, z] of [['lowFL', 1, 0.262], ['lowFR', -1, 0.262], ['lowBL', 1, -0.326], ['lowBR', -1, -0.326]]) {
    const x = k * 0.1; if (paw) { for (const i of [-1.5, -0.5, 0.5, 1.5]) { out.push([L, T(ball(0.0122 * lg, 0.85, 0.95, 1.5, 10), x + i * 0.0155 * lg, 0.017, z + 0.046 - Math.abs(i) * 0.007), 'prst']); out.push([L, T(new THREE.ConeGeometry(0.0038, 0.016, 5).rotateX(1.9), x + i * 0.0158 * lg, 0.012, z + 0.066 - Math.abs(i) * 0.007), 'pazur']); } continue; }
    if (split) { for (const i of [1, -1]) out.push([L, loft([[0, 0.0155 * lg, 0.039 * lg, x + i * 0.0165 * lg, z + 0.02], [0.03, 0.0145 * lg, 0.034 * lg, x + i * 0.0145 * lg, z + 0.013], [0.054, 0.011 * lg, 0.022 * lg, x + i * 0.011 * lg, z + 0.006]], 12), 'kopyto']); continue; }
    out.push([L, loft([[0, 0.034 * lg, 0.041 * lg, x, z + 0.016], [0.022, 0.032 * lg, 0.038 * lg, x, z + 0.012], [0.052, 0.0265 * lg, 0.03 * lg, x, z + 0.004], [0.062, 0.023 * lg, 0.025 * lg, x, z + 0.002]], 18), 'kopyto']);
  } return out;
}
