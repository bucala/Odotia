import * as THREE from 'three';

const { sin, cos, PI, min, max, sqrt, abs } = Math, V = (x, y, z) => new THREE.Vector3(x, y, z), lerp = THREE.MathUtils.lerp;
const KUSY = {}, KRCOK = [[-0.02, -0.04], [0.05, -0.026], [0.1, -0.012], [0.155, 0.006]], BEDRO = [0.222, -0.005]; let mat = null, matK = null; // stavce krku (výška, z od hlavy) a kĺb, okolo ktorého sa trup predkláňa

/** Trup po dĺžke od hrude po chvost: z, výška stredu, polovičná šírka, polovičná výška. */
const TRUP = [[0.146, 0.296, 0.004, 0.004], [0.132, 0.295, 0.046, 0.052], [0.094, 0.291, 0.08, 0.09], [0.04, 0.287, 0.096, 0.105], [-0.03, 0.29, 0.094, 0.098], [-0.1, 0.308, 0.076, 0.08], [-0.16, 0.335, 0.05, 0.057], [-0.205, 0.36, 0.024, 0.032], [-0.215, 0.366, 0.003, 0.004]];
/** Krk zhora nadol v súradniciach hlavy: výška, z, polovičná šírka, polovičná hĺbka, sklon. Spodok sadá na plecia. */
const KRK = [[0.185, 0.014, 0.022, 0.026, 0], [0.145, 0.003, 0.029, 0.034, 0.1], [0.105, -0.012, 0.036, 0.042, 0.3], [0.065, -0.026, 0.047, 0.054, 0.5], [0.028, -0.042, 0.064, 0.074, 0.65], [0, -0.047, 0.084, 0.101, 0.74], [-0.02, -0.05, 0.097, 0.122, 0.78]];

/** Plynulý prechod medzi riadkami tabuľky, u je 0 až 1. */
const rez = (T, u) => {
  const f = min(max(u, 0), 1) * (T.length - 1), i = min(T.length - 2, Math.floor(f)), t = f - i;
  return T[i].map((b, k) => { const c = T[i + 1][k], a = T[max(0, i - 1)][k], d = T[min(T.length - 1, i + 2)][k]; return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))); });
};
const naTrupe = (u, v) => { const [z, y, rx, ry] = rez(TRUP, u); return V(sin(v) * rx, y + cos(v) * ry, z); };
const naKrku = (u, v) => { const [y, z, rx, rz, s] = rez(KRK, u), c = cos(v) * rz; return V(sin(v) * rx, y - c * sin(s), z + c * cos(s)); };

