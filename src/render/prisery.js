import * as THREE from 'three';
import { RigBuilder, T, ball, box, loft, tube } from './rig.js';
import { FAUNA } from './fauna.js';
import { sculpt } from './sculpt.js';
import { GOLD, surf } from './gear.js';
import { HUMAN_BONES } from './models.js';
import { noise, rng, smooth } from '../core/math.js';

const E = (a, r, s, bone, k) => ({ a, r, ...(s && { s }), bone, k }), C = (a, z, r, r2, bone, k) => ({ a, b: z, r, r2, bone, k });
const two = (fn) => [1, -1].flatMap((s) => fn(s, s > 0 ? 'L' : 'R')), PANCIER = { rough: 0.24, vary: 0.22, surf: 'leather' };

/** Škorpión: kosti nesú mená ako u štvornožcov, preto vie chodiť aj útočiť rovnako. Klepetá sú na hlave, žihadlo na chvoste. */
function skorpion() {
  const B = [['root', null, 0, 0, 0], ['hips', 'root', 0, 0.34, -0.3], ['spine', 'hips', 0, 0.35, -0.05], ['chest', 'spine', 0, 0.35, 0.15], ['neck', 'chest', 0, 0.35, 0.3], ['head', 'neck', 0, 0.36, 0.38], ['jaw', 'head', 0, 0.32, 0.5], ['legFL', 'chest', 0.2, 0.34, 0.14], ['lowFL', 'legFL', 0.52, 0.5, 0.18], ['legFR', 'chest', -0.2, 0.34, 0.14], ['lowFR', 'legFR', -0.52, 0.5, 0.18], ['legBL', 'hips', 0.2, 0.34, -0.14], ['lowBL', 'legBL', 0.52, 0.5, -0.2], ['legBR', 'hips', -0.2, 0.34, -0.14], ['lowBR', 'legBR', -0.52, 0.5, -0.2], ['tail1', 'hips', 0, 0.42, -0.5], ['tail2', 'tail1', 0, 0.86, -0.78], ['tail3', 'tail2', 0, 1.32, -0.55]];
  const b = new RigBuilder(B), hneda = new THREE.Color('#5a3216'), tmava = new THREE.Color('#1c0e08'), med = new THREE.Color('#c07a2c'), farba = (c, x, y, z) => { c.copy(hneda).lerp(tmava, smooth(0.35, 0.7, noise(x * 9 + 30, z * 9 + y * 7 + 30))); c.lerp(med, smooth(0.3, 0.16, y) * 0.6); };
  // telo z prekrývajúcich sa článkov
  for (let i = 0; i < 8; i++) { const z = 0.3 - i * 0.105, w = Math.sin((i + 1.7) / 9.6 * 3.14) * 0.235 + 0.03; b.add(T(ball(1, w, 0.115 + w * 0.12, 0.092, 26), 0, 0.35 + Math.sin(i / 7 * 3.14) * 0.035, z, -0.12), i < 3 ? 'chest' : i < 5 ? 'spine' : 'hips', '#5a3216', { ...PANCIER, colorFn: farba }); }
  b.add(T(ball(1, 0.19, 0.115, 0.17, 26), 0, 0.36, 0.36), 'head', '#5a3216', { ...PANCIER, colorFn: farba });
  for (const [x, y, z, r] of [[0.03, 0.468, 0.4, 0.017], [0.115, 0.42, 0.475, 0.0125], [0.14, 0.41, 0.45, 0.01]]) for (const s of [1, -1]) b.add(T(ball(r), s * x, y, z), 'head', '#ffb040', { rough: 0.04, glow: 1.1, vary: 0 });
  two((s) => { b.add(tube([[s * 0.04, 0.33, 0.48], [s * 0.052, 0.315, 0.56], [s * 0.022, 0.3, 0.6]], 0.026, 14, 9, 0.7), 'jaw', '#2a140a', PANCIER); return []; });
  const noha = (s, z0, zk, zt, hore, dole) => { const p = [[s * 0.15, 0.32, z0], [s * 0.34, 0.46, z0 + (zk - z0) * 0.5], [s * 0.54, 0.51, zk]], q = [[s * 0.54, 0.51, zk], [s * 0.68, 0.3, zk + (zt - zk) * 0.5], [s * 0.76, 0.02, zt]]; b.add(tube(p, 0.034, 18, 10, 0.2), hore, '#5a3216', { ...PANCIER, colorFn: farba }); b.add(tube(q, 0.028, 18, 9, 0.8), dole, '#5a3216', { ...PANCIER, colorFn: farba }); b.add(T(ball(0.036), ...q[0]), dole, '#2a140a', PANCIER); };
  two((s, L) => { noha(s, 0.2, 0.3, 0.42, 'legF' + L, 'lowF' + L); noha(s, 0.08, 0.1, 0.14, 'legF' + L, 'lowF' + L); noha(s, -0.06, -0.12, -0.18, 'legB' + L, 'lowB' + L); noha(s, -0.2, -0.32, -0.48, 'legB' + L, 'lowB' + L); return []; });
  // ramená a klepetá
  two((s) => { const o = { ...PANCIER, colorFn: farba }; b.add(tube([[s * 0.14, 0.34, 0.42], [s * 0.36, 0.42, 0.52], [s * 0.4, 0.4, 0.74]], 0.05, 26, 12, -0.25), 'head', '#5a3216', o); b.add(T(ball(0.066), s * 0.375, 0.42, 0.54), 'head', '#2a140a', PANCIER); b.add(T(ball(1, 0.09, 0.082, 0.155, 22), s * 0.385, 0.395, 0.84, 0, -s * 0.15), 'head', '#5a3216', o); b.add(tube([[s * 0.42, 0.4, 0.92], [s * 0.455, 0.4, 1.04], [s * 0.4, 0.4, 1.17], [s * 0.335, 0.4, 1.21]], 0.044, 24, 10, 0.9), 'head', '#3a1c0e', PANCIER); b.add(tube([[s * 0.34, 0.38, 0.92], [s * 0.3, 0.38, 1.03], [s * 0.3, 0.385, 1.13]], 0.034, 20, 9, 0.9), 'jaw', '#3a1c0e', PANCIER); return []; });
  // chvost stúpa nad telo a končí žihadlom
  const K = [[0, 0.4, -0.52], [0, 0.52, -0.68], [0, 0.72, -0.78], [0, 0.95, -0.78], [0, 1.15, -0.69], [0, 1.31, -0.54], [0, 1.37, -0.36]]; K.forEach(([x, y, z], i) => { const n = K[i + 1] ?? [0, 1.34, -0.22], a = Math.atan2(n[2] - z, n[1] - y); b.add(T(loft([[-0.09, 0.05, 0.05], [-0.06, 0.082 - i * 0.004, 0.075 - i * 0.004], [0.05, 0.076 - i * 0.004, 0.07 - i * 0.004], [0.09, 0.05, 0.048]], 18), x, y, z, a), i < 2 ? 'tail1' : i < 5 ? 'tail2' : 'tail3', '#5a3216', { ...PANCIER, colorFn: farba }); });
  b.add(T(ball(0.092, 0.9, 0.9, 1.25, 20), 0, 1.33, -0.19), 'tail3', '#7a3a14', PANCIER); b.add(tube([[0, 1.32, -0.09], [0, 1.27, 0.02], [0, 1.14, 0.05]], 0.034, 20, 10, 0.95), 'tail3', '#120806', PANCIER); b.add(T(ball(0.014), 0, 1.135, 0.052), 'tail3', '#b0ff50', { rough: 0.1, glow: 2, vary: 0 });
  return b.build();
}

