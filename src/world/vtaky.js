import * as THREE from 'three';
import { Tvar, elipsoid, hladko, kuzel, mix, noha, oko, roztiahnute, siet, vec, zlej, zlozene, zobak } from './operenie.js';

/** Podoby lietajúcich vtákov. Tvar je spoločný pre druh, odroda mení iba farby. Kresby sa vyrobia raz a všetky vtáky rovnakej odrody ich majú spoločné. */
const SKLAD = new Map(), { abs, max, min, sin } = Math;
let KOZA = null, PERIE = null;

const SPEVAVEC = {
  velkost: 0.62, zob: 0.72, tien: false, bedro: 0.075, krk: [0.2, 0.262], hlava: [0, 0.2, 0.05], box: [-0.12, 0.02, -0.19, 0.12, 0.33, 0.17], oko: [[0.25, 0.108], 0.0148], zobak: [[0.236, 0.138], { dlzka: 0.046, sirka: 0.0155, vyska: 0.0145, dole: 0.12 }],
  telo: () => zlej(0.045, elipsoid([0, 0.137, -0.012], [0.087, 0.09, 0.124], -0.32), elipsoid([0, 0.155, 0.042], [0.083, 0.088, 0.078]), elipsoid([0, 0.24, 0.068], [0.069, 0.066, 0.073]), kuzel([0, 0.125, -0.09], [0, 0.118, -0.155], 0.04, 0.016)),
  nohy: { x: 0.03, z: 0.005, r: 0.0058, prst: 0.042 }, chvost: { y: 0.122, z: -0.12, dlzka: 0.175, n: 5, rozptyl: 0.15, w: 0.0165, sklon: -0.16 },
  kridlo: { S: [0.198, 0.045], K: [0.118, -0.165], tvar: (s) => zlej(0.03, elipsoid([s * 0.073, 0.168, -0.01], [0.026, 0.05, 0.068], -0.36), kuzel([s * 0.066, 0.155, -0.05], [s * 0.03, 0.12, -0.15], 0.032, 0.01, 0.55)) }, let: { dlzka: 0.3, sirka: 0.17 }, perie: { dlzka: 0.03, w: 0.0125, roztup: 0.021 },
};
const DRUH = {
  song: SPEVAVEC,
  crow: {
    velkost: 1.25, zob: 0.42, tien: true, bedro: 0.085, krk: [0.235, 0.3], hlava: [0, 0.225, 0.095], box: [-0.11, 0.03, -0.22, 0.11, 0.34, 0.22], oko: [[0.268, 0.146], 0.0092], zobak: [[0.253, 0.178], { dlzka: 0.092, sirka: 0.0175, vyska: 0.0225, dole: 0.2 }],
    telo: () => zlej(0.04, elipsoid([0, 0.152, -0.02], [0.074, 0.078, 0.145], -0.4), elipsoid([0, 0.178, 0.062], [0.067, 0.074, 0.072], -0.5), kuzel([0, 0.19, 0.075], [0, 0.245, 0.125], 0.062, 0.047), elipsoid([0, 0.257, 0.14], [0.046, 0.045, 0.058], -0.05), kuzel([0, 0.115, -0.13], [0, 0.1, -0.19], 0.038, 0.016), kuzel([0.033, 0.11, 0], [0.033, 0.068, 0.012], 0.026, 0.012), kuzel([-0.033, 0.11, 0], [-0.033, 0.068, 0.012], 0.026, 0.012)),
    nohy: { x: 0.033, z: 0.008, r: 0.0068, prst: 0.052 }, chvost: { y: 0.11, z: -0.15, dlzka: 0.17, n: 7, rozptyl: 0.16, w: 0.018, sklon: -0.3 },
    kridlo: { S: [0.212, 0.062], K: [0.088, -0.235], tvar: (s) => zlej(0.03, elipsoid([s * 0.062, 0.175, -0.005], [0.026, 0.052, 0.082], -0.42), kuzel([s * 0.055, 0.155, -0.06], [s * 0.022, 0.1, -0.21], 0.036, 0.01, 0.5)) }, let: { dlzka: 0.44, sirka: 0.19 }, perie: { dlzka: 0.036, w: 0.0135, roztup: 0.022 },
  },
  pigeon: {
    velkost: 0.85, zob: 0.74, tien: true, bedro: 0.08, krk: [0.25, 0.315], hlava: [0, 0.245, 0.068], box: [-0.12, 0.02, -0.21, 0.12, 0.36, 0.18], oko: [[0.303, 0.108], 0.0112], zobak: [[0.288, 0.136], { dlzka: 0.04, sirka: 0.0105, vyska: 0.0095, dole: 0.24 }],
    telo: () => zlej(0.045, elipsoid([0, 0.142, -0.015], [0.085, 0.084, 0.138], -0.34), elipsoid([0, 0.165, 0.055], [0.08, 0.088, 0.078], -0.3), kuzel([0, 0.2, 0.065], [0, 0.27, 0.085], 0.064, 0.041), elipsoid([0, 0.293, 0.098], [0.043, 0.043, 0.051]), kuzel([0, 0.118, -0.12], [0, 0.105, -0.18], 0.04, 0.016)),
    nohy: { x: 0.034, z: 0.008, r: 0.0072, prst: 0.046 }, chvost: { y: 0.112, z: -0.14, dlzka: 0.155, n: 7, rozptyl: 0.15, w: 0.0185, sklon: -0.2 },
    kridlo: { S: [0.215, 0.055], K: [0.098, -0.215], tvar: (s) => zlej(0.03, elipsoid([s * 0.071, 0.165, -0.012], [0.027, 0.057, 0.082], -0.42), kuzel([s * 0.062, 0.15, -0.06], [s * 0.025, 0.105, -0.195], 0.037, 0.01, 0.52)) }, let: { dlzka: 0.34, sirka: 0.18 }, perie: { dlzka: 0.03, w: 0.0125, roztup: 0.021 },
  },
};