/** Skladačka jednej kresby: plášte, perá a drobnosti s farbou vo vrcholoch. */
class Tvar {
  constructor(sum) { this.p = []; this.c = []; this.i = []; this.k = new THREE.Color(); this.k2 = new THREE.Color(); this.sum = sum; this.w = []; this.u = 0; }
  bod(v, a, b = a, t = 0, jas = 1) { this.k.set(a).lerp(this.k2.set(b), t); this.p.push(v.x, v.y, v.z); this.c.push(this.k.r * jas, this.k.g * jas, this.k.b * jas); this.w.push(this.u); }
  plast(f, nu, nv, farba) { const o = this.p.length / 3; for (let i = 0; i <= nu; i++) for (let j = 0; j < nv; j++) this.bod(f(i / nu, j / nv * PI * 2), farba(i / nu, j / nv * PI * 2)); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = o + i * nv + j, b = o + i * nv + (j + 1) % nv; this.i.push(a, a + nv, b, b, a + nv, b + nv); } }
  /** Pero: draha(t) je stredné rebro, von(t, bod) smer od tela. Stred je vyššie než okraje, aby sa na ňom lámalo svetlo. */
  pero(draha, von, { w, n = 4, spic = 0.5, od, po, rebro = 1.12, krk }) {
    const o = this.p.length / 3, jas = 0.86 + this.sum() * 0.28;
    for (let i = 0; i <= n; i++) {
      const t = i / n; if (krk) this.u = krk(t); const s = draha(t), d = draha(min(1, t + 0.04)).sub(draha(max(0, t - 0.04))).normalize(), N = von(t, s), B = N.clone().cross(d).normalize(), sirka = w * (0.45 + 0.55 * min(1, t * 4)) * (t < spic ? 1 : sqrt(max(0, 1 - ((t - spic) / (1 - spic)) ** 2)));
      for (const k of [-1, 0, 1]) this.bod(s.clone().addScaledVector(B, k * sirka).addScaledVector(N, k ? 0 : w * 0.2), od, po, t, jas * (k ? 0.94 : rebro));
      if (i) { const a = o + i * 3; this.i.push(a - 3, a, a - 2, a - 2, a, a + 1, a - 2, a + 1, a - 1, a - 1, a + 1, a + 2); }
    }
  }
  vloz(g, farba, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z)); const o = this.p.length / 3, P = g.attributes.position, v = V(0, 0, 0); for (let i = 0; i < P.count; i++) this.bod(v.fromBufferAttribute(P, i), farba); if (g.index) for (const i of g.index.array) this.i.push(o + i); else for (let i = 0; i < P.count; i++) this.i.push(o + i); g.dispose(); }
  hotovo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); g.computeVertexNormals(); return g; }
  /** Krk sa ohýba po stavcoch: u = 1 drží na pleciach, u = 0 ide s hlavou. */
  ohybne() { const g = this.hotovo(), n = this.w.length, I = new Uint16Array(n * 4), W = new Float32Array(n * 4); this.w.forEach((u, k) => { const f = min(1, max(0, (0.97 - u) / 0.8)) * 3, i = min(2, Math.floor(f)); I[k * 4] = i; I[k * 4 + 1] = i + 1; W[k * 4] = 1 - f + i; W[k * 4 + 1] = f - i; }); g.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4)); return g.translate(0, 0.34, 0.13); }
}

function telo(sum) {
  const T = new Tvar(sum), r = (a) => (sum() - 0.5) * a, chrbat = '#6e2410', brucho = '#1d1714', stred = V(0, 0.29, 0);
  const von = (t, s) => V(s.x, s.y - rez(TRUP, (0.146 - s.z) / 0.361)[1], (s.z - stred.z) * 0.15).normalize();
  T.plast(naTrupe, 22, 20, (u, v) => (cos(v) > 0.1 ? '#4a190c' : '#15110f'));
  for (let i = 0; i < 14; i++) for (let j = 0; j < 17; j++) { // krycie perie v radoch ako škridly
    const u = 0.03 + i * 0.059, v = (j + (i % 2) / 2) / 17 * PI * 2 + r(0.08), hore = cos(v) > 0.05 && i > 2;
    T.pero((t) => { const s = naTrupe(u + t * 0.15, v); return s.addScaledVector(von(t, s), 0.002 + t * 0.006); }, von, { w: 0.0175, n: 3, spic: 0.35, od: hore ? '#4e1a0c' : '#120e0d', po: hore ? (i < 5 ? '#a8481a' : chrbat) : i % 3 ? brucho : '#1c2a24' });
  }
  for (const s of [1, -1]) kridlo(T, s, r);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 9; j++) for (const s of [1, -1]) { // zlatý záves pred chvostom
    const u = 0.54 + i * 0.058 + r(0.02), v = s * (0.06 + j * 0.13 + r(0.05));
    T.pero((t) => { const p = naTrupe(min(0.94, u + t * 0.2), v + s * t * (0.35 + j * 0.05)), n = von(t, p); p.addScaledVector(n, 0.009 + t * 0.011); p.y -= t * t * 0.02; return p; }, von, { w: 0.0085, n: 5, spic: 0.3, od: '#8a3210', po: j % 3 ? '#e08a28' : '#c8641a' });
  }
  chvost(T, r); return T.hotovo();
}

