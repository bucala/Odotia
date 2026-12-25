import * as THREE from 'three';
import { RigBuilder, T, ball, tube } from './rig.js';
import { GOLD } from './gear.js';
import { sculpt } from './sculpt.js';
import { clamp, noise, smooth } from '../core/math.js';

// Chrbtica od špičky chvosta po zátylok: [y, z, polomer do strán, polomer nahor]
const SPINE = [[3.34, -6.1, 0.03, 0.03], [3.3, -5.3, 0.075, 0.08], [3.26, -4.4, 0.13, 0.14], [3.27, -3.5, 0.2, 0.21], [3.34, -2.6, 0.3, 0.31], [3.44, -1.75, 0.44, 0.44], [3.52, -0.95, 0.6, 0.58], [3.54, -0.2, 0.52, 0.55], [3.52, 0.55, 0.7, 0.78], [3.68, 1.2, 0.6, 0.66], [4.05, 1.72, 0.4, 0.45], [4.48, 2.08, 0.31, 0.35], [4.86, 2.4, 0.27, 0.29], [5.05, 2.82, 0.24, 0.24]];
const JOINTS = [['tail5', 0], ['tail4', 1.5], ['tail3', 2.6], ['tail2', 3.6], ['tail1', 4.6], ['hips', 5.5], ['neck1', 9], ['neck2', 10.3], ['neck3', 11.5]];
const curve = new THREE.CatmullRomCurve3(SPINE.map(([y, z]) => new THREE.Vector3(0, y, z))), girth = new THREE.CatmullRomCurve3(SPINE.map(([, , a, b]) => new THREE.Vector3(a, b, 0))), LAST = SPINE.length - 1;
/** Bod na povrchu trupu: t = 0…1 od chvosta po hlavu, a = uhol od brucha (0) cez bok po chrbát (π). */
const frame = (t) => { const p = curve.getPoint(t), d = curve.getTangent(t), g = girth.getPoint(t); return { p, d, up: new THREE.Vector3(0, d.z, -d.y), rx: Math.max(0.02, g.x), ry: Math.max(0.02, g.y) }; };
const onTrunk = (f, a, lift = 0) => { const s = Math.sin(a), c = -Math.cos(a), keel = c < 0 ? 1 + 0.12 * c * c : 1, rx = f.rx + lift, ry = (f.ry + lift) * keel; return [s * rx * (1 - 0.1 * c), f.p.y + f.up.y * c * ry, f.p.z + f.up.z * c * ry]; };
/** Kosti pozdĺž chrbtice s mäkkým prechodom v kĺboch. */
const trunkW = (k) => { let i = 0; while (i < JOINTS.length - 1 && k > JOINTS[i + 1][1]) i++; const [bn, a] = JOINTS[i], nx = JOINTS[i + 1], pv = JOINTS[i - 1], w = 0.55; if (nx && nx[1] - k < w) return [bn, nx[0], 0.5 * (1 - (nx[1] - k) / w)]; if (pv && k - a < w) return [bn, pv[0], 0.5 * (1 - (k - a) / w)]; return [bn, bn, 0]; };

const DEEP = new THREE.Color('#0b1c15'), MID = new THREE.Color('#1b4430'), RIM = new THREE.Color('#86a85a'), BACK = new THREE.Color('#080f0d'), BELLY = new THREE.Color('#9a6a34'), BELLY2 = new THREE.Color('#4e2612');
const SCALE = { rough: 0.36, metal: 0.22, vary: 0.16, surf: 'leather' }, BONE = { rough: 0.42, vary: 0.22, surf: 'wood' }, EMBER = { rough: 0.3, glow: 1.15, vary: 0.25 };
/** Drobné šupiny na končatinách: šesťuholníková mriežka premietnutá na povrch. */
const LIMB = { ...SCALE, colorFn: (c, x, y, z) => { const m = noise(x * 3 + 9, z * 3 + y * 3 + 9), a = Math.sin(x * 46 + z * 30) * Math.sin(y * 46 - z * 34), cell = smooth(-0.35, 0.5, a); c.copy(DEEP).lerp(MID, 0.25 + m * 0.6).lerp(RIM, cell * 0.24).multiplyScalar(0.45 + cell * 0.68); } };
/** Farba podľa poradia vrcholov: geometria si nesie vlastný zoznam farieb. */
const painted = (cols, o) => { let i = 0; return { ...o, colorFn: (c) => c.copy(cols[i++]) }; };