/** Maska spevavca: hranica medzi chrbtom a bruchom klesá dozadu. */
const spodok = (p, o = 0) => hladko(0.009, -0.009, p.y - 0.163 - o - p.z * 0.43);
const jednoduchy = (hore, dole, K, o = {}) => ({ farba: (p) => mix(hore, dole, spodok(p, o.posun ?? 0)), kridlo: K, zobak: o.zobak ?? ['#3b4250', '#23262e'], nohy: o.nohy ?? ['#45444a', '#2e2d33'], chvost: o.chvost ?? [K.letka[0], K.letka[1]] });
/** Farby krídla: plece, krytie, letky [koreň, špička] a svetlý lem. */
const K = (plece, kryt, letka, lem = null, paska = null) => ({ plece, kryt, letka, lem, paska });
const ODRODY = {
  song: [
    jednoduchy('#3f8be2', '#f0dfb8', K('#3c82dc', '#3475cf', ['#2c62b4', '#3f86dc']), { chvost: ['#2a5aa6', '#4590ea'] }),
    { // vrabec: čiapka, tvár s čiernou škvrnou a fľakaté bruško
      farba: (p, r) => { const x = abs(p.x), h = p.z > 0.0 && p.y > 0.188, tvar = mix('#8c6a48', '#dccaa4', spodok(p, -0.012)); let c = tvar; if (h) { c = mix('#eadcc0', '#9a5a30', hladko(0.264, 0.272, p.y + (0.075 - p.z) * 0.16)); const pruh = hladko(0.014, 0.007, abs(p.y - 0.25 + (p.z - 0.108) * -0.1)) * hladko(0.03, 0.05, x); c = mix(c, '#4a2c1c', pruh); c = mix(c, '#3a2a22', hladko(0.019, 0.013, Math.hypot(p.y - 0.216, p.z - 0.072)) * hladko(0.04, 0.05, x)); c = mix(c, '#2a211d', hladko(0.032, 0.024, x) * hladko(0.226, 0.218, p.y) * hladko(0.07, 0.085, p.z)); if (p.z < 0.04) c = mix(c, '#9a6a42', hladko(0.05, 0.028, p.z) * 0.9); } else if (p.y < 0.19 && p.z > 0.03) c = mix(c, '#2a211d', hladko(0.03, 0.02, x) * hladko(0.168, 0.185, p.y)); return c; },
      skvrny: '#a07e58', kridlo: K('#8f5228', '#6e4226', ['#4c3222', '#7e5232'], '#e0c090', '#f0e0c0'), zobak: ['#6e6b70', '#4a484e'], nohy: ['#a8746c', '#7e5450'], chvost: ['#4c3222', '#8a5c38'], pruhy: true,
    },
    { farba: (p) => { const hrud = hladko(0.012, -0.012, p.y - 0.262 + max(0, 0.105 - p.z) * 0.55 + abs(p.x) * 0.1) * hladko(0.005, 0.03, p.z - max(0, 0.19 - p.y) * 0.55) * hladko(0.105, 0.125, p.y); return mix(mix('#94703e', '#d6d2cc', spodok(p)), '#f4602c', hrud); }, kridlo: K('#8e6836', '#80602f', ['#5e4524', '#94703c']), zobak: ['#4a4650', '#2c2a32'], nohy: ['#4a4448', '#322e32'], chvost: ['#5e4524', '#94703c'] },
    jednoduchy('#4cc6c6', '#86dcd2', K('#40bcc0', '#35a8b0', ['#2a8c9a', '#3fb4bc'], null, '#f0c040'), { zobak: ['#f4bc38', '#e09a20'], nohy: ['#e8a838', '#b87c22'], chvost: ['#2a8c9a', '#4cc4cc'] }),
    jednoduchy('#6fae3a', '#ece48a', K('#64a234', '#548c2c', ['#3e6c22', '#78b040'], '#dce070'), { zobak: ['#8a7a58', '#5e523c'] }),
    jednoduchy('#e8b228', '#f6e08a', K('#3c342c', '#302a24', ['#221e1a', '#4a4036'], '#f0e0b0'), { chvost: ['#221e1a', '#4a4036'], zobak: ['#c88a5c', '#a06a44'] }),
    jednoduchy('#8e58c8', '#e6c4e8', K('#8450bc', '#7244a6', ['#563282', '#9462ca']), { chvost: ['#563282', '#9a68d0'] }),
  ],
  crow: [{ farba: (p, r) => mix('#3b4458', '#262b39', hladko(0.17, 0.09, p.y) * 0.8), kridlo: K('#3a4459', '#313a4d', ['#1c212d', '#434f69']), zobak: ['#4a4c56', '#2e3038'], nohy: ['#34343d', '#22222a'], chvost: ['#1b1f2a', '#39435a'] }],
  pigeon: [['#a2adbe', '#bcc4d0', '#66788e', '#4a5364', '#39404f'], ['#7e8a9e', '#98a4b6', '#4c5a70', '#3c4556', '#2b313e'], ['#efede8', '#f6f4ef', '#e6e3dc', '#d6d2ca', '#c2bdb4'], ['#5c6678', '#6c778a', '#3c4658', '#2e3544', '#20252f']].map(([telo, plece, hlava, letka, paska], i) => ({
    farba: (p) => { const u = (p.y - 0.165) + (p.z - 0.06) * 0.35, k = hladko(-0.02, 0.01, p.z); let c = mix(telo, hlava, hladko(0.09, 0.118, u)); const lesk = i === 2 ? 0.25 : 0.95; c = mix(c, '#3aa886', hladko(0.05, 0.068, u) * hladko(0.118, 0.096, u) * k * lesk); return mix(c, '#a662a8', hladko(0.012, 0.03, u) * hladko(0.066, 0.05, u) * k * lesk * 0.85); },
    kridlo: K(plece, plece, [letka, letka], null, paska), zobak: ['#4a4852', '#2e2c34'], nohy: ['#e0685e', '#b84a44'], chvost: [telo, paska], ozobie: '#f2eee8', kruh: '#f08428', okraj: '#3a4452',
  })),
};
const poradie = (kind, i) => i % ODRODY[kind].length, kluc = (kind, i) => `${kind}${poradie(kind, i)}`;

