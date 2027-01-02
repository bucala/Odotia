import * as THREE from 'three';
import { Tvar, bok, elipsoid, hladko, kuzel, mix, noha, oko, siet, vec, zlej, zlozene, zobak } from './operenie.js';

/** Hydina na Heleninej farme: štyri sliepky a kohút. Každá je jedna kresba s kosťami, pohyb jej dáva `quests/Farm.js` cez `pohyb` a `legs`. */
const SKLAD = new Map(), { abs, max, min, sin, cos, PI } = Math;
let mat = null;
/** Farby sliepok: perie, svetlý lem, tmavé letky a chvost, lesk na krku. */
const SLIEPKY = [['#f3ede0', '#fffaf0', '#dcd2c0', '#f8f2e6'], ['#9a4a22', '#cf7c3c', '#54301f', '#b25a28'], ['#37312f', '#57504c', '#211d1c', '#40393a'], ['#d8a050', '#f0c880', '#9a6a34', '#e4b060']];
const STEHNA = (x, y0, y1, r, z) => [1, -1].map((s) => kuzel([s * x, y0, z], [s * (x - 0.002), y1, z - 0.008], r, r * 0.42));
const DRUH = {
  hen: {
    velkost: 1.22, bedro: 0.17, box: [-0.16, 0.06, -0.24, 0.16, 0.55, 0.2], krk: [[0.33, 0.07], [0.385, 0.086], [0.44, 0.102]], nohy: { x: 0.05, z: 0.004, r: 0.0098, prst: 0.072 }, oko: [[0.474, 0.128], 0.0108], zobak: [[0.46, 0.15], { dlzka: 0.046, sirka: 0.0135, vyska: 0.0125, dole: 0.24 }], hreben: [0.492, 0.116, 1.12], laloky: [0.445, 0.15, 1.3], klon: [0.9, 0.72, -0.5, 0.05],
    telo: () => zlej(0.055, elipsoid([0, 0.245, -0.012], [0.118, 0.118, 0.15], -0.12), elipsoid([0, 0.262, 0.06], [0.104, 0.112, 0.092], -0.3), kuzel([0, 0.315, 0.066], [0, 0.435, 0.1], 0.08, 0.042), elipsoid([0, 0.468, 0.113], [0.037, 0.039, 0.045]), kuzel([0, 0.3, -0.11], [0, 0.385, -0.19], 0.066, 0.022), ...STEHNA(0.052, 0.17, 0.1, 0.05, 0.004)),
    kridlo: { S: [0.312, 0.062], K: [0.262, -0.175], tvar: (s) => zlej(0.03, elipsoid([s * 0.1, 0.275, -0.02], [0.033, 0.06, 0.098], -0.16), kuzel([s * 0.095, 0.27, -0.08], [s * 0.056, 0.272, -0.155], 0.036, 0.014, 0.55)) },
  },
  cock: {
    velkost: 1.5, bedro: 0.2, box: [-0.15, 0.08, -0.23, 0.15, 0.57, 0.2], krk: [[0.34, 0.07], [0.405, 0.088], [0.465, 0.105]], nohy: { x: 0.046, z: 0.004, r: 0.0094, prst: 0.07 }, oko: [[0.498, 0.13], 0.0098], zobak: [[0.485, 0.152], { dlzka: 0.046, sirka: 0.013, vyska: 0.0125, dole: 0.28 }], hreben: [0.511, 0.118, 1.15], laloky: [0.468, 0.15, 1.4], klon: [0.95, 0.78, -0.55, 0.05],
    telo: () => zlej(0.05, elipsoid([0, 0.27, -0.015], [0.1, 0.1, 0.142], -0.24), elipsoid([0, 0.292, 0.06], [0.09, 0.1, 0.085], -0.35), kuzel([0, 0.34, 0.066], [0, 0.462, 0.104], 0.074, 0.038), elipsoid([0, 0.492, 0.115], [0.034, 0.036, 0.043]), kuzel([0, 0.315, -0.1], [0, 0.36, -0.175], 0.056, 0.024), ...STEHNA(0.05, 0.2, 0.118, 0.046, 0.002)),
    kridlo: { S: [0.335, 0.06], K: [0.262, -0.165], tvar: (s) => zlej(0.03, elipsoid([s * 0.086, 0.298, -0.02], [0.031, 0.055, 0.09], -0.28), kuzel([s * 0.08, 0.285, -0.075], [s * 0.045, 0.27, -0.145], 0.034, 0.012, 0.55)) },
  },
};