/** Zložené krídlo: červené plece, zelenočierna páska a hnedé letky, ktoré smerujú dozadu. */
function kridlo(T, s, r) {
  const bok = (z, y, o) => { const [, cy, rx, ry] = rez(TRUP, (0.146 - z) / 0.361); return V(s * (max(0.03, rx * sqrt(max(0.2, 1 - ((y - cy) / ry) ** 2))) + o), y, z); }, von = (t, p) => V(s, (p.y - 0.29) * 5, -0.1).normalize();
  const rad = (n, z0, y0, y1, dl, sklon, o) => { for (let k = 0; k < n; k++) { const f = k / (n - 1), y = lerp(y0, y1, f), z = z0 - sin(f * PI) * -0.018 + r(0.006), L = dl * (1 + r(0.1)); T.pero((t) => bok(z - t * L, y + t * sklon * L, o.v + t * 0.004 + sin(t * PI) * 0.004), von, { ...o, w: o.w }); } };
  rad(6, -0.055, 0.3, 0.262, 0.17, 0.2, { v: 0.008, w: 0.01, n: 6, spic: 0.6, od: '#1a1412', po: '#241a16' });
  rad(8, -0.02, 0.345, 0.262, 0.145, 0.12, { v: 0.013, w: 0.0115, n: 6, spic: 0.65, od: '#5a2812', po: '#a85a28' });
  rad(8, 0.012, 0.352, 0.252, 0.06, 0.02, { v: 0.018, w: 0.0125, n: 4, spic: 0.4, od: '#0c1c1c', po: '#14463e' });
  for (let q = 0; q < 4; q++) rad(8 - (q > 2), 0.034 + q * 0.017, 0.352 - q * 0.003, 0.25 + q * 0.007, 0.046, 0, { v: 0.021 + q * 0.0005, w: 0.0115, n: 3, spic: 0.35, od: '#5a1a0c', po: q % 2 ? '#8e2c12' : '#7a2410' });
}

/** Chvost: vejár rovných pier a nad ním dlhé kosáky, ktoré stúpajú a prevísajú dozadu. */
function chvost(T, r) {
  const oblukom = (x, y, z, s, sirsie, L, a0, a1) => { const D = [V(x, y, z)]; for (let k = 1; k <= 24; k++) { const t = k / 24, a = lerp(a0, a1, t ** 1.45), p = D[k - 1].clone(); p.y += sin(a) * L / 24; p.z -= cos(a) * L / 24; p.x = x + s * sirsie * t ** 1.3; D.push(p); } return (t) => { const f = min(0.9999, t) * 24, i = Math.floor(f); return D[i].clone().lerp(D[i + 1], f - i); }; };
  for (const s of [1, -1]) {
    const von = () => V(s, 0.22, 0.1).normalize();
    for (let k = 0; k < 7; k++) T.pero(oblukom(s * 0.006, 0.352 + k * 0.004, -0.165 - r(0.004), s, 0.05 - k * 0.006, 0.17 + k * 0.007, 0.3 + k * 0.12, 0.05 + k * 0.1), von, { w: 0.017, n: 7, spic: 0.75, od: '#0c1012', po: k % 2 ? '#10302c' : '#141e30' });
    for (let k = 0; k < 9; k++) T.pero(oblukom(s * (0.012 + (k % 3) * 0.005), 0.372 - (k % 3) * 0.006, -0.135 - k * 0.004, s, 0.03 + (k % 3) * 0.02, 0.2 + k * 0.022 + r(0.015), 1.2 - (k % 3) * 0.16, -1.25 + k * 0.03), von, { w: 0.0135, n: 10, spic: 0.4, od: '#0c2220', po: ['#176052', '#1c3a68', '#14504a'][k % 3], rebro: 1.35 });
    for (let k = 0; k < 3; k++) T.pero(oblukom(s * (0.005 + k * 0.003), 0.382, -0.14 - k * 0.006, s, 0.018 + k * 0.012, 0.47 - k * 0.055, 1.42 - k * 0.1, -1.35), von, { w: 0.0165, n: 16, spic: 0.5, od: '#0c2624', po: '#1a6a5a', rebro: 1.4 });
  }
}