/** Perie na chrbte smeruje k chvostu, na hlave a hrudi dolu. */
const smer = (p) => { const k = hladko(0.0, 0.07, p.z) * 0.85; return vec(0, -0.3 - k, -1 + k * 0.75); };

function* telo(kind, i) {
  const D = DRUH[kind], O = ODRODY[kind][poradie(kind, i)], T = new Tvar(11 + i * 7), f = D.telo(), M = siet(f, D.box, kind === 'song' ? 0.0135 : 0.0132), [k0, k1] = D.krk, farba = (p) => O.farba(p), hlava = (p) => [0, 1, hladko(k0, k1, p.y + max(-0.05, min(0.12, p.z)) * 0.35)];
  T.vaha = hlava; T.plocha(f, M, farba, 0.5, 0.11); yield;
  const P = D.perie; yield* T.osyp(f, M.B, smer, P.roztup, (p) => {
    const cx = abs(p.x), tvar = p.z > D.hlava[2] + 0.02 && p.y > k0; if (tvar && p.z > D.oko[0][1] - 0.03) return null; if (p.y < 0.075) return null; const sv = 0.9 + T.r() * 0.2, hl = p.y > k0 + 0.01, q = smer(p).normalize().multiplyScalar(P.dlzka * 0.5).add(p), c0 = farba(p), c1 = farba(q), skv = O.skvrny && p.y < 0.17 && p.z > -0.05 && cx > 0.018 && T.r() < 0.3, pruh = O.pruhy && p.y > 0.17 && p.z < 0.03 && T.r() < 0.4;
    return { dlzka: P.dlzka * (hl ? 0.7 : 1), roztup: P.roztup * (hl ? 0.78 : 1), w: P.w * (hl ? 0.7 : 1), zdvih: [0.0004, 0.0028], n: 2, spic: 0.35, rebro: 0.32, vyska: 0.1, jas: sv, farba: (t) => (skv && t > 0.3 ? mix(c1, O.skvrny, 0.85) : pruh ? mix('#5a3a24', c1, t * 0.6) : mix(c0, c1, t)) };
  });
  const C = D.chvost; T.vaha = () => [0, 0, 0]; for (let k = C.n - 1; k >= 0; k--) { const a = (k / (C.n - 1) - 0.5) * 2, u = abs(a), B = [], N = []; for (let j = 0; j <= 4; j++) { const t = j / 4, d = C.dlzka * (1 - u * 0.12) * t; B.push(vec(a * 0.018 + sin(a * C.rozptyl) * d, C.y + C.sklon * d - u * 0.006 + (1 - u) * 0.004, C.z - d)); N.push(vec(a * 0.35, 1, 0.1).normalize()); } T.pero(B, N, { w: C.w, spic: 0.72, farba: (t) => mix(O.chvost[0], O.chvost[1], kind === 'pigeon' ? hladko(0.62, 0.7, t) : hladko(0.3, 1, t) * 0.8), jas: 0.95 + T.r() * 0.1 }); }
  T.vaha = () => [1, 1, 0]; const [[y, z], r] = D.oko; for (const s of [1, -1]) oko(T, f, s, [y, z], r, { kruh: O.kruh, okraj: O.okraj ?? mix(farba(vec(0.06, y, z)), '#101014', 0.72) });
  const Z = D.zobak; zobak(T, Z[0], { ...Z[1], farba: O.zobak[0], konc: O.zobak[1] }); if (O.ozobie) for (const s of [1, -1]) T.gula([s * 0.0052, Z[0][0] + 0.0078, Z[0][1] + 0.005], [0.0085, 0.0075, 0.0125], O.ozobie, 8);
  T.vaha = () => [2, 2, 0]; const L = D.nohy; for (const s of [1, -1]) noha(T, [s * L.x, D.bedro, L.z - 0.006], { r: L.r, prst: L.prst, z1: L.z + 0.004, farba: O.nohy[0], tmava: O.nohy[1], pazur: mix(O.nohy[1], '#101014', 0.5) });
  return T.hotovo();
}

