import * as THREE from 'three';

/** Dielňa na operené zvieratá: telo je jeden súvislý povrch zliaty z jednoduchých tvarov a na ňom ležia vrstvy pier. Súradnice sú metre, +z je dopredu. */
const { abs, sin, cos, min, max, sqrt, PI, hypot } = Math, KRESBY = new Map();
export const vec = (x, y, z) => new THREE.Vector3(x, y, z), mix = (a, b, t) => farbaZ(a).clone().lerp(farbaZ(b), min(1, max(0, t)));
export const hladko = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const farbaZ = (h) => { if (h.isColor) return h; let c = KRESBY.get(h); if (!c) KRESBY.set(h, (c = new THREE.Color(h))); return c; };
/** Vlastná náhoda, aby bol vták zakaždým rovnaký. */
export const nahoda = (z) => () => (z = (z * 16807) % 2147483647) / 2147483647;

/** Tvary ako vzdialenosť od povrchu: vnútri záporná, vonku kladná. */
export function elipsoid([x, y, z], [a, b, c], rx = 0) {
  const C = cos(rx), S = sin(rx), m = -min(a, b, c);
  return (X, Y, Z) => { const q = Y - y, r = Z - z, u = (X - x) / a, v = (q * C + r * S) / b, w = (r * C - q * S) / c, k = hypot(u, v, w), g = hypot(u / a, v / b, w / c); return g < 1e-6 ? m : k * (k - 1) / g; };
}
export function kuzel([ax, ay, az], [bx, by, bz], r0, r1, sx = 1) {
  const dx = bx - ax, dy = by - ay, dz = bz - az, L = dx * dx + dy * dy + dz * dz;
  return (X, Y, Z) => { const x = X - ax, y = Y - ay, z = Z - az, h = min(1, max(0, (x * dx + y * dy + z * dz) / L)); return hypot((x - h * dx) / sx, y - h * dy, z - h * dz) - r0 - (r1 - r0) * h; };
}
export function zlej(k, ...F) { return (x, y, z) => { let d = F[0](x, y, z); for (let i = 1; i < F.length; i++) { const e = F[i](x, y, z), h = max(k - abs(d - e), 0) / k; d = min(d, e) - h * h * k / 4; } return d; }; }

const E = 0.0012;
function kolmica(f, p, o) { const d = f(p.x, p.y, p.z); o.set(f(p.x + E, p.y, p.z) - d, f(p.x, p.y + E, p.z) - d, f(p.x, p.y, p.z + E) - d); return o.lengthSq() < 1e-16 ? o.set(0, 1, 0) : o.normalize(); }
const N0 = vec(0, 0, 0);
function naPovrch(f, p, n = 2) { while (n--) { kolmica(f, p, N0); p.addScaledVector(N0, -f(p.x, p.y, p.z)); } return p; }

/** Povrch tvaru ako sieť štvoruholníkov približne rovnakej veľkosti `h`. Kraj `box` je [x0, y0, z0, x1, y1, z1]. */
export function siet(f, [x0, y0, z0, x1, y1, z1], h) {
  const nx = Math.ceil((x1 - x0) / h) + 1, ny = Math.ceil((y1 - y0) / h) + 1, nz = Math.ceil((z1 - z0) / h) + 1, D = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k), C = new Int32Array(D.length).fill(-1), B = [], Q = [], c = new Float32Array(8);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx;) { const d = f(x0 + i * h, y0 + j * h, z0 + k * h); for (let m = 1 + max(0, Math.floor(abs(d) / h * 0.6 - 1)); m-- && i < nx; i++) D[id(i, j, k)] = d; } // ďaleko od povrchu stačí znamienko
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0; for (let q = 0; q < 8; q++) { c[q] = D[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; if (c[q] < 0) m |= 1 << q; } if (!m || m === 255) continue;
    let X = 0, Y = 0, Z = 0, n = 0; for (let q = 0; q < 8; q++) for (let a = 0; a < 3; a++) { const r = q | 1 << a; if (r === q || (m >> q & 1) === (m >> r & 1)) continue; const t = c[q] / (c[q] - c[r]); X += (q & 1) + (a === 0 ? t : 0); Y += (q >> 1 & 1) + (a === 1 ? t : 0); Z += (q >> 2) + (a === 2 ? t : 0); n++; }
    C[id(i, j, k)] = B.length; B.push(naPovrch(f, vec(x0 + (i + X / n) * h, y0 + (j + Y / n) * h, z0 + (k + Z / n) * h), 1));
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const o = D[id(i, j, k)] < 0; if (o !== D[id(i + 1, j, k)] < 0) Q.push([C[id(i, j, k)], C[id(i, j - 1, k)], C[id(i, j - 1, k - 1)], C[id(i, j, k - 1)]]); if (o !== D[id(i, j + 1, k)] < 0) Q.push([C[id(i, j, k)], C[id(i - 1, j, k)], C[id(i - 1, j, k - 1)], C[id(i, j, k - 1)]]); if (o !== D[id(i, j, k + 1)] < 0) Q.push([C[id(i, j, k)], C[id(i - 1, j, k)], C[id(i - 1, j - 1, k)], C[id(i, j - 1, k)]]); }
  return { B, Q };
}