/** Kosti: 0 trup, 1 až 3 krk, 4 a 5 nohy. */
function vahy(D) { const [A, , C] = D.krk, dy = C[0] - A[0], dz = C[1] - A[1], L = dy * dy + dz * dz; return (p) => { if (p.y < D.bedro + 0.02 && abs(p.z) < 0.09) return [0, p.x > 0 ? 4 : 5, hladko(D.bedro + 0.015, D.bedro - 0.055, p.y) * hladko(0.006, 0.03, abs(p.x))]; const u = min(3, max(0, (((p.y - A[0]) * dy + (p.z - A[1]) * dz) / L * 2 + 0.75) * hladko(-0.07, 0.01, p.z))), i = min(2, Math.floor(u)); return [i, i + 1, u - i]; }; }

/** Spoločná hlava: červená tvár, zobák, oči, zúbkatý hrebeň a laloky. */
function tvar(T, D, f, K) {
  T.vaha = () => [3, 3, 0]; const [[y, z], r] = D.oko; for (const s of [1, -1]) { const x = bok(f, y - 0.002, z + 0.004) ?? 0.03; T.gula([s * (x - 0.006), y - 0.003, z + 0.004], [0.009, 0.0185, 0.0225], '#cf2c24', 12); oko(T, (X, Y, Z) => f(X - 0.0022, Y, Z), s, [y, z], r, { kruh: K.oko, okraj: '#8e1a14' }); T.gula([s * 0.0345, y - 0.021, z - 0.02], [0.0055, 0.0125, 0.0085], K.ucho, 8); } zobak(T, D.zobak[0], { ...D.zobak[1], farba: K.zobak[0], konc: K.zobak[1] });
  const H = new THREE.Shape(), [hy, hz, m] = D.hreben, zuby = [[0.045, 0.022], [0.031, 0.038], [0.011, 0.047], [-0.011, 0.045], [-0.031, 0.034]]; H.moveTo(0.05, -0.014); for (const [x, v] of zuby) { H.lineTo(x + 0.002, v); H.lineTo(x - 0.0035, v * 0.94); H.lineTo(x - 0.0105, v * 0.45 + 0.002); } H.lineTo(-0.047, 0.016); H.lineTo(-0.042, 0.002); H.lineTo(-0.02, -0.014); H.lineTo(0.05, -0.014);
  T.vloz(new THREE.ExtrudeGeometry(H, { depth: 0.004, bevelEnabled: true, bevelThickness: 0.0035, bevelSize: 0.0025, bevelSegments: 1, curveSegments: 1 }).translate(0, 0, -0.002).scale(m, m, 1).rotateY(-PI / 2).translate(0, hy, hz), (v) => mix('#c01c18', '#f04438', hladko(hy, hy + 0.045 * m, v)));
  const [ly, lz, n] = D.laloky; for (const s of [1, -1]) { T.gula([s * 0.0125, ly - 0.012 * n, lz - 0.004], [0.0068, 0.0215 * n, 0.0125 * Math.sqrt(n)], '#d42a22', 10); T.gula([s * 0.018, ly + 0.012, lz - 0.02], [0.0125, 0.014, 0.015], '#cc2a22', 9); }
}
const smer = (D) => (p) => { const k = hladko(-0.02, 0.06, p.z), krk = p.y > D.krk[0][0] - 0.03 ? 1 : 0.55; return vec(p.x * 1.2 * k, -0.25 - k * krk, -1 + k * 0.85); };