/** Zložené krídla oboch strán: letky, lakťové perá, krytie a drobné perie na pleci. */
function zlozeneOboje(kind, i) {
  const D = DRUH[kind], { kridlo: F } = ODRODY[kind][poradie(kind, i)], W = D.kridlo, T = new Tvar(31 + i * 5), h = Math.hypot(W.K[0] - W.S[0], W.K[1] - W.S[1]), q = kind === 'song' ? 0.9 : 1, trup = D.telo();
  for (const s of [1, -1]) {
    const t1 = W.tvar(s), f = (x, y, z) => min(t1(s * x, y, z), trup(x, y, z)), box = s > 0 ? [0.005, 0.06, -0.25, 0.13, 0.27, 0.11] : [-0.13, 0.06, -0.25, -0.005, 0.27, 0.11], pol = (k, n) => k / (n - 1);
    T.plocha(t1, siet(t1, box, 0.0145), () => mix(F.kryt, F.letka[0], 0.5), 0.5, 0.06);
    const lem = (c, t, od, farba = F.lem) => (farba && t > od ? mix(c, farba, hladko(od, od + 0.12, t)) : c), paskaHoluba = kind === 'pigeon';
    zlozene(T, f, s, { ...W, rady: [
      { n: 5, a: h < 0.3 ? 0.44 : 0.46, b: [0.012, -0.022], dlzka: h * 0.72, w: 0.0115 * q, zbieha: 0.62, zdvih: 0.002, kusy: 4, spic: 0.6, farba: (k, t) => (F.paska && kind === 'song' && !F.lem ? mix(mix(F.letka[0], F.letka[1], t), F.paska, k > 2 ? hladko(0.35, 0.5, t) * hladko(0.95, 0.8, t) : 0) : mix(F.letka[0], mix(F.letka[0], F.letka[1], 0.5), t)) },
      { n: 7, a: 0.3, b: [0.034 * q, -0.034 * q], dlzka: h * 0.5, w: 0.0115 * q, zbieha: 0.35, zdvih: 0.006, kusy: 4, spic: 0.55, farba: (k, t) => (paskaHoluba ? mix(F.plece, F.paska, hladko(0.5, 0.58, t) * hladko(0.9, 0.8, t)) : F.paska && !F.lem && k > 3 ? mix(mix(F.letka[0], F.letka[1], t), F.paska, hladko(0.3, 0.55, t)) : lem(mix(F.letka[0], F.letka[1], t), t, 0.78)) },
      { n: 8, a: 0.17, b: [0.042 * q, -0.042 * q], dlzka: h * 0.33, w: 0.0115 * q, zbieha: 0.18, zdvih: 0.0095, obluk: 0.008, spic: 0.45, farba: (k, t) => (paskaHoluba ? mix(F.plece, F.paska, hladko(0.52, 0.62, t) * hladko(0.98, 0.9, t)) : lem(mix(F.letka[0], F.kryt, 0.35 + t * 0.65), t, 0.74, F.lem && F.paska ? F.paska : F.lem)) },
      { n: 8, a: 0.07, b: [0.043 * q, -0.043 * q], dlzka: h * 0.25, w: 0.0118 * q, zbieha: 0.05, zdvih: 0.0125, obluk: 0.01, spic: 0.35, farba: (k, t) => lem(mix(mix(F.kryt, F.letka[0], 0.5), F.plece, t), t, 0.8, F.lem && mix(F.lem, F.plece, 0.4)) },
      { n: 7, a: -0.03, b: [0.037 * q, -0.037 * q], dlzka: h * 0.22, w: 0.0115 * q, zbieha: -0.1, zdvih: 0.0145, obluk: -0.004, spic: 0.35, farba: (k, t) => mix(F.kryt, F.plece, t) },
    ] });
  }
  return T.hotovo();
}
function letka(kind, i) { const D = DRUH[kind], { kridlo: F } = ODRODY[kind][poradie(kind, i)], T = new Tvar(51 + i), holub = kind === 'pigeon'; roztiahnute(T, { ...D.let, letka: (r, t) => (holub ? mix(F.plece, F.paska, r ? hladko(0.3, 1, t) * 0.9 : hladko(0.62, 0.7, t)) : mix(F.letka[1], F.letka[0], 0.3 + t * 0.7)), kryt: (t) => (holub ? mix(F.plece, F.paska, hladko(0.7, 0.8, t)) : mix(F.kryt, F.lem ?? F.plece, hladko(0.8, 0.95, t) * 0.7)), rameno: (t) => mix(F.kryt, F.plece, t) }); return T.hotovo(); }

