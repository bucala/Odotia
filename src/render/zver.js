import * as THREE from 'three';
import { sculpt } from './sculpt.js';
import { T, ball, loft } from './rig.js';
import { rng } from '../core/math.js';

/** Trup, krk a nohy štvornožca z jedného kusa: svaly plynule prechádzajú do seba a na kĺboch nie sú švy. Miery sú pred zväčšením zvieraťa. */
export function trunk(bones, slim, hd = 1) {
  const nk = 0.074 * hd ** 0.8, w = 0.35 + slim * 0.65, E = (x, y, z, sx, sy, sz, bone, k) => ({ a: [x, y, z], r: 1, s: [sx, sy, sz], bone, k }), C = (a, b, r, r2, bone, k = 0.03) => ({ a, b, r, r2, bone, k });
  const P = [
    E(0, 0.655, 0.2, 0.118 * slim, 0.158, 0.2, 'chest', 0.08), E(0, 0.64, -0.04, 0.12 * slim, 0.142, 0.24, 'spine', 0.08), E(0, 0.665, -0.3, 0.112 * slim, 0.132, 0.16, 'hips', 0.08),
    C([0, 0.755, 0.2], [0, 0.745, -0.02], 0.045, 0.03, 'chest', 0.08), C([0, 0.66, 0.27], [0, 0.755, 0.39], 0.118, 0.092, 'chest', 0.08), C([0, 0.755, 0.39], [0, 0.868, 0.525], 0.095, nk, 'neck', 0.07), C([0, 0.87, 0.53], [0, 0.862, 0.57], nk * 0.96, nk * 0.82, 'head', 0.05), E(0, 0.575, 0.33, 0.07 * w, 0.085, 0.07, 'chest', 0.07),
  ];
  for (const [k, L] of [[1, 'L'], [-1, 'R']]) {
    const x = 0.1 * k, F = 'legF' + L, G = 'lowF' + L, H = 'legB' + L, J = 'lowB' + L;
    P.push(E(0.078 * k * w, 0.625, 0.235, 0.05, 0.12, 0.085, 'chest', 0.06), C([0.088 * k * w, 0.57, 0.27], [x, 0.4, 0.235], 0.056, 0.035, F, 0.05), C([x, 0.4, 0.235], [x, 0.31, 0.25], 0.036, 0.027, F), E(x, 0.292, 0.256, 0.029, 0.036, 0.031, G), C([x, 0.27, 0.252], [x, 0.09, 0.256], 0.0215, 0.0195, G), E(x, 0.078, 0.258, 0.025, 0.026, 0.028, G));
    P.push(E(0.082 * k * w, 0.6, -0.305, 0.058, 0.135, 0.115, 'hips', 0.06), C([0.092 * k * w, 0.54, -0.275], [x, 0.4, -0.3], 0.072, 0.042, H, 0.05), C([x, 0.42, -0.3], [x, 0.325, -0.375], 0.038, 0.024, H), E(x, 0.312, -0.385, 0.024, 0.036, 0.03, J), C([x, 0.29, -0.38], [x, 0.09, -0.335], 0.023, 0.02, J), E(x, 0.078, -0.33, 0.025, 0.026, 0.028, J));
  }
  return sculpt(P, bones, { cell: 0.0165, k: 0.03, soft: 0.03 });
}
/** Koniec nohy: kopyto rozšírené k zemi, alebo laba s prstami. */
export function feet(paw) {
  const out = []; for (const [L, x, z] of [['lowFL', 1, 0.262], ['lowFR', -1, 0.262], ['lowBL', 1, -0.326], ['lowBR', -1, -0.326]]) {
    if (!paw) { out.push([L, loft([[0, 0.034, 0.041, x * 0.1, z + 0.016], [0.022, 0.032, 0.038, x * 0.1, z + 0.012], [0.056, 0.026, 0.029, x * 0.1, z + 0.002], [0.066, 0.023, 0.025, x * 0.1, z]], 16)]); continue; }
    out.push([L, T(ball(0.034, 0.95, 0.85, 1.25, 14), x * 0.1, 0.034, z + 0.014)]); for (const i of [-1.5, -0.5, 0.5, 1.5]) out.push([L, T(ball(0.0135, 0.85, 0.95, 1.5, 8), x * 0.1 + i * 0.0165, 0.017, z + 0.052 - Math.abs(i) * 0.006)]);
  } return out;
}
/** Hustá hrubá srsť po chrbte a krku: úzke chumáče, ktoré ležia v smere chlpov. Vráti [kosť, tvar]. */
export function pelt(slim = 1, n = 520) {
  const r = rng(8), out = []; for (let i = 0; i < n; i++) {
    const z = 0.5 - (i / n) * 0.98, up = Math.max(0, z - 0.25), a = (r() - 0.5) * (z > 0.2 ? 4.6 : 3.2), R = 0.121 * (z > 0.32 ? 1 : slim), x = Math.sin(a) * R, y = 0.655 + up * 0.8 + Math.cos(a) * (z > 0.32 ? 0.12 : z > 0.05 ? 0.16 : 0.142), len = (z > 0.15 ? 0.13 : 0.085) * (0.7 + r() * 0.6);
    out.push([z > 0.36 ? 'neck' : z > 0.1 ? 'chest' : z > -0.15 ? 'spine' : 'hips', T(new THREE.ConeGeometry(0.0125, len, 3, 1, true).scale(1, 1, 0.55).translate(0, len * 0.36, 0), x, y, z, -1.2 - r() * 0.22, 0, -Math.sin(a) * 0.55 + (r() - 0.5) * 0.3)]);
  } return out;
}