function* sliepka(i) {
  const D = DRUH.hen, [A, B, C, L] = SLIEPKY[i], T = new Tvar(5 + i * 13), f = D.telo(), M = siet(f, D.box, 0.0165), V = vahy(D), koza = '#c8281f', licko = (p) => hladko(0.452, 0.462, p.y) * hladko(0.498, 0.488, p.y) * hladko(0.105, 0.116, p.z), farba = (p) => mix(mix(mix(A, L, hladko(0.33, 0.4, p.y) * hladko(-0.03, 0.03, p.z)), C, hladko(0.3, 0.37, p.y) * hladko(-0.1, -0.17, p.z) * 0.6), koza, licko(p));
  T.vaha = V; T.plocha(f, M, farba, 0.5, 0.08); yield;
  yield* T.osyp(f, M.B, smer(D), 0.03, (p) => { if (p.y < 0.115 || licko(p) > 0.1 || (p.y > 0.455 && p.z > 0.115)) return null; const k = hladko(0.34, 0.44, p.y) * hladko(-0.03, 0.03, p.z), c = farba(p), sv = T.r() < 0.5 ? 0.75 : 0.35; return { dlzka: 0.046 - k * 0.016, roztup: 0.029 - k * 0.012, w: 0.0195 - k * 0.0095, zdvih: [0.0006, 0.006 - k * 0.003], n: 2, spic: 0.3, rebro: 0.34, vyska: 0.1, jas: 0.94 + T.r() * 0.12, farba: (t) => mix(mix(c, C, (1 - t) * 0.35), B, hladko(0.35, 1, t) * sv) }; });
  T.vaha = () => [0, 0, 0]; for (const s of [1, -1]) { yield; krytie(T, D, f, s, [[C, mix(C, A, 0.6)], [mix(C, A, 0.5), mix(A, B, 0.45)], [mix(C, A, 0.55), mix(A, B, 0.7)], [mix(C, A, 0.7), mix(A, B, 0.5)]]);
    for (let r = 0; r < 2; r++) for (let k = 5; k >= 0; k--) { const u = k / 5, a = 0.5 + u * 0.78 - r * 0.12, L_ = 0.165 - r * 0.045 - u * 0.012, P = [], N = []; for (let j = 0; j <= 3; j++) { const t = j / 3; P.push(vec(s * (0.007 + (1 - u) * 0.02 + r * 0.008 + t * (0.05 - u * 0.032)), 0.315 + u * 0.05 + sin(a) * L_ * t, -0.145 + u * 0.01 - cos(a) * L_ * t)); N.push(vec(s, 0.15, 0.1).normalize()); } T.pero(P, N, { w: 0.0245, spic: 0.68, farba: (t) => mix(C, r ? mix(A, B, 0.5) : mix(C, A, 0.7), t), jas: 0.94 + T.r() * 0.12 }); } }
  tvar(T, D, f, { oko: '#e8862a', ucho: i ? '#c8382c' : '#f0dcd0', zobak: ['#f0b038', '#f4cc70'] }); nohy(T, D, V, ['#eeb236', '#c8861e', '#8a6a3c'], false); return T.hotovo();
}
function krytie(T, D, f, s, F) {
  const W = D.kridlo, t1 = W.tvar(s), pov = (x, y, z) => min(t1(s * x, y, z), f(x, y, z)), box = s > 0 ? [0.005, 0.18, -0.2, 0.16, 0.38, 0.11] : [-0.16, 0.18, -0.2, -0.005, 0.38, 0.11]; T.plocha(t1, siet(t1, box, 0.019), () => mix(F[2][0], F[1][0], 0.5), 0.5, 0.06); const c = (k) => (_, t) => mix(F[k][0], F[k][1], t);
  zlozene(T, pov, s, { ...W, xs: 0.03, rady: [{ n: 5, a: 0.42, b: [0.016, -0.03], dlzka: 0.16, w: 0.015, zbieha: 0.5, zdvih: 0.003, kusy: 4, spic: 0.6, farba: c(0) }, { n: 6, a: 0.3, b: [0.04, -0.04], dlzka: 0.128, w: 0.0165, zbieha: 0.35, zdvih: 0.007, kusy: 4, spic: 0.55, farba: c(1) }, { n: 6, a: 0.16, b: [0.048, -0.048], dlzka: 0.085, w: 0.018, zbieha: 0.14, zdvih: 0.011, obluk: 0.01, spic: 0.4, farba: c(2) }, { n: 6, a: 0.03, b: [0.05, -0.05], dlzka: 0.07, w: 0.018, zbieha: 0, zdvih: 0.0145, obluk: 0.01, spic: 0.35, farba: c(3) }, { n: 5, a: -0.1, b: [0.04, -0.04], dlzka: 0.062, w: 0.018, zbieha: -0.15, zdvih: 0.0165, obluk: -0.004, spic: 0.35, farba: c(3) }] });
}
function nohy(T, D, V, [farba, tmava, pazur], ostroha) { const N = D.nohy; for (const s of [1, -1]) { T.vaha = () => [s > 0 ? 4 : 5, 4, 0]; noha(T, [s * N.x, D.bedro - 0.07, N.z - 0.01], { r: N.r, prst: N.prst, z1: N.z + 0.006, farba, tmava, pazur, kolko: 8 }); if (ostroha) T.rura([[s * (N.x - 0.004), 0.05, N.z - 0.008, 0.0048], [s * (N.x - 0.007), 0.054, N.z - 0.024, 0.003], [s * (N.x - 0.008), 0.061, N.z - 0.034, 0.0006]], 6, () => pazur); } }