/** Vyrobí kresby jednej odrody po kusoch, aby sa pri vstupe do kraja hra nezasekla. */
function* priprav(kind, i) { const k = kluc(kind, i); if (SKLAD.has(k)) return; const o = { telo: yield* telo(kind, i) }; yield; o.zlozene = zlozeneOboje(kind, i); yield; o.kridlo = letka(kind, i); SKLAD.set(k, o); yield; }
export function* pripravVtaky(L) { for (const [kind, n] of L) for (let i = 0; i < min(n, ODRODY[kind].length); i++) yield* priprav(kind, i); }

/** Vták s ohybným krkom, nohami, ktoré pri lete zloží, a dvoma párami krídel. Stojaci vták sú dve kresby, letiaci tri. */
export function makeBird(kind, i = 0) {
  for (const _ of priprav(kind, i)); const D = DRUH[kind], S = SKLAD.get(kluc(kind, i)); PERIE ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, side: THREE.DoubleSide }); KOZA ??= PERIE.clone(); // tvar s kosťami potrebuje vlastný materiál, inak by three stále menil program
  const g = new THREE.Group(), trup = new THREE.Bone(), hlava = new THREE.Bone(), nohy = new THREE.Bone(), diel = (q, m = PERIE) => { const o = new THREE.Mesh(q, m); o.castShadow = o.receiveShadow = D.tien; return o; }, telo = new THREE.SkinnedMesh(S.telo, KOZA);
  telo.castShadow = telo.receiveShadow = D.tien; trup.position.y = nohy.position.y = D.bedro; hlava.position.set(D.hlava[0], D.hlava[1] - D.bedro, D.hlava[2]); trup.add(hlava); g.add(trup, nohy, telo);
  const both = diel(S.zlozene), ws = [1, -1].map((s) => { const w = new THREE.Group(); w.add(diel(S.kridlo)); w.position.set(s * 0.05, D.kridlo.S[0] - D.bedro - 0.01, D.kridlo.S[1] - 0.03); if (s < 0) w.scale.x = -1; trup.add(w); return w; }); both.position.y = -D.bedro; trup.add(both);
  g.updateMatrixWorld(true); telo.bind(new THREE.Skeleton([trup, hlava, nohy])); telo.boundingSphere = new THREE.Sphere(vec(0, 0.15, 0), 0.42); g.head = hlava; g.in = trup; g.wings = ws; g.scale.setScalar(D.velkost);
  /** f = 0 zložené krídla, 1 roztiahnuté; a = uhol mávnutia. */
  g.pose = (f, a) => { const let_ = f > 0.25; both.visible = !let_; nohy.rotation.x = f * 1.25; nohy.position.y = D.bedro + f * 0.018; for (let k = 0; k < 2; k++) { const w = ws[k], s = k ? -1 : 1; w.visible = let_; w.rotation.set(0, s * (1 - f) * 1.32, s * (a * f - (1 - f) * 0.45), 'YZX'); w.scale.set(s * (0.6 + 0.4 * f), 1, 1); } }; g.pose(0, 0);
  /** d = 0 až 1 zobnutie, k = ťuknutie. Nohy pri ňom stoja. */
  g.zob = (d, k) => { trup.rotation.x = d * (D.zob + k * 0.1); hlava.rotation.x = d * 0.75; }; return g;
}