function hlava(sum) {
  const T = new Tvar(sum), r = (a) => (sum() - 0.5) * a, von = (t, p) => V(p.x, 0.02, p.z + 0.03).normalize(), koza = '#c42a20';
  for (let i = 0, o; i <= 14; i++) { o = T.p.length / 3; T.u = i / 14; for (let j = 0; j < 18; j++) T.bod(naKrku(i / 14, j / 18 * PI * 2), '#8a3c10'); if (i) for (let j = 0; j < 18; j++) { const a = o - 18 + j, b = o - 18 + (j + 1) % 18; T.i.push(a, a + 18, b, b, a + 18, b + 18); } }
  for (let i = 0; i < 13; i++) { const m = 14 + i; for (let j = 0; j < m; j++) { // hriva: úzke zlaté perá, dolu tmavšie
    const u = 0.07 + i * 0.054, v = (j + (i % 2) / 2) / m * PI * 2 + r(0.12), L = 0.2 + i * 0.012 + r(0.04);
    T.pero((t) => { const p = naKrku(min(1, u + t * L), v), n = von(t, p); return p.addScaledVector(n, 0.002 + t * 0.007 + max(0, u + t * L - 1) * 0.05); }, von, { w: 0.0052 + i * 0.0002, n: 4, spic: 0.25, od: i > 6 ? '#7a3010' : '#a04e14', po: i > 9 ? (j % 2 ? '#c8701e' : '#a04a14') : j % 3 ? '#dc8e2a' : '#c07020', krk: (t) => min(1, u + t * L) });
  } }
  T.u = 0;
  T.plast((u, v) => { const a = u * PI, q = sin(a); return V(q * sin(v) * 0.0265, 0.197 + q * cos(v) * 0.03, 0.02 + cos(a) * 0.04); }, 14, 16, (u, v) => (u > 0.62 || (cos(v) > 0.55 && u > 0.3) ? '#a8581a' : koza));
  for (let i = 0; i < 6; i++) for (let j = 0; j < 9; j++) { const u = 0.36 + i * 0.09, v = (j + (i % 2) / 2 - 4.25) / 9 * (i < 3 ? 1.9 : 4.6), na = (t) => { const a = min(0.97, u + t * 0.2) * PI, q = sin(a); return V(q * sin(v) * 0.0275, 0.197 + q * cos(v) * 0.031, 0.02 + cos(a) * 0.041); }; T.pero((t) => na(t).add(V(0, 0.001 + t * 0.001, 0)), (t, p) => V(p.x, p.y - 0.197, (p.z - 0.02) * 0.5).normalize(), { w: 0.0048, n: 3, spic: 0.3, od: '#a04e14', po: j % 2 ? '#d8882a' : '#c07020' }); } // temeno
  const zobak = (y, z, L, w, h, dole, f, konc) => T.plast((u, v) => { const q = sqrt(max(0, 1 - u ** 1.6)); return V(sin(v) * w * q, y + cos(v) * h * q - dole * u * u, z + u * L); }, 9, 10, (u) => (u > 0.6 ? konc : f));
  zobak(0.196, 0.047, 0.043, 0.0115, 0.0095, 0.012, '#b88a4a', '#d8b478'); zobak(0.187, 0.047, 0.03, 0.009, 0.0055, 0.003, '#9c7038', '#b88a4a');
  const H = new THREE.Shape(), zuby = [[0.05, 0.02], [0.038, 0.034], [0.018, 0.043], [-0.003, 0.046], [-0.024, 0.04]]; H.moveTo(0.054, -0.012); // hrebeň: päť zubov a zadný lalok
  for (const [x, y] of zuby) { H.quadraticCurveTo(x + 0.008, y * 0.55, x + 0.001, y); H.quadraticCurveTo(x - 0.006, y * 0.8, x - 0.0095, y * 0.42 + 0.002); }
  H.quadraticCurveTo(-0.044, 0.024, -0.052, 0.012); H.quadraticCurveTo(-0.046, 0.002, -0.03, 0.001); H.quadraticCurveTo(-0.015, -0.008, 0.01, -0.012); H.lineTo(0.054, -0.012);
  T.vloz(new THREE.ExtrudeGeometry(H, { depth: 0.003, bevelEnabled: true, bevelThickness: 0.0022, bevelSize: 0.0018, bevelSegments: 2, curveSegments: 5 }).translate(0, 0, -0.0015), '#c4201a', 0, 0.226, 0.014, 0, -PI / 2, 0);
  for (const s of [1, -1]) {
    T.plast((u, v) => { const q = sin(u * PI) * (0.55 + u * 0.6); return V(s * (0.0085 + u * 0.004) + sin(v) * 0.0042 * q, 0.184 - u * 0.05, 0.046 - u * 0.004 + cos(v) * 0.0125 * q); }, 10, 10, (u) => (u < 0.3 ? '#a81c18' : '#c8241c')); // laloky pod zobákom
    T.vloz(new THREE.SphereGeometry(0.0095, 10, 8).scale(0.4, 1.35, 0.85), '#d8a898', s * 0.0235, 0.183, 0.008);
    T.vloz(new THREE.TorusGeometry(0.0068, 0.0016, 6, 14), '#8e1814', s * 0.0245, 0.204, 0.03, 0, PI / 2, 0);
    T.vloz(new THREE.SphereGeometry(0.0066, 12, 10).scale(0.55, 1, 1), '#d8701a', s * 0.0235, 0.204, 0.03); T.vloz(new THREE.SphereGeometry(0.0036, 10, 8).scale(0.4, 1, 1), '#080504', s * 0.0264, 0.204, 0.0303);
  }
  return T.ohybne();
}