function* kohut() {
  const D = DRUH.cock, T = new Tvar(77), f = D.telo(), M = siet(f, D.box, 0.0155), V = vahy(D), licko = (p) => hladko(0.472, 0.482, p.y) * hladko(0.522, 0.512, p.y) * hladko(0.102, 0.114, p.z), krk = (p) => hladko(0.315, 0.335, p.y + p.z * 0.1) * hladko(-0.035, 0.0, p.z), chrbat = (p) => hladko(0.3, 0.33, p.y);
  const farba = (p) => mix(mix(mix(mix('#163a40', '#1f5458', hladko(0.16, 0.3, p.y)), '#b23a1c', chrbat(p)), mix('#d8581c', '#f4a432', hladko(0.34, 0.46, p.y)), krk(p)), '#cc2a20', licko(p));
  T.vaha = V; T.plocha(f, M, farba, 0.5, 0.1); yield;
  yield* T.osyp(f, M.B, smer(D), 0.027, (p) => {
    if (p.y < 0.135 || licko(p) > 0.1 || (p.y > 0.478 && p.z > 0.115)) return null; const c = farba(p), k = krk(p); // hriva sú dlhé špicaté perá, ktoré dolu prekryjú plecia
    if (k > 0.5) { const h = hladko(0.33, 0.47, p.y), q = T.r(); return { dlzka: 0.074 - h * 0.032, roztup: 0.0165 - h * 0.004, w: 0.0125 - h * 0.005, zdvih: [0.001, 0.0085 - h * 0.005], n: 3, spic: 0.22, rebro: 0.42, vyska: 0.14, jas: 0.93 + q * 0.14, farba: (t) => mix(mix('#c4481a', '#e8962a', h), mix(q > 0.55 ? '#e0601c' : '#f08a24', '#f8b640', h), t) }; }
    if (p.z < -0.07 && p.y > 0.31) return { dlzka: 0.075, roztup: 0.019, w: 0.0115, zdvih: [0.002, 0.01], n: 3, spic: 0.22, rebro: 0.42, jas: 0.92 + T.r() * 0.16, farba: (t) => mix('#c04a1a', '#f0982c', t) };
    return { dlzka: 0.044, w: 0.018, zdvih: [0.0006, 0.005], n: 2, spic: 0.32, rebro: 0.36, vyska: 0.11, jas: 0.9 + T.r() * 0.2, farba: (t) => (chrbat(p) > 0.5 ? mix('#8e2816', '#cc4a22', t) : mix(c, '#2c6e6c', hladko(0.4, 1, t) * 0.7)) };
  });
  T.vaha = () => [0, 0, 0]; for (const s of [1, -1]) { yield; krytie(T, D, f, s, [['#2a2420', '#5a3822'], ['#8a4a22', '#d88a34'], ['#123c42', '#1e7470'], ['#9e2c16', '#dc5426']]); } yield; chvost(T);
  tvar(T, D, f, { oko: '#f09030', ucho: '#e8c8b4', zobak: ['#e0b060', '#f0d49a'] }); nohy(T, D, V, ['#d8b88c', '#a88458', '#6e5840'], true); return T.hotovo();
}
/** Kohútí chvost: vejár krátkych rovných pier a nad ním široké kosáky, ktoré stúpajú a prevísajú dozadu. */
function chvost(T) {
  const obluk = (x, y, z, s, sirsie, L, a0, a1, n, o) => { const P = [], N = [], m = n * 4; let Y = y, Z = z; for (let k = 0; k <= m; k++) { const t = k / m, a = a0 + (a1 - a0) * t ** 1.35; if (k % 4 === 0) { P.push(vec(x + s * sirsie * t ** 1.3, Y, Z)); N.push(vec(s, 0.18, 0.08).normalize()); } Y += sin(a) * L / m; Z -= cos(a) * L / m; } T.pero(P, N, { ...o, jas: 0.9 + T.r() * 0.2 }); };
  for (const s of [1, -1]) {
    for (let k = 0; k < 5; k++) obluk(s * 0.006, 0.335 + k * 0.006, -0.15, s, 0.05 - k * 0.008, 0.15 + k * 0.012, 0.2 + k * 0.17, k * 0.12, 4, { w: 0.02, spic: 0.72, farba: (t) => mix('#0e2226', '#1a4a4e', t) });
    for (let k = 0; k < 7; k++) { const q = k % 3, B = ['#1f8a70', '#1c6a78', '#187a5c'][q]; obluk(s * (0.014 + q * 0.007), 0.36 - q * 0.01, -0.125 - k * 0.004, s, 0.03 + q * 0.024, 0.19 + k * 0.026, 1.2 - q * 0.2, -1.2 + k * 0.04, 7, { w: 0.0205, spic: 0.42, rebro: 0.62, farba: (t) => mix('#0c2c30', B, hladko(0, 0.55, t)) }); }
    for (let k = 0; k < 2; k++) obluk(s * (0.006 + k * 0.006), 0.37, -0.13 - k * 0.008, s, 0.02 + k * 0.016, 0.44 - k * 0.06, 1.42 - k * 0.1, -1.4, 10, { w: 0.0235, spic: 0.45, rebro: 0.62, farba: (t) => mix('#0c2c30', '#239a78', hladko(0, 0.5, t)) });
  }
}

