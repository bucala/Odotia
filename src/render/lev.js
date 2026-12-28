import * as THREE from 'three';
import { T, ball, tube } from './rig.js';
import { animal, fangs, strand } from './fauna.js';
import { clamp, noise, rng, smooth } from '../core/math.js';

export const HADY = 6;
/** Kĺby jedného hada v mierach tela: [x, y, z] od zadku dohora a dozadu, i je poradie vo vejári. */
const telo = (i) => { const k = (i - (HADY - 1) / 2) / 2.5, v = i % 2 ? 1 : 0; return [[k * 0.035, 0.715, -0.4], [k * 0.13, 0.76 + v * 0.06, -0.54], [k * 0.3, 0.86 + v * 0.13, -0.62], [k * 0.43, 1.0 + v * 0.14, -0.56 - (1 - v) * 0.06], [k * 0.5, 1.07 + v * 0.13, -0.44 - (1 - v) * 0.05]]; };
/** Bistuskova levia podoba: tmavočervená srsť, žeravá hriva, zatočené rohy a šesť hadov namiesto chvosta. */
export const lev = () => animal({
  kind: 'lev', skull: 'pes', n: 0.7, w: 1.5, s: 1.68, legs: 0.7, hd: 1.62, pitch: 0.16, paw: 1, fur: '#6a1a16', eye: '#4a1206', iris: '#ffb030', eyeGlow: 2.6, earIn: '#4a1614', nose: '#1a0a0a', lids: '#160606',
  ears: { at: [0.052, 0.924, 0.53], l: 0.05, w: 0.033, r: [-0.1, 0.3, 0.6], cup: 0.8 }, coat: { len: 0.013, ruff: 0.03, belly: 0.016, back: 0.006 }, dens: 330,
  mark: (c, x, y, z, head) => { if (head) { if (z > 0.62 && y < 0.872) c.lerp(new THREE.Color('#b0705a'), 0.45); else if (y > 0.9) c.multiplyScalar(0.82); return; } c.multiplyScalar(0.72 + 0.42 * smooth(0.5, 0.8, y)); if (y < 0.3) c.multiplyScalar(0.55 + y); if (noise(x * 16 + 9, z * 11 + y * 12 + 30) > 0.7) c.multiplyScalar(0.72); },
  extra: (A) => { fangs(A); hriva(A); rohy(A); hady(A); },
});