/** Piesočný kolos: strážna socha z pieskovca. Zrkadlo v hrudi kryjú dve dosky (diel `kryt`), odkryjú sa po údere do zeme. */
function kolos() {
  const b = new RigBuilder(HUMAN_BONES), r = rng(12), kam = new THREE.Color('#c89c62'), tien = new THREE.Color('#8a6238'), K = { rough: 0.92, vary: 0.3, surf: 'cloth' };
  const P = [E([0, 0.98, 0], 0.2, [1.15, 0.85, 0.9], 'hips', 0.05), E([0, 1.14, 0], 0.2, [1.1, 0.95, 0.85], 'spine', 0.05), E([0, 1.35, -0.01], 0.26, [1.42, 0.78, 0.86], 'chest', 0.05), C([0, 1.5, 0], [0, 1.6, 0.01], 0.1, 0.09, 'neck', 0.03), E([0, 1.68, 0.02], 0.115, [0.95, 1.15, 1.02], 'head', 0.03), E([0, 1.6, 0.075], 0.06, [1.05, 0.8, 0.8], 'head', 0.03), E([0, 1.665, 0.128], 0.02, [0.8, 1.5, 0.9], 'head', 0.02),
    ...two((s, L) => [E([s * 0.29, 1.42, 0], 0.15, [1.05, 0.9, 1], 'arm' + L, 0.03), C([s * 0.265, 1.36, 0], [s * 0.245, 1.18, 0], 0.098, 0.088, 'arm' + L, 0.03), C([s * 0.24, 1.14, 0], [s * 0.245, 0.96, 0.01], 0.098, 0.12, 'fore' + L, 0.02), E([s * 0.245, 0.85, 0.02], 0.135, [0.9, 0.95, 1.05], 'hand' + L, 0.02), C([s * 0.115, 0.9, 0], [s * 0.12, 0.55, 0.02], 0.13, 0.115, 'leg' + L, 0.03), C([s * 0.12, 0.47, 0.02], [s * 0.118, 0.14, 0], 0.118, 0.105, 'shin' + L, 0.02), E([s * 0.118, 0.06, 0.05], 0.13, [0.95, 0.52, 1.5], 'foot' + L, 0.02), { ...E([s * 0.043, 1.69, 0.128], 0.024, [1.25, 0.75, 0.8], null, 0.012), cut: 1 }])];
  const g = sculpt(P, b.bones, { cell: 0.0155, k: 0.03, soft: 0.02 }), p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), st = Math.max(0, Math.abs(((y * 7.5) % 1) - 0.5) - 0.44) * 0.16, d = (noise(x * 16 + 30, y * 16 + z * 13 + 30) - 0.5) * 0.022 - st; p.setXYZ(i, x + n.getX(i) * d, y + n.getY(i) * d, z + n.getZ(i) * d); } g.computeVertexNormals();
  b.add(g, null, '#fff', { ...K, colorFn: (c, x, y, z) => { c.copy(kam).lerp(tien, smooth(0.42, 0.72, noise(x * 7 + 9, y * 8 + z * 7 + 9))); if (Math.abs(((y * 7.5) % 1) - 0.5) > 0.465) c.multiplyScalar(0.62); } });
  // kamenná pokrývka hlavy, brada, pás, náramky a znaky
  const pruhy = (c, x, y) => { c.copy(kam); if (Math.sin(y * 150) > 0.1) c.lerp(new THREE.Color('#2a5a8a'), 0.55); else c.lerp(new THREE.Color('#e0b050'), 0.5); };
  b.add(T(ball(0.14, 1, 0.95, 1.1, 36), 0, 1.745, -0.008), 'head', '#fff', { ...K, colorFn: pruhy }); b.add(surf((u, v) => { const a = Math.PI + (u - 0.5) * 4.1, R = 0.135 + v * 0.09; return [-Math.sin(a) * R, 1.755 - v * 0.29, Math.cos(a) * (0.15 + v * 0.045) - 0.008]; }, 48, 18), (x, y) => ['head', 'chest', smooth(1.62, 1.48, y)], '#fff', { ...K, colorFn: pruhy });
  two((s) => { b.add(T(loft([[-0.17, 0.045, 0.028], [0.15, 0.056, 0.03]], 4), s * 0.135, 1.5, 0.15, -0.12, Math.PI / 4), 'chest', '#fff', { ...K, colorFn: pruhy }); b.add(T(ball(0.0225, 1.2, 0.72, 0.6, 14), s * 0.043, 1.69, 0.118), 'head', '#60e8ff', { rough: 0.06, glow: 2.4, vary: 0 }); return []; });
  b.add(T(loft([[-0.09, 0.022, 0.018], [0.05, 0.03, 0.026]], 10), 0, 1.51, 0.125, 0.1), 'head', '#c8963a', { ...K, metal: 0.6, rough: 0.5 }); b.add(tube([[0, 1.79, 0.13], [0, 1.85, 0.155], [0, 1.89, 0.14], [0, 1.915, 0.165]], 0.015, 18, 9, 0.3), 'head', '#e0b050', GOLD);
  const zl = { metal: 0.8, rough: 0.5, vary: 0.35, surf: 'engraved' }; b.add(T(new THREE.CylinderGeometry(0.236, 0.244, 0.075, 34, 1, true).scale(1, 1, 0.8), 0, 1.02, 0), 'hips', '#c8963a', zl); b.add(T(box(0.13, 0.34, 0.03), 0, 0.84, 0.185, -0.04), 'hips', '#2a5a8a', { ...K, surf: 'engraved' }); b.add(T(box(0.15, 0.03, 0.036), 0, 0.665, 0.192, -0.04), 'hips', '#c8963a', zl);
  two((s, L) => { b.add(T(new THREE.CylinderGeometry(0.127, 0.134, 0.075, 26, 1, true), s * 0.244, 0.985, 0.01), 'fore' + L, '#c8963a', zl); b.add(T(new THREE.CylinderGeometry(0.128, 0.128, 0.05, 26, 1, true), s * 0.118, 0.2, 0.004), 'shin' + L, '#c8963a', zl); for (let i = 0; i < 4; i++) b.add(T(box(0.05, 0.085, 0.045), s * 0.255, 0.78, -0.045 + i * 0.045, 0, 0, s * 0.1), 'hand' + L, '#a87c48', K); b.add(T(ball(0.155, 1.1, 0.5, 1.1, 22), s * 0.295, 1.49, 0, 0, 0, -s * 0.3), 'arm' + L, '#c8963a', zl); return []; });
  for (let i = 0; i < 24; i++) { const a = r() * 6.28, y = 0.95 + r() * 0.55; b.add(T(box(0.02 + r() * 0.05, 0.02 + r() * 0.04, 0.03), Math.sin(a) * 0.24, y, Math.cos(a) * 0.17, r(), r(), r()), y > 1.24 ? 'chest' : 'spine', r() > 0.5 ? '#b08850' : '#8a6238', K); }
  // čierne zrkadlo v zlatom ráme
  const Z = 0.232, Y = 1.335; b.add(T(new THREE.CylinderGeometry(0.098, 0.098, 0.02, 40), 0, Y, Z - 0.006, Math.PI / 2), 'chest', '#0a0614', { metal: 0.9, rough: 0.05, vary: 0, surf: 'steel' }); b.add(T(new THREE.TorusGeometry(0.103, 0.014, 10, 44), 0, Y, Z), 'chest', '#e0b050', GOLD); for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.4; b.add(tube([[Math.cos(a) * 0.02, Y + Math.sin(a) * 0.02, Z + 0.006], [Math.cos(a + 0.35) * 0.055, Y + Math.sin(a + 0.35) * 0.055, Z + 0.006], [Math.cos(a) * 0.09, Y + Math.sin(a) * 0.09, Z + 0.006]], 0.0028, 10, 5), 'chest', '#a060ff', { rough: 0.1, glow: 2.6, vary: 0 }); }
  b.part('kryt', (m) => two((s) => { m.add(T(new THREE.CylinderGeometry(0.128, 0.128, 0.045, 24, 1, false, s > 0 ? 0 : Math.PI, Math.PI), s * 0.004, Y, Z + 0.024, Math.PI / 2), 'chest', '#c09458', K); for (let i = 0; i < 3; i++) m.add(T(box(0.07, 0.012, 0.012), s * 0.058, Y - 0.055 + i * 0.055, Z + 0.048, 0, 0, s * 0.35), 'chest', '#2a5a8a', K); return []; }));
  return b.build();
}
export const PRISERY = { tava: () => FAUNA.tava(), halva: () => FAUNA.halva(), skorpion, kolos };