/** Noha: operené stehno, beh so šupinami, ostroha, tri prsty dopredu a jeden dozadu. Kĺb je v bedre. */
function noha(sum, s) {
  const T = new Tvar(sum), f = '#c89a3c', tm = '#9a6c22', stehno = (u, v) => V(sin(v) * lerp(0.038, 0.011, u ** 0.8), 0.02 - u * 0.125, lerp(0.005, -0.022, u) + cos(v) * lerp(0.05, 0.012, u ** 0.8)), von = (t, p) => V(p.x, 0.01, p.z + 0.008).normalize();
  T.plast(stehno, 8, 12, () => '#17110f'); for (let i = 0; i < 6; i++) for (let j = 0; j < 10; j++) { const u = i * 0.13, v = (j + (i % 2) / 2) / 10 * PI * 2; T.pero((t) => { const p = stehno(min(1.05, u + t * 0.32), v); return p.addScaledVector(von(t, p), 0.002 + t * 0.004); }, von, { w: 0.012, n: 3, spic: 0.35, od: '#120d0c', po: j % 3 ? '#221916' : '#3a2014' }); }
  T.plast((u, v) => { const q = (0.0088 - sin(u * PI) * 0.0018) * (1 + 0.07 * sin(u * 70)); return V(sin(v) * q, -0.092 - u * 0.112, -0.023 + u * 0.018 + cos(v) * q * 1.15); }, 40, 9, (u) => (sin(u * 70) > -0.3 ? f : tm));
  const prst = (a, L, w, y0) => { T.plast((u, v) => { const q = w * (1 - u * 0.45) * (1 + 0.09 * sin(u * 28)) * (u > 0.98 ? 0.4 : 1), d = u * L; return V(sin(a) * d + sin(v) * q * cos(a), lerp(y0, -0.2145, min(1, u * 2.5)) + sin(u * PI) * 0.004 + cos(v) * q * 0.85, -0.004 + cos(a) * d - sin(v) * q * sin(a)); }, 14, 7, (u) => (sin(u * 28) > -0.4 ? f : tm)); T.vloz(new THREE.ConeGeometry(w * 0.55, 0.017, 6).rotateX(PI / 2 + 0.3), '#4a3a28', sin(a) * (L + 0.006), -0.2165, -0.004 + cos(a) * (L + 0.006), 0, a, 0); };
  prst(0, 0.07, 0.0072, -0.2); prst(0.55, 0.056, 0.0065, -0.2); prst(-0.55, 0.056, 0.0065, -0.2); prst(PI - s * 0.35, 0.03, 0.0056, -0.198);
  T.vloz(new THREE.ConeGeometry(0.0045, 0.026, 7).rotateX(-PI / 2 - 0.35), '#8a7250', -s * 0.003, -0.162, -0.028); return T.hotovo();
}