/** Hriva je veniec prameňov okolo krku a hlavy: pri koreni tmavá, na koncoch žeravá. */
function hriva({ b, M, N, s }) {
  const r = rng(29), hues = ['#6a140c', '#8e2410', '#a8380f', '#3e0a08', '#c8501a'], n = 820;
  for (let i = 0; i < n; i++) {
    const u = 0.12 + r() * 0.92, a = r() * Math.PI * 2, j = u < 0.5 ? 0 : 1, q = clamp(u * 2 - j, 0, 1.1), P = N[j], D = N[j + 1], R = (P[2] + (D[2] - P[2]) * q) * 0.96, up = Math.cos(a), sx = Math.sin(a), cy = P[0] + (D[0] - P[0]) * q, cz = P[1] + (D[1] - P[1]) * q, nyz = Math.atan2(D[0] - P[0], D[1] - P[1]);
    const L = (0.15 + r() * 0.12) * (up < -0.3 ? 1.2 : 1) * (u > 0.78 ? 1.25 : 1), sway = (r() - 0.5) * 0.05, path = (t) => { const o = R + t * L * 0.62, d = t * t * L * (0.35 + 0.5 * Math.abs(sx)); return [sx * o + sway * t, cy + up * o * Math.cos(nyz) - d * 0.6, cz - up * o * Math.sin(nyz) - t * L * 0.75 + d * 0.1]; };
    b.add(M(strand(path, 0.007 + r() * 0.006, [Math.cos(a), -Math.sin(a) * 0.8, 0.2, 0.6])), u < 0.42 ? 'chest' : u < 0.8 ? 'neck' : 'head', hues[i % hues.length], { rough: 0.7, vary: 0.3, surf: 'fur', glow: i % 5 === 4 ? 0.42 : i % 5 === 2 ? 0.16 : 0.03 });
  }
}
/** Baranie rohy: špirála s vrúbkami. */
function rohy({ b, H }) {
  for (const k of [1, -1]) {
    const g = tube(Array.from({ length: 22 }, (_, i) => { const t = i / 21, a = t * 5.2, R = 0.075 * (1 - t * 0.42); return [k * (0.038 + t * 0.07), 0.95 + Math.sin(a + 1.2) * R - 0.052, 0.53 - 0.015 + Math.cos(a + 1.2) * R - 0.03]; }), 0.0225, 90, 14, 0.82), p = g.attributes.position, m = new THREE.Vector3();
    for (let i = 0; i + 14 < p.count; i += 15) { if (((i / 15) | 0) % 4) continue; m.set(0, 0, 0); for (let j = 0; j < 14; j++) m.add(new THREE.Vector3(p.getX(i + j), p.getY(i + j), p.getZ(i + j))); m.multiplyScalar(1 / 14); for (let j = 0; j < 15; j++) p.setXYZ(i + j, m.x + (p.getX(i + j) - m.x) * 1.16, m.y + (p.getY(i + j) - m.y) * 1.16, m.z + (p.getZ(i + j) - m.z) * 1.16); }
    g.computeVertexNormals(); b.add(H(g), 'head', '#2a1c18', { rough: 0.42, vary: 0.4, surf: 'wood' });
  }
}
/** Šesť hadov, každý má tri vlastné kosti, preto sa hýbe zvlášť. */
function hady({ b, M, s }) {
  const c = new THREE.Color(), dark = new THREE.Color('#1c0a0a'), S = (g) => M(g);
  for (let i = 0; i < HADY; i++) {
    const P = telo(i), curve = new THREE.CatmullRomCurve3(P.map((q) => new THREE.Vector3(...q))), pts = curve.getSpacedPoints(24), id = (j) => `had${i}_${j}`, base = i % 2 ? '#a02418' : '#7a3a14'; for (const [j, q] of [[1, 0], [2, 1], [3, 3]]) b.bone(id(j), j === 1 ? 'hips' : id(j - 1), P[q][0] * s, P[q][1] * s, P[q][2] * s);
    const najdi = (x, y, z) => { let d = 1e9, n = 0; for (const [k, q] of pts.entries()) { const e = (q.x * s - x) ** 2 + (q.y * s - y) ** 2 + (q.z * s - z) ** 2; if (e < d) { d = e; n = k; } } return n / 24; };
    const g = tube(P, 0.026, 40, 10, 0.45); b.add(S(g), (x, y, z) => { const t = najdi(x, y, z); return t < 0.45 ? [id(1), id(2), smooth(0.12, 0.42, t)] : [id(2), id(3), smooth(0.5, 0.82, t)]; }, base, { rough: 0.35, vary: 0.2, surf: 'leather', colorFn: (q, x, y, z) => { q.copy(c.set(base)); if (Math.sin(najdi(x, y, z) * 58) > 0.35) q.lerp(dark, 0.72); } });
    const E = pts[24], dir = pts[24].clone().sub(pts[22]).normalize(), turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir), hl = (h, col, o) => b.add(S(h.applyQuaternion(turn).translate(E.x, E.y, E.z)), id(3), col, o);
    hl(ball(0.036, 0.95, 0.62, 1.35, 16).translate(0, 0.004, 0.026), base, { rough: 0.32, vary: 0.25, surf: 'leather' }); hl(ball(0.026, 0.95, 0.34, 1.35, 12).rotateX(0.32).translate(0, -0.021, 0.028), '#c07848', { rough: 0.4, vary: 0.1, surf: 'leather' });
    for (const k of [1, -1]) { hl(ball(0.0062, 1, 1, 1, 8).translate(k * 0.023, 0.017, 0.046), '#d8ff50', { rough: 0.1, glow: 1.8, vary: 0 }); hl(new THREE.ConeGeometry(0.0034, 0.02, 6).rotateX(Math.PI).translate(k * 0.012, -0.014, 0.062), '#f4ead8', { rough: 0.2, vary: 0 }); hl(tube([[0, -0.011, 0.066], [0, -0.013, 0.092], [k * 0.009, -0.008, 0.112]], 0.002, 8, 4), '#d82030', { rough: 0.4, vary: 0 }); }
  }
}
/** Pohyb hadov: každý má vlastnú rýchlosť aj fázu. Pri útoku sa vejár narovná a zasyčí. `malo` je pre slabé zariadenia. */
export function hadyPohyb(r, t, an, malo) {
  const u = an?.name === 'hady' ? an.t / an.dur : -1, q = u < 0 ? 0 : smooth(0, an.windup, u) * smooth(1, 0.75, u), h = u >= an?.windup && u < 0.75 ? 1 : 0; for (let i = 0; i < HADY; i++) {
    const w = 1.1 + ((i * 7) % 5) * 0.23, f = i * 1.9, k = (i - 2.5) / 2.5, p = (r.hady ??= Array.from({ length: HADY }, (_, n) => [1, 2, 3].map((j) => `had${n}_${j}`)))[i];
    set(r, p[0], -0.35 * q + Math.sin(t * w + f) * 0.13, k * 0.25 * q, Math.sin(t * w * 0.8 + f) * 0.17); if (malo && i % 2) { set(r, p[1], 0, 0, 0); continue; } set(r, p[1], -0.4 * q + Math.sin(t * w - 0.9 + f) * 0.24, 0, Math.sin(t * w * 0.9 + f + 1) * 0.26); set(r, p[2], -0.75 * q - 0.35 * h + Math.sin(t * w - 1.8 + f) * 0.3, Math.sin(t * w * 1.3 + f) * 0.35 * (1 - q), 0);
  }
}
const set = (r, n, x, y, z) => { const p = r.pose[n]; p[0] += x; p[1] += y; p[2] += z; };