const e1 = vec(0, 0, 0), e2 = vec(0, 0, 0), e3 = vec(0, 0, 0);
/** Skladá jednu kresbu. `vaha(p)` vráti [kosť, kosť, podiel druhej]; bez nej sa tvar neohýba. */
export class Tvar {
  constructor(seed = 7) { this.p = []; this.n = []; this.c = []; this.i = []; this.ki = []; this.kw = []; this.vaha = null; this.r = nahoda(seed); }
  bod(p, n, f, jas = 1) { const c = farbaZ(f); this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.c.push(c.r * jas, c.g * jas, c.b * jas); if (this.vaha) { const [a, b, w] = this.vaha(p); this.ki.push(a, b, 0, 0); this.kw.push(1 - w, w, 0, 0); } return this.p.length / 3 - 1; }
  /** Trojuholník otočený vždy tak, aby sa díval v smere svojich kolmíc. */
  tri(a, b, c) { const P = this.p, n = this.n; e1.set(P[b * 3] - P[a * 3], P[b * 3 + 1] - P[a * 3 + 1], P[b * 3 + 2] - P[a * 3 + 2]); e2.set(P[c * 3] - P[a * 3], P[c * 3 + 1] - P[a * 3 + 1], P[c * 3 + 2] - P[a * 3 + 2]); e1.cross(e2); const d = e1.x * (n[a * 3] + n[b * 3] + n[c * 3]) + e1.y * (n[a * 3 + 1] + n[b * 3 + 1] + n[c * 3 + 1]) + e1.z * (n[a * 3 + 2] + n[b * 3 + 2] + n[c * 3 + 2]); if (d < 0) this.i.push(a, c, b); else this.i.push(a, b, c); }
  /** Plochy sú jemne hranaté (`hrana` 0 až 1) a každá má trochu iný odtieň. */
  plocha(f, { B, Q }, farba, hrana = 0.45, odtien = 0.1) { const K = B.map((p) => kolmica(f, p, vec(0, 0, 0))); for (const q of Q) { e1.copy(K[q[0]]).add(K[q[1]]).add(K[q[2]]).add(K[q[3]]).normalize(); const jas = 1 + (this.r() - 0.5) * odtien, s = vec(0, 0, 0); for (const a of q) s.add(B[a]); s.multiplyScalar(0.25); const f0 = farba(s, e1), nn = e1.clone(), I = q.map((a) => this.bod(B[a], e3.copy(K[a]).lerp(nn, hrana).normalize(), mix(farba(B[a], K[a]), f0, 0.25), jas)); this.tri(I[0], I[1], I[2]); this.tri(I[0], I[2], I[3]); } }
  /** Pero po bodoch `P` s kolmicami `N`. Stredné rebro je vyššie, takže sa na ňom láme svetlo. `farba(t)` ide od koreňa po špičku. */
  pero(P, N, { w, farba, spic = 0.5, rebro = 0.5, jas = 1, koren = 0.55, vyska = 0.16 }) {
    const n = P.length - 1; let L = null;
    for (let i = 0; i <= n; i++) {
      const t = i / n, d = e1.copy(P[min(n, i + 1)]).sub(P[max(0, i - 1)]).normalize(), b = e2.crossVectors(N[i], d).normalize().clone(), q = w * (koren + (1 - koren) * min(1, t * 3)) * (t <= spic ? 1 : sqrt(max(0, 1 - ((t - spic) / (1 - spic)) ** 2))), f = farba(t), s = e3.copy(P[i]).addScaledVector(N[i], w * vyska * (1 - t * 0.6)).clone(), R = [];
      for (const k of [-1, 1]) { const m = e1.copy(N[i]).addScaledVector(b, k * rebro).normalize(), j = jas * (k > 0 ? 1.03 : 0.97); R.push(this.bod(s, m, f, j * 1.06)); R.push(i === n ? R[R.length - 1] : this.bod(vec(0, 0, 0).copy(P[i]).addScaledVector(b, k * q), m, f, j * 0.94)); }
      if (L) for (const k of [0, 2]) { this.tri(L[k], L[k + 1], R[k]); if (i < n) this.tri(L[k + 1], R[k + 1], R[k]); } L = R;
    }
  }
  /** Pero, ktoré sa drží povrchu `f`: začne v `p`, ide smerom `smer(p)` a špičkou sa dvíha. */
  poPovrchu(f, p, smer, dlzka, { zdvih = [0.001, 0.005], n = 3, ...o }) { const P = [], N = [], q = p.clone(), k = vec(0, 0, 0); for (let i = 0; i <= n; i++) { if (i) naPovrch(f, q, 2); kolmica(f, q, k); N.push(k.clone()); P.push(q.clone().addScaledVector(k, zdvih[0] + (zdvih[1] - zdvih[0]) * i / n)); const s = smer(q); s.addScaledVector(k, -s.dot(k)).normalize(); q.addScaledVector(s, dlzka / n); } this.pero(P, N, o); }
  /** Poseje perá po sieti tak, aby boli od seba aspoň `roztup`. `pero(p)` vráti nastavenie pera alebo nič. Po každej várke počká. */
  *osyp(f, B, smer, roztup, pero) { const M = B.map((p) => [this.r(), p]).sort((a, b) => a[0] - b[0]), H = []; for (const [, p] of M) { const o = pero(p); if (!o) continue; const r = (o.roztup ?? roztup) ** 2; if (H.some((q) => q.distanceToSquared(p) < r)) continue; H.push(p); if (H.length % 90 === 0) yield; this.poPovrchu(f, p, smer, o.dlzka, o); } }
  /** Hadica cez body [x, y, z, šírka, výška]: zobák, nohy, prsty. */
  rura(B, hran, farba, konce = true) {
    let L = null; const n = B.length - 1;
    B.forEach((q, i) => { const a = B[max(0, i - 1)], b = B[min(n, i + 1)], d = vec(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), S = abs(d.y) > 0.9 ? vec(1, 0, 0) : vec(d.z, 0, -d.x).normalize(), U = vec(0, 0, 0).crossVectors(d, S).normalize(), R = []; S.crossVectors(U, d); for (let j = 0; j < hran; j++) { const v = j / hran * PI * 2, k = S.clone().multiplyScalar(cos(v) * q[3]).addScaledVector(U, sin(v) * (q[4] ?? q[3])), m = k.clone().normalize(); R.push(this.bod(k.add(vec(q[0], q[1], q[2])), m, farba(i / n, v))); } if (L) for (let j = 0; j < hran; j++) { const k = (j + 1) % hran; this.tri(L[j], L[k], R[j]); this.tri(L[k], R[k], R[j]); } L = R;
      if (konce && i === n) { const t = this.bod(vec(q[0], q[1], q[2]).addScaledVector(d, q[3] * 0.6), d, farba(1, 0)); for (let j = 0; j < hran; j++) this.tri(R[j], R[(j + 1) % hran], t); } });
  }
  gula([x, y, z], [a, b, c], farba, n = 10) { const m = Math.ceil(n * 0.7), R = []; for (let i = 0; i <= m; i++) for (let j = 0; j < n; j++) { const u = i / m * PI, v = j / n * PI * 2, k = vec(sin(u) * cos(v), cos(u), sin(u) * sin(v)); R.push(this.bod(vec(x + k.x * a, y + k.y * b, z + k.z * c), e3.set(k.x / a, k.y / b, k.z / c).normalize(), farba)); } for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const k = (j + 1) % n, o = i * n; if (i) this.tri(R[o + j], R[o + k], R[o + n + j]); if (i < m - 1) this.tri(R[o + k], R[o + n + k], R[o + n + j]); } }
  /** Cudzí tvar z three, už posunutý na svoje miesto. */
  vloz(g, farba) { const o = this.p.length / 3, P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i++) this.bod(e1.fromBufferAttribute(P, i), e2.fromBufferAttribute(N, i), farba(P.getY(i))); if (g.index) for (const i of g.index.array) this.i.push(o + i); else for (let i = 0; i < P.count; i++) this.i.push(o + i); g.dispose(); }
  hotovo() { const g = new THREE.BufferGeometry(), F = (a, n) => new THREE.Float32BufferAttribute(a, n); g.setAttribute('position', F(this.p, 3)); g.setAttribute('normal', F(this.n, 3)); g.setAttribute('color', F(this.c, 3)); if (this.ki.length) { g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.ki, 4)); g.setAttribute('skinWeight', F(this.kw, 4)); } g.setIndex(this.i); g.computeBoundingSphere(); return g; }
}