function* kresba(k) { if (!SKLAD.has(k)) SKLAD.set(k, yield* k === 'cock' ? kohut() : sliepka(+k.slice(3))); }
/** Kresby vyrobí po kúskoch, aby sa pri vstupe do mesta hra nezasekla. Zostávajú pre ďalší príchod. */
export function* pripravHydinu() { for (const k of ['hen0', 'hen1', 'hen2', 'hen3', 'cock']) { yield* kresba(k); yield; } }

function postav(k, D) {
  for (const _ of kresba(k)); mat ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.74, side: THREE.DoubleSide }); const g = new THREE.Group(), m = new THREE.SkinnedMesh(SKLAD.get(k), mat), B = [...Array(6)].map(() => new THREE.Bone()), [trup, k1, k2, k3] = B; m.castShadow = m.receiveShadow = true; trup.position.set(0, D.bedro, 0);
  let y = D.bedro, z = 0; const krk = [k1, k2, k3].map((b, i) => { const [Y, Z] = D.krk[i], o = Y - y; b.position.set(0, o, Z - z); y = Y; z = Z; return o; }); trup.add(k1); k1.add(k2); k2.add(k3); g.legs = [B[4], B[5]]; g.legs.forEach((b, i) => b.position.set(i ? -D.nohy.x : D.nohy.x, D.bedro, D.nohy.z)); g.add(trup, ...g.legs, m); g.updateMatrixWorld(true); m.bind(new THREE.Skeleton(B)); m.boundingSphere = new THREE.Sphere(vec(0, 0.3, 0), 0.5); g.head = k3; const [a, b, c, d] = D.klon;
  /** zob a spev sú 0 až 1, klop je ťuknutie zobákom, krok kývanie hlavy pri chôdzi. */
  g.pohyb = (zob, spev, klop, krok) => { trup.rotation.x = zob * a - spev * 0.2; trup.position.y = D.bedro - zob * d; const o = zob * (b + klop * 0.06); k1.rotation.x = o - spev * 0.1 + krok * 0.22; k2.rotation.x = o - spev * 0.12; k3.rotation.x = zob * c - spev * 0.35 - krok * 0.22; k2.position.y = krk[1] + spev * 0.012; k3.position.y = krk[2] + spev * 0.012; };
  g.scale.setScalar(D.velkost); return g;
}
export const makeHen = (i = 0) => postav(`hen${i % SLIEPKY.length}`, DRUH.hen);
export const makeCock = () => postav('cock', DRUH.cock);