/** Vyrobí kresby po kusoch, aby sa pri vstupe do mesta hra nezasekla. Zostávajú pre ďalší príchod. */
export function* pripravKohuta() {
  let z = 7; const sum = () => (z = (z * 16807) % 2147483647) / 2147483647;
  if (!KUSY.telo) { KUSY.telo = telo(sum); yield; } if (!KUSY.hlava) { KUSY.hlava = hlava(sum); yield; } if (!KUSY.nohy) { KUSY.nohy = [1, -1].map((s) => noha(sum, s)); yield; }
}
/** Kohút na Heleninej farme. Pohyb mu dáva `quests/Farm.js` cez `pohyb`. */
export function makeCock() {
  for (const _ of pripravKohuta()); mat ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.66, side: THREE.DoubleSide }); matK ??= mat.clone(); // koža s kosťami má vlastný materiál, inak by three pri každej kresbe menil program
  const g = new THREE.Group(), trup = new THREE.Group(), tien = (m) => { m.castShadow = m.receiveShadow = true; return m; }, posun = (o) => { o.position.set(0, -BEDRO[0], -BEDRO[1]); return o; };
  trup.position.set(0, ...BEDRO); trup.add(posun(tien(new THREE.Mesh(KUSY.telo, mat)))); const krk = posun(tien(new THREE.SkinnedMesh(KUSY.hlava, matK))), kosti = KRCOK.map(([y, z], i) => { const b = new THREE.Bone(), [y0, z0] = i ? KRCOK[i - 1] : [-0.34, -0.13]; b.position.set(0, y - y0, z - z0); return b; });
  krk.add(kosti[0]); for (let i = 1; i < 4; i++) kosti[i - 1].add(kosti[i]); trup.add(krk); g.add(trup);
  g.legs = KUSY.nohy.map((q, i) => { const o = new THREE.Group(); o.position.set(i ? -0.046 : 0.046, ...BEDRO); o.add(tien(new THREE.Mesh(q, mat))); g.add(o); return o; });
  g.updateMatrixWorld(true); krk.bind(new THREE.Skeleton(kosti)); krk.boundingSphere = new THREE.Sphere(V(0, 0.34, 0.15), 0.42);
  /** zob a spev sú 0 až 1, klop je ťuknutie zobákom, krok kývanie hlavy pri chôdzi. */
  g.pohyb = (zob, spev, klop, krok) => {
    trup.rotation.x = zob * 0.84 - spev * 0.2; trup.position.y = BEDRO[0] - zob * 0.065; const k = zob * (0.88 + klop * 0.06); kosti[1].rotation.x = k - spev * 0.1 + krok * 0.22; kosti[2].rotation.x = k - spev * 0.12; kosti[3].rotation.x = zob * -0.6 - spev * 0.35 - krok * 0.22;
    for (let i = 1; i < 4; i++) kosti[i].position.y = KRCOK[i][0] - KRCOK[i - 1][0] + spev * 0.012 + zob * 0.006;
  };
  g.scale.setScalar(1.5); return g;
}
