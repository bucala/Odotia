import * as THREE from 'three';
import { RigBuilder, T, ball, tube } from './rig.js';
import { sculpt } from './sculpt.js';
import { clamp, noise, smooth } from '../core/math.js';

const ROCK = { rough: 0.62, vary: 0.2, surf: 'leather' }, HORN = { rough: 0.38, vary: 0.2, surf: 'wood' }, HOT = { rough: 0.3, glow: 1.5, vary: 0.25 };
const COAL = new THREE.Color('#15100f'), ASH = new THREE.Color('#3a2a26'), LAVA = new THREE.Color('#ff5a12'), CORE = new THREE.Color('#ffc248');
const two = (fn) => [1, -1].flatMap((s) => fn(s, s > 0 ? 'L' : 'R'));

/** Tenký pás medzi dvoma krivkami: blana krídla. */
function membrane(a, b, n = 10, m = 5, sag = 0.12) {
  const pos = [], uv = [], idx = []; for (let i = 0; i <= n; i++) { const p = a.getPoint(i / n), q = b.getPoint(i / n); for (let j = 0; j <= m; j++) { const t = j / m, k = Math.sin(t * Math.PI) * sag * (i / n); pos.push(p.x + (q.x - p.x) * t, p.y + (q.y - p.y) * t + k * 0.9, p.z + (q.z - p.z) * t - k * 0.5); uv.push(i / n, t); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const c = i * (m + 1) + j, d = c + m + 1; idx.push(c, d, c + 1, c + 1, d, d + 1, c, c + 1, d, c + 1, d + 1, d); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

/** Ohnivý Ballrok: telo z uhlia popraskaného lávou, býčie rohy, krídla z dymu, planúci meč a bič. */
export function ballrok(HUMAN) {
  const b = new RigBuilder([...HUMAN, ['wingL', 'chest', 0.1, 1.42, -0.16], ['wingR', 'chest', -0.1, 1.42, -0.16], ['tailB', 'hips', 0, 0.94, -0.12]]);
  const E = (a, r, s, bone, k) => ({ a, r, s, bone, k }), C = (a, z, r, r2, bone, k) => ({ a, b: z, r, r2, bone, k });
  const body = [E([0, 0.96, 0], 0.17, [1.02, 0.85, 0.85], 'hips', 0.05), E([0, 1.1, 0.01], 0.165, [1, 0.9, 0.85], 'spine', 0.06), E([0, 1.28, 0.0], 0.235, [1.06, 0.88, 0.8], 'chest', 0.06), E([0, 1.43, -0.05], 0.17, [1.45, 0.7, 0.9], 'chest', 0.06), C([0, 1.48, 0], [0, 1.58, 0.03], 0.105, 0.09, 'neck', 0.05),
    ...two((s, L) => [E([s * 0.095, 1.33, 0.125], 0.105, [1.05, 0.72, 0.6], 'chest', 0.03), E([s * 0.055, 1.14, 0.12], 0.05, [1, 0.7, 0.6], 'spine', 0.02), E([s * 0.055, 1.06, 0.115], 0.045, [1, 0.7, 0.6], 'spine', 0.02), E([s * 0.215, 1.44, 0], 0.115, [1, 0.95, 1], 'arm' + L, 0.05), C([s * 0.215, 1.4, 0], [s * 0.226, 1.19, 0], 0.092, 0.07, 'arm' + L, 0.03), C([s * 0.226, 1.17, 0], [s * 0.234, 0.95, 0.006], 0.082, 0.055, 'fore' + L, 0.03), E([s * 0.236, 0.87, 0.01], 0.058, [0.75, 1.1, 1], 'hand' + L, 0.03),
      ...[-0.035, 0, 0.035].map((z) => C([s * 0.24, 0.84, 0.012 + z], [s * 0.226, 0.765, 0.02 + z * 1.2], 0.02, 0.014, 'hand' + L, 0.012)), C([s * 0.215, 0.88, 0.05], [s * 0.195, 0.81, 0.07], 0.02, 0.014, 'hand' + L, 0.012),
      C([s * 0.1, 0.9, 0.01], [s * 0.115, 0.55, 0.045], 0.125, 0.082, 'leg' + L, 0.05), C([s * 0.115, 0.52, 0.04], [s * 0.11, 0.26, -0.055], 0.088, 0.05, 'shin' + L, 0.04), C([s * 0.11, 0.26, -0.055], [s * 0.108, 0.09, 0.01], 0.05, 0.05, 'shin' + L, 0.03), E([s * 0.108, 0.05, 0.03], 0.07, [0.95, 0.72, 1.35], 'foot' + L, 0.03)])];
  // hlava býka s vysunutou čeľusťou
  const head = [E([0, 1.7, 0.03], 0.1, [1, 0.95, 1.05], 'head', 0.04), C([0, 1.68, 0.09], [0, 1.635, 0.2], 0.066, 0.05, 'head', 0.03), E([0, 1.6, 0.13], 0.055, [0.95, 0.55, 1.35], 'head', 0.02), ...two((s) => [C([s * 0.03, 1.745, 0.115], [s * 0.095, 1.765, 0.07], 0.026, 0.026, 'head', 0.02), E([s * 0.075, 1.655, 0.08], 0.042, [1, 1, 1], 'head', 0.03), E([s * 0.026, 1.64, 0.235], 0.022, [1, 0.8, 0.8], 'head', 0.015), { ...E([s * 0.045, 1.712, 0.128], 0.017, [1.2, 0.7, 1], 'head', 0.012), cut: 1 }])];
  const crackAt = (x, y, z) => { const q = noise(x * 7 + 40, y * 7 + z * 6 + 40) * 0.6 + noise(x * 16 + 9, y * 16 - z * 13 + 60) * 0.4; return Math.abs(q - 0.5) + (y > 1.56 ? 0.022 + 0.05 * smooth(0.06, 0.14, z) : 0); };
  const paint = (c, x, y, z) => { const v = crackAt(x, y, z), n = noise(x * 34 + 40, y * 34 + z * 30 + 40); c.copy(COAL).lerp(ASH, n * 0.8 + smooth(1.3, 1.5, y) * 0.15); if (v < 0.032) c.lerp(LAVA, smooth(0.032, 0.012, v)); if (v < 0.011) c.lerp(CORE, smooth(0.011, 0.003, v)); };
  for (const [prims, cell, soft] of [[body, 0.0125, 0.03], [head, 0.0075, 0.02]]) {
    b.add(sculpt(prims, b.bones, { cell, k: 0.03, soft }), null, '#fff', { ...ROCK, colorFn: paint });
    const g = b.parts.at(-1), p = g.attributes.position, m = g.attributes.aMR; for (let i = 0; i < p.count; i++) { const v = crackAt(p.getX(i), p.getY(i), p.getZ(i)); if (v < 0.032) m.setZ(i, 1.7 * smooth(0.032, 0.01, v)); }
  }
  // oči, tlama a tesáky
  for (const s of [1, -1]) {
    b.add(T(ball(0.019, 1.3, 0.62, 0.8, 14), s * 0.045, 1.712, 0.134), 'head', '#ffb030', { rough: 0.1, glow: 3.2, vary: 0 });
    const horn = (pts, r, n) => { const g = tube(pts.map(([x, y, z]) => [s * x, y, z]), r, 40, 12, 0.95), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + Math.sin((i / 13 | 0) * n) * 0.014; p.setX(i, p.getX(i) * k); } g.computeVertexNormals(); b.add(g, 'head', '#2a1c16', { ...HORN, colorFn: (c, x, y) => { c.lerp(new THREE.Color('#c8a070'), smooth(1.72, 2.05, y) * 0.75); } }); };
    horn([[0.075, 1.76, 0.03], [0.17, 1.79, 0.02], [0.27, 1.82, 0.06], [0.31, 1.95, 0.13], [0.26, 2.08, 0.2]], 0.043, 2.1); horn([[0.05, 1.79, 0.0], [0.09, 1.88, -0.06], [0.12, 1.98, -0.15], [0.11, 2.1, -0.2]], 0.024, 2.4); horn([[0.085, 1.65, 0.05], [0.14, 1.62, 0.09], [0.15, 1.56, 0.17]], 0.018, 2);
    b.add(tube([[s * 0.036, 1.612, 0.195], [s * 0.044, 1.635, 0.222], [s * 0.043, 1.672, 0.226]], 0.0085, 10, 7, 0.92), 'head', '#e8d8b8', HORN);
    for (let i = 0; i < 4; i++) b.add(T(new THREE.ConeGeometry(0.0055, 0.024, 6).rotateX(Math.PI), s * (0.012 + i * 0.012), 1.622, 0.225 - i * 0.018), 'head', '#e8d8b8', HORN);
    // pazúry a kopytá
    const L = s > 0 ? 'L' : 'R'; for (const z of [-0.042, 0, 0.042]) b.add(tube([[s * 0.226, 0.77, 0.02 + z], [s * 0.216, 0.735, 0.028 + z], [s * 0.198, 0.715, 0.034 + z]], 0.0125, 8, 7, 0.95), 'hand' + L, '#1c1210', HORN); b.add(T(ball(0.07, 1.02, 0.5, 1.35, 16), s * 0.108, 0.034, 0.045), 'foot' + L, '#0e0a0a', { rough: 0.3 });
    // ostne na ramenách a lakťoch
    for (const [x, y, z, h, a] of [[0.2, 1.53, 0, 0.15, -0.3], [0.265, 1.5, 0.02, 0.12, -0.75], [0.24, 1.52, -0.07, 0.13, -0.5], [0.15, 1.53, -0.09, 0.12, -0.15]]) b.add(T(new THREE.ConeGeometry(0.024, h, 8).translate(0, h / 2 - 0.02, 0), s * x, y, z, z * 3, 0, s * a), 'arm' + L, '#241814', HORN);
    b.add(tube([[s * 0.232, 1.16, -0.06], [s * 0.236, 1.2, -0.13], [s * 0.238, 1.27, -0.18]], 0.022, 8, 8, 0.95), 'fore' + L, '#241814', HORN);
    // krídla: rameno, štyri prsty a natrhnutá blana so žeravým okrajom
    const W = 'wing' + L, V = (x, y, z) => new THREE.Vector3(s * x, y, z), root = V(0.1, 1.42, -0.16), wrist = V(0.62, 1.98, -0.42), tips = [V(1.55, 2.28, -0.62), V(1.62, 1.62, -0.72), V(1.32, 1.02, -0.7), V(0.86, 0.66, -0.56), V(0.2, 0.86, -0.2)];
    b.add(tube([root.toArray(), [s * 0.36, 1.62, -0.36], wrist.toArray()], 0.05, 18, 9, 0.45), W, '#1c1412', ROCK); b.add(tube([wrist.toArray(), [s * 0.6, 2.12, -0.4], [s * 0.54, 2.22, -0.3]], 0.026, 10, 7, 0.95), W, '#c8a070', HORN);
    const bow = (t, k) => new THREE.CatmullRomCurve3([wrist, wrist.clone().lerp(t, 0.5).add(V(0.05, 0.12 - k * 0.02, -0.06)), t]), rods = tips.slice(0, 4).map((t, i) => bow(t, i)); rods.push(new THREE.CatmullRomCurve3([wrist, wrist.clone().lerp(tips[4], 0.55).add(V(0.04, -0.1, -0.05)), tips[4]]));
    rods.slice(0, 4).forEach((r) => b.add(tube(r.getPoints(8).map((q) => q.toArray()), 0.02, 18, 6, 0.8), W, '#1c1412', ROCK));
    const skin = (c, x, y, z) => { const v = Math.abs(noise(x * 5 + 40, y * 5 + z * 3 + 40) - 0.5), r = Math.hypot(Math.abs(x) - 0.62, y - 1.98); c.set('#1a0f0e').lerp(new THREE.Color('#5a1c10'), clamp(r * 0.7, 0, 1)); if (v < 0.035) c.lerp(LAVA, smooth(0.035, 0.005, v) * 0.8); };
    for (let i = 0; i < 4; i++) { b.add(membrane(rods[i], rods[i + 1], 22, 12, 0.16), W, '#fff', { rough: 0.7, vary: 0.25, surf: 'leather', colorFn: skin }); const g = b.parts.at(-1), p = g.attributes.position, m = g.attributes.aMR, u = g.attributes.uv; for (let j = 0; j < p.count; j++) { const v = Math.abs(noise(p.getX(j) * 5 + 40, p.getY(j) * 5 + p.getZ(j) * 3 + 40) - 0.5), edge = smooth(0.8, 1, u.getX(j)); m.setZ(j, Math.max(edge * 1.1, 1.1 * smooth(0.035, 0.01, v))); if (edge > 0) { const c = g.attributes.color, k = edge; c.setXYZ(j, c.getX(j) + LAVA.r * k, c.getY(j) + LAVA.g * k, c.getZ(j) + LAVA.b * k); } } }
  }
  for (let i = 0; i < 9; i++) { const y = 1.62 - i * 0.075, z = -0.1 - Math.sin((i / 8) * 2.6) * 0.1; b.add(T(new THREE.ConeGeometry(0.03, 0.17 - Math.abs(i - 3) * 0.014, 7).translate(0, 0.05, 0), 0, y, z, -1.25), y > 1.5 ? 'neck' : y > 1.2 ? 'chest' : y > 1.02 ? 'spine' : 'hips', '#241814', HORN); }
  b.add(tube([[0, 0.95, -0.12], [0, 0.72, -0.34], [0, 0.42, -0.5], [0, 0.22, -0.72], [0, 0.3, -0.98]], 0.062, 34, 10, 0.86), 'tailB', '#1a1210', ROCK); b.add(T(new THREE.ConeGeometry(0.06, 0.2, 4).rotateX(-1.15), 0, 0.35, -1.06), 'tailB', '#ff6a18', HOT);
  // planúci meč a ohnivý bič
  const sh = new THREE.Shape(); sh.moveTo(-0.028, 0.08); sh.lineTo(-0.062, 0.55); sh.lineTo(-0.036, 0.62); sh.lineTo(-0.06, 1.05); sh.lineTo(0.005, 1.42); sh.lineTo(0.056, 0.95); sh.lineTo(0.03, 0.88); sh.lineTo(0.058, 0.4); sh.lineTo(0.028, 0.08);
  const at = (g) => g.rotateX(Math.PI / 2).translate(-0.212, 0.832, 0.004); b.add(at(new THREE.ExtrudeGeometry(sh, { depth: 0.012, bevelSize: 0.012, bevelThickness: 0.014, bevelSegments: 1, steps: 1 }).translate(0, 0, -0.006)), 'weapon', '#ff6a14', { ...HOT, glow: 1.6, colorFn: (c, x, y, z) => { c.lerp(CORE, smooth(0.5, 0.1, Math.abs(x + 0.212) * 14) * 0.8); } });
  b.add(at(new THREE.CylinderGeometry(0.018, 0.02, 0.32, 10).translate(0, -0.04, 0)), 'weapon', '#1a100e', ROCK); b.add(at(new THREE.CylinderGeometry(0.014, 0.014, 0.3, 8).rotateZ(Math.PI / 2).translate(0, 0.09, 0)), 'weapon', '#2a1a14', HORN); for (const s of [1, -1]) b.add(at(new THREE.ConeGeometry(0.02, 0.09, 7).rotateZ(-s * 0.9).translate(s * 0.16, 0.115, 0)), 'weapon', '#2a1a14', HORN);
  b.add(tube([[0.212, 0.832, -0.08], [0.212, 0.84, 0.14], [0.26, 0.7, 0.42], [0.4, 0.36, 0.52], [0.62, 0.08, 0.3], [0.56, 0.05, -0.12], [0.3, 0.05, -0.32], [0.02, 0.06, -0.52]], 0.02, 70, 7, 0.75), 'rod', '#ff7a1c', HOT);
  return b.build();
}