/** Trup, krk a chvost z jedného kusa so skutočne vystupujúcimi šupinami. */
function trunk(b) {
  // riadky šupín sú smerom k chvostu a hlave menšie, preto sa vzorkuje podľa ich počtu, nie podľa dĺžky
  const n = 20, seg = n * 4, sub = 5, T0 = [], pos = [], uv = [], idx = [], cols = [], W = []; let V0 = 0, prev = frame(0); const fine = 1400, acc = [0]; for (let i = 1; i <= fine; i++) { const f = frame(i / fine); V0 += f.p.distanceTo(prev.p) / (0.075 + 0.2 * f.rx); acc.push(V0); prev = f; }
  const rows = Math.round(V0), rings = rows * sub; for (let j = 0, q = 0; j <= rings; j++) { const w = (j / rings) * V0; while (q < fine - 1 && acc[q + 1] < w) q++; T0.push((q + (w - acc[q]) / (acc[q + 1] - acc[q])) / fine); }
  for (let j = 0; j <= rings; j++) {
    const t = clamp(T0[j], 0, 1), f = frame(t), k = t * LAST, r = Math.floor(j / sub), v = (j % sub) / sub, small = smooth(0.05, 0.4, f.rx);
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * Math.PI * 2, side = Math.min(a, Math.PI * 2 - a), under = smooth(0.8, 0.66, side), U = (i / seg) * n + (r % 2) * 0.5, u = U - Math.floor(U) - 0.5;
      // šupina: voľný zaoblený koniec smerom k chvostu, po stranách ryha; brucho má široké platne
      const edge = Math.sqrt(Math.max(0, 1 - (2 * u) ** 2)), sc = smooth(0, 0.35, v / 0.5 - (1 - edge) + 0.12) * smooth(0, 0.7, edge) * (1.05 - v * 0.75), plateV = ((j / sub) * 0.6) % 1, plate = smooth(0, 0.16, plateV) * (1.05 - plateV * 0.55), h = (sc * (1 - under) + plate * 1.1 * under) * (0.012 + 0.055 * small);
      const p = onTrunk(f, a, h - 0.02); pos.push(...p); uv.push(i / seg, t * 6); W.push(trunkW(k));
      const nz = noise(p[0] * 3 + 40, p[2] * 2.2 + p[1] + 40), top = smooth(2.0, 2.8, side), c = new THREE.Color().copy(DEEP).lerp(MID, 0.3 + nz * 0.7).lerp(BACK, top * 0.7).lerp(RIM, smooth(0.6, 1, sc) * 0.42 * (1 - top * 0.45)); c.multiplyScalar(0.3 + 0.85 * smooth(0, 0.6, sc)); const bl = new THREE.Color().copy(BELLY2).lerp(BELLY, plate).multiplyScalar(0.4 + 0.6 * smooth(0.02, 0.3, plate)); cols.push(c.lerp(bl, under));
    }
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, c = a + seg + 1; idx.push(a, c, a + 1, a + 1, c, c + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  let q = 0; b.add(g, () => W[q++], '#fff', painted(cols, SCALE));
  // žeravé škáry medzi platňami hrude a hrdla
  for (let i = 0; i < 17; i++) { const t = 0.585 + i * 0.0235, f = frame(t), w = 0.5 - Math.abs(i - 8) * 0.012; b.add(tube(Array.from({ length: 9 }, (_, j) => onTrunk(f, ((j / 8) - 0.5) * 2 * w, 0.04)), 0.013 + 0.006 * Math.sin(i * 1.7), 14, 5), () => trunkW(t * LAST), '#ff6a1c', EMBER); }
  // chrbtové ostne: stredný hrebeň a dva nižšie rady
  const spike = (t, a, h, w, lean) => { const f = frame(t), o = onTrunk(f, a, -0.03), up = new THREE.Vector3(o[0], o[1] - f.p.y, o[2] - f.p.z).normalize(), d = f.d, P = (k, l) => [o[0] + up.x * h * k - d.x * h * l, o[1] + up.y * h * k - d.y * h * l, o[2] + up.z * h * k - d.z * h * l], g2 = tube([P(-0.1, 0), P(0.35, 0.12 * lean), P(0.72, 0.42 * lean), P(0.92, 0.85 * lean)], w, 12, 8, 0.96), base = o[1]; b.add(g2, () => trunkW(t * LAST), '#241c18', { ...BONE, colorFn: (c, x, y) => c.lerp(new THREE.Color('#d8b070'), smooth(0.25, 1, (y - base) / h) * 0.8) }); };
  for (let i = 0; i < 34; i++) { const t = 0.05 + i * 0.0272, h = 0.16 + 0.42 * Math.exp(-(((t - 0.72) / 0.2) ** 2)) + (i % 2) * 0.04; spike(t, Math.PI, h, 0.028 + h * 0.085, 1); } for (let i = 0; i < 24; i++) { const t = 0.3 + i * 0.027, h = 0.1 + 0.15 * Math.exp(-(((t - 0.7) / 0.18) ** 2)); for (const s2 of [1, -1]) spike(t, Math.PI - s2 * 0.5, h, 0.03, 1.2); }
  // koniec chvosta: kostené ostrie s bočnými hákmi
  b.add(tube([[0, 3.33, -5.7], [0, 3.36, -6.2], [0, 3.44, -6.75], [0, 3.6, -7.15]], 0.075, 18, 10, 0.95).scale(1, 1, 1), 'tail5', '#c8a870', BONE); for (const s2 of [1, -1]) for (const [z, l] of [[-5.75, 0.55], [-6.1, 0.42]]) b.add(tube([[0, 3.34, z], [s2 * l * 0.5, 3.36, z - l * 0.25], [s2 * l * 0.85, 3.42, z - l * 0.8]], 0.05, 12, 7, 0.94), 'tail5', '#b89458', BONE);
}

const H = [0, 5.06, 2.86];
/** Hlava: lebka s nadočnicovými oblúkmi, dlhý ňufák, samostatná čeľusť, rohy a planúce oči. */
function head(b) {
  const at = ([x, y, z]) => [x + H[0], y + H[1], z + H[2]], E = (a, r, s, bone, k, cut) => ({ a: at(a), r, s, bone, k, cut }), C = (a, z, r, r2, bone, k) => ({ a: at(a), b: at(z), r, r2, bone, k }), two = (fn) => [1, -1].flatMap(fn);
  const up = [E([0, 0.05, 0.02], 0.27, [0.95, 0.82, 1.15], 'head'), C([0, 0.02, 0.25], [0, -0.01, 1.02], 0.165, 0.085, 'head'), C([0, 0.16, 0.2], [0, 0.085, 0.98], 0.05, 0.035, 'head', 0.05),
    ...two((s) => [C([s * 0.2, 0.225, 0.08], [s * 0.15, 0.135, 0.52], 0.07, 0.04, 'head', 0.04), C([s * 0.09, -0.03, 0.3], [s * 0.06, -0.05, 1.04], 0.085, 0.055, 'head', 0.05), E([s * 0.185, -0.04, 0.06], 0.15, [0.75, 1, 1.25], 'head', 0.07), E([s * 0.068, 0.065, 1.04], 0.052, [1, 0.9, 1.2], 'head', 0.035), { ...E([s * 0.205, 0.095, 0.37], 0.07, [1, 0.8, 1.2], 'head', 0.03), cut: 1 }, { ...E([s * 0.088, 0.085, 1.095], 0.022, [1, 0.8, 1.5], 'head', 0.015), cut: 1 }, C([s * 0.2, 0.0, 0.42], [s * 0.11, 0.02, 0.78], 0.035, 0.02, 'head', 0.05)])];
  const low = two((s) => [C([s * 0.15, -0.17, 0.0], [s * 0.05, -0.185, 0.96], 0.075, 0.05, 'jaw', 0.05), C([s * 0.05, -0.2, 0.1], [s * 0.02, -0.215, 0.95], 0.08, 0.05, 'jaw', 0.06)]).concat([E([0, -0.2, 0.99], 0.07, [1, 0.85, 1], 'jaw', 0.05)]);
  const paint = { ...SCALE, colorFn: (c, x, y, z) => { const lx = Math.abs(x - H[0]), ly = y - H[1], lz = z - H[2], n = noise(x * 26 + 40, z * 26 + y * 15 + 40), m = noise(x * 5 + 9, z * 4 + y * 3 + 9), cell = smooth(0.3, 0.62, n); c.copy(DEEP).lerp(MID, 0.3 + m * 0.8).lerp(BACK, smooth(0.08, 0.26, ly) * 0.6).lerp(RIM, cell * 0.22).multiplyScalar(0.5 + cell * 0.65); if (ly < -0.17) c.lerp(BELLY, smooth(-0.17, -0.25, ly) * 0.7); const e = Math.hypot(lx - 0.205, ly - 0.095, (lz - 0.37) * 0.8); c.lerp(new THREE.Color('#1a0a06'), smooth(0.13, 0.07, e)); c.lerp(new THREE.Color('#2a120a'), smooth(0.9, 1.1, lz) * 0.4); } };
  b.add(sculpt(up, b.bones, { cell: 0.021, k: 0.09, soft: 0.05 }), null, '#fff', paint); b.add(sculpt(low, b.bones, { cell: 0.021, k: 0.07, soft: 0.05 }), null, '#fff', paint);
  const put = (g, bone, c, o) => b.add(g.translate(...H), bone, c, o);
  // tlama zvnútra, jazyk, žiara v hrdle
  put(T(ball(0.13, 0.95, 0.42, 3.6, 18), 0, -0.085, 0.46), 'head', '#4a0c0a', { rough: 0.35 }); put(T(ball(0.115, 0.95, 0.35, 3.6, 18), 0, -0.145, 0.46), 'jaw', '#3a0808', { rough: 0.35 }); put(tube([[0, -0.13, 0.1], [0, -0.105, 0.45], [0, -0.1, 0.75], [0, -0.12, 0.95]], 0.05, 18, 8, 0.7).scale(1, 1, 1), 'jaw', '#a02a1c', { rough: 0.3 }); put(T(ball(0.1, 1, 0.8, 1.3, 14), 0, -0.1, 0.1), 'head', '#ff7a1c', { glow: 2.4, vary: 0 });
  // oči pod oblúkmi, zvislá zrenica
  for (const s of [1, -1]) {
    put(T(ball(0.052, 0.85, 0.75, 1.1, 20), s * 0.186, 0.098, 0.37), 'head', '#ffb020', { glow: 2.6, vary: 0, colorFn: (c, x, y, z) => { const dz = z - H[2] - 0.385, dy = y - H[1] - 0.098, r = Math.hypot(dz, dy); c.set('#ff8a10').lerp(new THREE.Color('#ffe470'), smooth(0.04, 0.012, r)); if (Math.abs(dz) < 0.0085 * (1 - Math.abs(dy) / 0.05)) c.set('#120400'); } });
    // rohy: hlavný pár dozadu, druhý pár pri líci
    const horn = (pts, r, n) => { const g = tube(pts.map(([x, y, z]) => [s * x, y, z]), r, 46, 14, 0.96), p = g.attributes.position, c0 = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(s * x, y, z))); for (let j = 0; j <= 46; j++) { const q = c0.getPointAt(j / 46), k = 1 + 0.1 * Math.abs(Math.sin((j / 46) * n * Math.PI)) * (1 - j / 60); for (let i = 0; i <= 14; i++) { const m = j * 15 + i; p.setXYZ(m, q.x + (p.getX(m) - q.x) * k, q.y + (p.getY(m) - q.y) * k, q.z + (p.getZ(m) - q.z) * k); } } g.computeVertexNormals(); put(g, 'head', '#d8c094', { ...BONE, colorFn: (c, x, y, z) => c.lerp(new THREE.Color('#1e1612'), 0.85 * smooth(0.15, 1, Math.hypot(x - H[0] - s * pts[0][0], y - H[1] - pts[0][1], z - H[2] - pts[0][2]) / 1.4)) }); };
    horn([[0.13, 0.17, 0.02], [0.24, 0.36, -0.24], [0.36, 0.44, -0.68], [0.38, 0.5, -1.1], [0.27, 0.72, -1.45]], 0.092, 15); horn([[0.2, 0.05, -0.06], [0.36, 0.06, -0.3], [0.47, 0.0, -0.62], [0.46, 0.08, -0.9]], 0.058, 9); horn([[0.18, -0.12, -0.02], [0.3, -0.2, -0.2], [0.36, -0.24, -0.42]], 0.04, 5);
    for (let i = 0; i < 4; i++) put(tube([[s * (0.15 - i * 0.012), 0.22 - i * 0.022, 0.12 + i * 0.11], [s * (0.18 - i * 0.012), 0.29 - i * 0.03, 0.07 + i * 0.11], [s * (0.19 - i * 0.012), 0.33 - i * 0.035, -0.01 + i * 0.11]], 0.026 - i * 0.003, 8, 6, 0.95), 'head', '#c8a870', BONE);
    for (let i = 0; i < 3; i++) put(tube([[s * 0.12, -0.23, 0.1 + i * 0.24], [s * 0.14, -0.31, 0.04 + i * 0.24], [s * 0.14, -0.36, -0.06 + i * 0.24]], 0.026, 8, 6, 0.95), 'jaw', '#b89458', BONE);
    // zuby
    for (let i = 0; i < 9; i++) { const k = i / 8, x = s * (0.145 - k * 0.075), z = 0.28 + k * 0.78, big = i === 7 ? 0.16 : i === 5 ? 0.12 : 0.06 + (i % 2) * 0.022; put(T(new THREE.ConeGeometry(big * 0.16 + 0.006, big, 7), x, -0.075 - big * 0.42, z, Math.PI + 0.12, 0, s * 0.1), 'head', '#f4ead0', { rough: 0.22, vary: 0.08 }); if (i < 8) { const l = i === 6 ? 0.13 : 0.055 + ((i + 1) % 2) * 0.02; put(T(new THREE.ConeGeometry(l * 0.16 + 0.006, l, 7), x * 0.93, -0.135 + l * 0.34, z + 0.05, 0.1, 0, -s * 0.1), 'jaw', '#efe2c4', { rough: 0.22, vary: 0.08 }); } }
    // golier z blán medzi rohmi
    const F = [[0.2, 0.1, -0.05], [0.47, 0.32, -0.5], [0.52, 0.06, -0.72], [0.42, -0.2, -0.55], [0.17, -0.16, -0.02]]; for (let k = 1; k < 4; k++) put(tube([[s * 0.17, 0.02 - k * 0.03, -0.02], [s * F[k][0] * 0.7, F[k][1] * 0.75, F[k][2] * 0.55], [s * F[k][0], F[k][1], F[k][2]]], 0.018, 12, 6, 0.85), 'head', '#2a2018', BONE);
    const pos = [], ix = []; for (let k = 0; k < 4; k++) { const o = pos.length / 3; for (let i = 0; i <= 5; i++) for (let j = 0; j <= 3; j++) { const u = i / 5, v = j / 3, pull = 1 - Math.sin(u * Math.PI) * 0.18; const A = F[k], B2 = F[k + 1]; pos.push(s * (0.16 + ((A[0] + (B2[0] - A[0]) * u) - 0.16) * v * pull), 0.0 + (A[1] + (B2[1] - A[1]) * u) * v * pull, -0.02 + ((A[2] + (B2[2] - A[2]) * u) + 0.02) * v * pull); } for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { const a = o + i * 4 + j, c = a + 4; ix.push(a, c, a + 1, a + 1, c, c + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(ix); g.computeVertexNormals(); put(g, 'head', '#7a1c10', { rough: 0.6, glow: 0.1, vary: 0.3 });
  }
}

/** Krídlo: rameno, predlaktie, štyri prsty a medzi nimi blana s cievami. */
function wing(b, s, L) {
  const w1 = 'wing' + L + '1', w2 = 'wing' + L + '2', bw = (x) => [w1, w2, smooth(2.35, 2.95, Math.abs(x))], V = (x, y, z) => new THREE.Vector3(s * x, y, z), cv = (...p) => new THREE.CatmullRomCurve3(p);
  const S0 = V(0.42, 3.95, 0.82), EL = V(1.45, 4.22, 0.1), WR = V(2.6, 4.42, 1.0), arm = cv(WR, V(2.05, 4.36, 0.5), EL, V(0.9, 4.08, 0.42), S0), tips = [[6.9, 4.05, 0.0], [6.35, 3.95, -2.0], [4.95, 3.85, -3.35], [3.05, 3.8, -3.55]];
  const fing = tips.map(([x, y, z], k) => cv(WR, V(2.6 + (x - 2.6) * 0.33, 4.62 - k * 0.03, 1.0 + (z - 1) * 0.26 + (k ? 0 : 0.28)), V(2.6 + (x - 2.6) * 0.7, 4.45 - k * 0.04, 1.0 + (z - 1) * 0.66 + (k ? 0 : 0.2)), V(x, y, z))), P = (c) => Array.from({ length: 12 }, (_, i) => c.getPoint(i / 11).toArray());
  const skin = LIMB;
  const A = (v) => v.toArray(), am = arm.getPoint(0.8), fm = arm.getPoint(0.3); b.add(sculpt([{ a: [s * 0.36, 3.82, 0.62], r: 0.34, bone: 'hips' }, { a: [s * 0.4, 3.9, 0.78], b: A(am), r: 0.25, r2: 0.2, bone: w1 }, { a: A(am), b: A(EL), r: 0.2, r2: 0.125, bone: w1 }, { a: A(EL), b: A(fm), r: 0.135, r2: 0.155, bone: w1 }, { a: A(fm), b: A(WR), r: 0.15, r2: 0.105, bone: w1 }], b.bones, { cell: 0.036, k: 0.14, soft: 0.1 }), null, '#fff', skin);
  fing.forEach((c, k) => { b.add(tube(P(c), 0.082 - k * 0.006, 34, 9, 0.86), bw, '#fff', skin); for (const u of [0.36, 0.7]) { const q = c.getPoint(u); b.add(T(ball(0.058 - k * 0.004, 1, 0.9, 1, 10), q.x, q.y, q.z), bw, '#fff', skin); } const e = c.getPoint(1), d = c.getTangent(1); b.add(tube([e.toArray(), [e.x + d.x * 0.16, e.y + d.y * 0.16 - 0.02, e.z + d.z * 0.16 - 0.03], [e.x + d.x * 0.26, e.y - 0.12, e.z + d.z * 0.26 - 0.12]], 0.026, 8, 6, 0.95), w2, '#d8c094', BONE); });
  for (const [dx, l] of [[0, 0.5], [0.1, 0.3]]) b.add(tube([[WR.x + s * dx, WR.y, WR.z + 0.05], [WR.x + s * (dx + 0.06), WR.y + l * 0.35, WR.z + l * 0.6], [WR.x + s * (dx + 0.02), WR.y + l * 0.2, WR.z + l]], 0.055, 12, 8, 0.95), w1, '#d8c094', BONE); b.add(tube([[EL.x, EL.y, EL.z], [EL.x, EL.y + 0.1, EL.z - 0.22], [EL.x, EL.y + 0.08, EL.z - 0.42]], 0.05, 10, 7, 0.95), w1, '#c8a870', BONE);
  // blana
  const pos = [], uv = [], ix = [], cols = [], N = 18, M = 16, dark = new THREE.Color('#2a0a0c'), red = new THREE.Color('#8a2214'), amber = new THREE.Color('#d8682a'), body = cv(V(0.45, 3.9, 0.7), V(0.52, 3.72, -0.4), V(0.42, 3.6, -1.6));
  for (let k = 0; k < 4; k++) { const o = pos.length / 3, A = fing[k], B2 = fing[k + 1], end = k === 3;
    for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) {
      const u = i / N, v = j / M, sag = Math.sin(u * Math.PI), a = A.getPoint(v), c = end ? body.getPoint(v) : B2.getPoint(v), q = a.clone().lerp(c, u);
      if (end) { const r = arm.getPoint(u); q.lerp(r, (1 - v) ** 1.6); } const pull = sag * (end ? 0.13 : 0.2) * v ** 1.5, hub = end ? arm.getPoint(u) : WR; q.lerp(hub, pull); q.y -= sag * 0.2 * Math.sin(v * Math.PI * 0.75) + 0.012;
      pos.push(q.x, q.y, q.z); uv.push(u * 2, v * 3); const vein = Math.min(Math.abs(Math.sin(u * Math.PI * 3 + noise(q.x * 1.4 + 20, q.z * 1.4 + 20) * 5)), Math.abs(Math.sin(v * 13 + u * 5 + noise(q.x + 30, q.z * 2 + 20) * 6)) + 0.12), n = noise(q.x * 1.1 + 50, q.z * 1.1 + 50), col = new THREE.Color().copy(dark).lerp(red, 0.25 + n * 0.6).lerp(amber, smooth(0.45, 1, v) * 0.55 * (0.5 + sag * 0.5)); cols.push(col.lerp(dark, smooth(0.2, 0.04, vein) * 0.6));
    } for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = o + i * (M + 1) + j, c = a + M + 1; ix.push(a, c, a + 1, a + 1, c, c + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); b.add(g, bw, '#fff', painted(cols, { rough: 0.55, vary: 0.1, glow: 0.14, surf: 'leather' }));
}

/** Svalnaté nohy so stehnom, predkolením, prstami a zahnutými pazúrmi. */
function legs(b) {
  b.both((s, L) => { for (const [q, z, y, hip] of [['F', 0.68, 3.35, 0.6], ['B', -0.95, 3.4, 0.56]]) {
    const up = 'leg' + q + L, lo = 'low' + q + L, back = q === 'B', K = [s * 0.74, y - 0.62, z + (back ? 0.32 : -0.24)], AN = [s * 0.72, y - 1.18, z + (back ? -0.2 : 0.02)], F = [s * 0.72, y - 1.42, z + (back ? -0.02 : 0.14)], pr = [{ a: [s * hip * 0.86, y, z], r: back ? 0.36 : 0.32, s: [0.8, 1.15, 1.05], bone: 'hips' }, { a: [s * hip, y - 0.12, z], b: K, r: back ? 0.27 : 0.23, r2: 0.13, bone: up }, { a: K, b: AN, r: 0.135, r2: 0.075, bone: lo }, { a: [K[0], K[1] - 0.12, K[2] - (back ? 0.09 : 0.05)], b: AN, r: 0.09, r2: 0.05, bone: lo }, { a: AN, b: F, r: 0.08, r2: 0.09, bone: lo }];
    for (const t of [-1, 0, 1]) pr.push({ a: F, b: [F[0] + t * 0.13, F[1] - 0.05, F[2] + 0.27 - Math.abs(t) * 0.05], r: 0.058, r2: 0.042, bone: lo, k: 0.04 }); pr.push({ a: F, b: [F[0], F[1] - 0.02, F[2] - 0.2], r: 0.05, r2: 0.034, bone: lo, k: 0.04 }); for (const p of pr) if (!p.s) delete p.s;
    b.add(sculpt(pr, b.bones, { cell: 0.036, k: 0.12, soft: 0.07 }), null, '#fff', LIMB);
    for (const t of [-1, 0, 1, 2]) { const r = t === 2, p = r ? [F[0], F[1] - 0.02, F[2] - 0.19] : [F[0] + t * 0.13, F[1] - 0.045, F[2] + 0.26 - Math.abs(t) * 0.05], d = r ? -1 : 1; b.add(tube([p, [p[0] + (r ? 0 : t * 0.03), p[1] + 0.025, p[2] + d * 0.1], [p[0] + (r ? 0 : t * 0.045), p[1] - 0.06, p[2] + d * 0.21]], 0.036, 10, 7, 0.95), lo, '#e4d2a4', BONE); }
    b.add(tube([K, [K[0] + s * 0.05, K[1] + 0.05, K[2] + (back ? 0.14 : -0.16)], [K[0] + s * 0.05, K[1] + 0.16, K[2] + (back ? 0.2 : -0.3)]], 0.042, 10, 7, 0.95), lo, '#c8a870', BONE);
  } });
}

/** Epický drak: rozpätie takmer štrnásť metrov, dĺžka jedenásť. */
export function dragon() {
  const b = new RigBuilder([['root', null, 0, 0, 0], ['hips', 'root', 0, 3.5, 0], ['neck1', 'hips', 0, 3.66, 1.15], ['neck2', 'neck1', 0, 4.12, 1.8], ['neck3', 'neck2', 0, 4.6, 2.18], ['head', 'neck3', ...H], ['jaw', 'head', 0, H[1] - 0.14, H[2] + 0.04],
    ...['L', 'R'].flatMap((L) => { const s = L === 'L' ? 1 : -1; return [['wing' + L + '1', 'hips', s * 0.42, 3.95, 0.8], ['wing' + L + '2', 'wing' + L + '1', s * 2.6, 4.42, 1.0], ['legF' + L, 'hips', s * 0.58, 3.35, 0.68], ['lowF' + L, 'legF' + L, s * 0.74, 2.73, 0.44], ['legB' + L, 'hips', s * 0.54, 3.4, -0.95], ['lowB' + L, 'legB' + L, s * 0.74, 2.78, -0.63]]; }),
    ['tail1', 'hips', 0, 3.44, -1.55], ['tail2', 'tail1', 0, 3.32, -2.4], ['tail3', 'tail2', 0, 3.27, -3.3], ['tail4', 'tail3', 0, 3.27, -4.2], ['tail5', 'tail4', 0, 3.3, -5.2]]);
  trunk(b); head(b); b.both((s, L) => wing(b, s, L)); legs(b);
  // zlatá obruč na krku pripomína, že je to stále Mussuh
  const f = frame(0.83), pts = Array.from({ length: 33 }, (_, i) => onTrunk(f, (i / 32) * Math.PI * 2, 0.05)); b.add(tube(pts, 0.035, 60, 8), () => trunkW(0.83 * LAST), '#d8a840', { ...GOLD, surf: 'engraved' }); const p = onTrunk(f, 0, 0.09); b.add(T(new THREE.OctahedronGeometry(0.085).scale(0.8, 1.4, 0.6), p[0], p[1] - 0.05, p[2] + 0.02, -0.7), () => trunkW(0.83 * LAST), '#38e07a', { rough: 0.05, glow: 0.8, vary: 0 });
  return b.build();
}