/** O koľko do strany siaha povrch vo výške y a hĺbke z; mimo neho vráti null. */
export function bok(f, y, z, od = 0.22) { let x = od; for (let i = 0; i < 40 && x > 0; i++) { const d = f(x, y, z); if (d < 0.0006) return x; x -= max(0.0008, d * 0.8); } return null; }

/** Zložené krídlo v rovine yz od pleca `S` po špičku `K`. Rad: { n, a, b: [hore, dolu], dlzka, w, zbieha, zdvih, farba(k, t), ... }. */
export function zlozene(T, f, s, { S, K, xs = 0.02, rady }) {
  const dy = K[0] - S[0], dz = K[1] - S[1], D = hypot(dy, dz), A = [dy / D, dz / D], B = [-A[1], A[0]], k0 = vec(0, 0, 0);
  for (const R of rady) for (let k = 0; k < R.n; k++) {
    const u = R.n > 1 ? k / (R.n - 1) : 0.5, b0 = R.b[0] + (R.b[1] - R.b[0]) * u, a0 = R.a * D + sin(u * PI) * (R.obluk ?? 0) + (T.r() - 0.5) * 0.004, L = R.dlzka * (1 + (T.r() - 0.5) * 0.08) * (1 - (R.kratsie ?? 0) * u), m = R.kusy ?? 3, P = [], N = []; let x0 = null;
    for (let i = 0; i <= m; i++) { const t = i / m, a = a0 + L * t, b = b0 * (1 - R.zbieha * t), y = S[0] + A[0] * a + B[0] * b, z = S[1] + A[1] * a + B[1] * b, x = bok(f, y, z) ?? max(xs, (x0 ?? 0.05) * 0.86); x0 = x; P.push(vec(s * (x + R.zdvih + t * 0.003), y, z)); kolmica(f, k0.set(x, y, z), N0); N.push(vec(s * max(0.35, N0.x), N0.y * 0.8, N0.z * 0.5).normalize()); }
    T.pero(P, N, { ...R, farba: (t) => R.farba(k, t), jas: 0.95 + T.r() * 0.1 });
  }
}
/** Roztiahnuté krídlo pozdĺž +x: letky od zápästia do vejára, rad pri tele a krytie na hornej strane. */
export function roztiahnute(T, { dlzka: L, sirka: W, letka, rameno, kryt, rucne = 7, laktove = 6 }) {
  const hore = vec(0, 1, 0), prednej = (u) => W * (0.34 + sin(min(1, u * 1.6) * PI) * 0.12) - max(0, u - 0.5) * W * 0.5, rovno = (x, z, a, d, y, o) => { const P = [], N = []; for (let i = 0; i <= 3; i++) { const t = i / 3; P.push(vec(x + sin(a) * d * t, y + sin(t * PI) * 0.006 - t * 0.003, z - cos(a) * d * t)); N.push(hore); } T.pero(P, N, { ...o, jas: 0.94 + T.r() * 0.12 }); };
  for (let k = 0; k < laktove; k++) { const u = k / laktove * 0.52; rovno(u * L, prednej(u) - W * 0.12, 0.05 + u * 0.35, W * 0.92, 0.002 + k * 0.0006, { w: L * 0.062, spic: 0.7, farba: (t) => letka(0, t) }); }
  for (let k = 0; k < rucne; k++) { const u = k / (rucne - 1); rovno(L * (0.48 + u * 0.1), prednej(0.5 + u * 0.1) - W * 0.1, 0.3 + u * 1.02, W * 0.95 + u * (L * 0.44 - W * 0.45), 0.006 - k * 0.0005, { w: L * 0.045, spic: 0.55, farba: (t) => letka(1, t) }); }
  for (let k = 0; k < 9; k++) { const u = k / 9 * 0.66; rovno(u * L, prednej(u) - W * 0.05, 0.1 + u * 0.9, W * 0.5, 0.009, { w: L * 0.052, spic: 0.45, farba: (t) => kryt(t) }); }
  for (let k = 0; k < 8; k++) { const u = k / 8 * 0.62; rovno(u * L, prednej(u) + W * 0.06, 0.1 + u * 0.8, W * 0.3, 0.013, { w: L * 0.055, spic: 0.3, farba: (t) => rameno(t) }); }
  T.rura([[-0.01, 0.002, W * 0.3, 0.016, 0.01], [L * 0.28, 0.004, prednej(0.28) + W * 0.02, 0.012, 0.008], [L * 0.55, 0.003, prednej(0.55), 0.007, 0.005], [L * 0.68, 0.002, prednej(0.68) - W * 0.02, 0.003, 0.003]], 6, () => rameno(0.5));
}
/** Noha od `y` po zem s tromi prstami dopredu a jedným dozadu. */
export function noha(T, [x, y, z], { r, prst, farba, pazur, tmava = farba, z1 = z, kolko = 5 }) {
  const B = []; for (let i = 0; i <= kolko; i++) { const t = i / kolko; B.push([x, y + (r * 0.9 - y) * t, z + (z1 - z) * t, r * (1.05 - sin(t * PI) * 0.18), r * 1.1]); } let i = 0; T.rura(B, 6, () => (i++ % 12 < 6 ? farba : tmava));
  for (const [a, k] of [[0, 1], [0.6, 0.85], [-0.6, 0.85], [PI - Math.sign(x) * 0.25, 0.6]]) { const d = prst * k, p = (t, h, w) => [x + sin(a) * d * t, h, z1 + cos(a) * d * t, r * w, r * w * 0.85]; let j = 0; T.rura([p(0, r * 1.1, 0.95), p(0.3, r * 1.25, 0.85), p(0.65, r * 0.8, 0.8), p(1, r * 0.7, 0.6)], 6, () => (j++ % 12 < 6 ? farba : tmava)); T.rura([p(0.97, r * 0.75, 0.5), p(1.15, r * 0.75, 0.3), p(1.3, r * 0.2, 0.08)], 5, () => pazur); }
}
/** Lesklé oko s farebným krúžkom a odleskom. Polomer `r`, poloha na povrchu `f` podľa výšky a hĺbky. */
export function oko(T, f, s, [y, z], r, { kruh, okraj }) { const x = bok(f, y, z) ?? 0.03, e = x - r * 0.25, k = okraj ? 1.28 : 1; if (okraj) T.gula([s * (e - r * 0.12), y, z], [r * 0.6, r * k, r * k], okraj, 12); if (kruh) { T.gula([s * e, y, z], [r * 0.66, r, r], kruh, 12); T.gula([s * (e + r * 0.3), y, z], [r * 0.5, r * 0.62, r * 0.62], '#07070a', 10); } else T.gula([s * e, y, z], [r * 0.7, r, r], '#07070a', 12); T.gula([s * (e + r * 0.56), y + r * 0.36, z + r * 0.32], [r * 0.22, r * 0.24, r * 0.24], '#f4f6fa', 6); }
/** Zobák z hornej a dolnej polovice; `dole` je zahnutie špičky. */
export function zobak(T, [y, z], { dlzka: L, sirka: w, vyska: h, dole = 0.15, farba, konc = farba, rozchod = 0 }) {
  const pol = (y0, L, w, h, d, n) => { const B = []; for (let i = 0; i <= n; i++) { const t = i / n, q = max(0.06, 1 - t ** 1.35); B.push([0, y0 - d * L * t * t, z - L * 0.12 + L * 1.12 * t, w * q, h * q]); } T.rura(B, 8, (t) => mix(farba, konc, hladko(0.4, 1, t))); };
  pol(y, L, w, h, dole, 5); pol(y - h * 0.75 - rozchod, L * 0.84, w * 0.82, h * 0.55, dole * 0.35, 4);
}
