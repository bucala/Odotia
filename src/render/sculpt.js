import * as THREE from 'three';
import { noise, smooth } from '../core/math.js';
import { simplify } from './lod.js';

/** Mriežka srsti podľa vzdialenosti: pod vlasom redšiu sieť nevidno. */
export const FUR = [0, 0.012, 0.018, 0.03];

/** Modelovanie z hladko spojených tvarov. Tvar: { a:[x,y,z], b?, r, r2?, s?:[sx,sy,sz], bone, k? } – elipsoid alebo kužeľová kapsula. */
const KROK = 16;
/** Tvary v jednom poli čísel: stavba tela sa ich pýta milióny ráz, čítanie objektov a `Math.hypot` by ju spomalili niekoľkonásobne. */
function naplocho(prims, k) {
  const F = new Float64Array(prims.length * KROK); prims.forEach((p, i) => { const o = i * KROK, [sx, sy, sz] = p.s ?? [1, 1, 1]; F[o] = p.b ? 1 : 0; F[o + 1] = p.a[0]; F[o + 2] = p.a[1]; F[o + 3] = p.a[2]; F[o + 7] = p.r; F[o + 14] = p.k ?? k; F[o + 15] = p.cut ? 1 : 0; if (p.b) { const dx = p.b[0] - p.a[0], dy = p.b[1] - p.a[1], dz = p.b[2] - p.a[2]; F[o + 4] = dx; F[o + 5] = dy; F[o + 6] = dz; F[o + 8] = (p.r2 ?? p.r) - p.r; F[o + 9] = dx * dx + dy * dy + dz * dz; } else { F[o + 10] = sx; F[o + 11] = sy; F[o + 12] = sz; F[o + 13] = Math.min(sx, sy, sz); } }); return F;
}
function vzdial(F, o, x, y, z) {
  const u = x - F[o + 1], v = y - F[o + 2], w = z - F[o + 3], r = F[o + 7];
  if (F[o]) { const dx = F[o + 4], dy = F[o + 5], dz = F[o + 6]; let t = (u * dx + v * dy + w * dz) / F[o + 9]; if (!(t > 0)) t = 0; else if (t > 1) t = 1; const a = u - dx * t, b = v - dy * t, c = w - dz * t; return Math.sqrt(a * a + b * b + c * c) - (r + F[o + 8] * t); }
  const sx = F[o + 10], sy = F[o + 11], sz = F[o + 12], a = u / sx, b = v / sy, c = w / sz, l = Math.sqrt(a * a + b * b + c * c); if (l < 1e-6) return -r * F[o + 13]; const d = a / sx, e = b / sy, f = c / sz; return (l * (l - r)) / Math.sqrt(d * d + e * e + f * f);
}
export function field(prims, k = 0.02) {
  const F = naplocho(prims, k), N = F.length; return (x, y, z) => { let d = 1e3; for (let o = 0; o < N; o += KROK) { const q = vzdial(F, o, x, y, z), kk = F[o + 14]; if (F[o + 15]) { const h = 1 - Math.abs(-q - d) / kk; if (-q > d) d = -q; if (h > 0) d += h * h * kk * 0.25; continue; } const h = 1 - Math.abs(d - q) / kk; if (q < d) d = q; if (h > 0) d -= h * h * kk * 0.25; } return d; };
}

/** Surface nets: hladká sieť nulovej hladiny + váhy kostí podľa najbližších tvarov. */
function* tvaruj(prims, bones, { cell = 0.008, k, soft = 0.012 } = {}) {
  const f = field(prims, k), VS = naplocho(prims, k ?? 0.02), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const p of prims) if (!p.cut) for (const q of [p.a, p.b ?? p.a]) for (let i = 0; i < 3; i++) { const r = Math.max(p.r, p.r2 ?? 0) * (p.s?.[i] ?? 1) + cell * 2; lo[i] = Math.min(lo[i], q[i] - r); hi[i] = Math.max(hi[i], q[i] + r); }
  const n = lo.map((v, i) => Math.ceil((hi[i] - v) / cell) + 1), [nx, ny, nz] = n, D = new Float32Array(nx * ny * nz).fill(1), at = (i, j, l) => i + nx * (j + ny * l);
  // Hrubá mriežka preskočí prázdny priestor a v každom bloku si zapamätá iba tvary, ktoré doň môžu zasiahnuť.
  const S = 4, bx = Math.ceil(nx / S), by = Math.ceil(ny / S), near = [], half = cell * S * 1.9, base = k ?? 0.02;
  for (let l = 0; l < nz; l += S) { yield; for (let j = 0; j < ny; j += S) for (let i = 0; i < nx; i += S) {
    const X = lo[0] + (i + S / 2) * cell, Y = lo[1] + (j + S / 2) * cell, Z = lo[2] + (l + S / 2) * cell, c = f(X, Y, Z), far = Math.abs(c) > half; let g = f;
    if (!far) { const few = prims.filter((p, ip) => { const q = vzdial(VS, ip * KROK, X, Y, Z), m = half * 1.6 + (p.k ?? base); return p.cut ? q < m : q < c + m + half; }); g = field(few, k); near[i / S + bx * (j / S + by * (l / S))] = [g, few, naplocho(few, base)]; }
    for (let c3 = l; c3 < Math.min(nz, l + S); c3++) for (let b = j; b < Math.min(ny, j + S); b++) for (let a = i; a < Math.min(nx, i + S); a++) D[at(a, b, c3)] = far ? c : g(lo[0] + a * cell, lo[1] + b * cell, lo[2] + c3 * cell);
  } }
  const local = (x, y, z) => near[Math.floor((x - lo[0]) / cell / S) + bx * (Math.floor((y - lo[1]) / cell / S) + by * Math.floor((z - lo[2]) / cell / S))] ?? [f, prims, VS];
  const id = new Int32Array(D.length).fill(-1), P = [], I = [], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], v = new Float32Array(8);
  for (let l = 0; l < nz - 1; l++) { if (l % 8 === 0) yield; for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { let m = 0; for (let c = 0; c < 8; c++) { v[c] = D[at(i + (c & 1), j + ((c >> 1) & 1), l + (c >> 2))]; if (v[c] < 0) m |= 1 << c; } if (!m || m === 255) continue; let x = 0, y = 0, z = 0, e = 0; for (const [a, b] of E) if ((v[a] < 0) !== (v[b] < 0)) { const t = v[a] / (v[a] - v[b]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; e++; } id[at(i, j, l)] = P.length / 3; P.push(lo[0] + (i + x / e) * cell, lo[1] + (j + y / e) * cell, lo[2] + (l + z / e) * cell); } }
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; flip ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c); };
  for (let l = 1; l < nz - 1; l++) { if (l % 16 === 0) yield; for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const d = D[at(i, j, l)] < 0; if (d !== D[at(i + 1, j, l)] < 0) quad(id[at(i, j - 1, l - 1)], id[at(i, j, l - 1)], id[at(i, j, l)], id[at(i, j - 1, l)], d); if (d !== D[at(i, j + 1, l)] < 0) quad(id[at(i - 1, j, l - 1)], id[at(i - 1, j, l)], id[at(i, j, l)], id[at(i, j, l - 1)], d); if (d !== D[at(i, j, l + 1)] < 0) quad(id[at(i - 1, j - 1, l)], id[at(i, j - 1, l)], id[at(i, j, l)], id[at(i - 1, j, l)], d); } }
  const N = P.length / 3, nr = new Float32Array(N * 3), si = new Uint16Array(N * 4), sw = new Float32Array(N * 4), h = cell * 0.6;
  for (let i = 0; i < N; i++) { if (i % 400 === 0) yield; let x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; const [e, few, vs] = local(x, y, z); let a = e(x + h, y, z) - e(x - h, y, z), b = e(x, y + h, z) - e(x, y - h, z), c = e(x, y, z + h) - e(x, y, z - h); const q = Math.hypot(a, b, c) || 1; nr.set([a / q, b / q, c / q], i * 3); const W = {}; for (let j = 0; j < few.length; j++) { const p = few[j]; if (!p.bone) continue; const w = Math.exp(-Math.max(0, vzdial(vs, j * KROK, x, y, z)) / soft); W[p.bone] = Math.max(W[p.bone] ?? 0, w); } const t = Object.entries(W).sort((u, w) => w[1] - u[1]).slice(0, 4), s = t.reduce((u, w) => u + w[1], 0); t.forEach(([bn, w], j) => { si[i * 4 + j] = bones[bn].i; sw[i * 4 + j] = w / s; }); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nr, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(N * 2), 2)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setIndex(I); return g;
}

/** Telo naraz, alebo počas `poCastiach` rozdelené na viac snímok. */
export function sculpt(...a) {
  if (PLAN) { const g = PLAN.hotove[PLAN.i++]; if (g) return g.clone(); PLAN.praca = tvaruj(...a); throw CAKAJ; }
  const G = tvaruj(...a); let k; do k = G.next(); while (!k.done); return k.value;
}
const CAKAJ = { cakaj: true }; let PLAN = null;
/** Vyrobí model po kúskoch: výroba sa pri každom ešte nehotovom tele preruší, telo sa vytvaruje cez viac snímok a výroba sa zopakuje s ním. */
export function* poCastiach(vyrob) {
  const plan = { hotove: [], i: 0, praca: null }; for (;;) { plan.i = 0; PLAN = plan; try { return vyrob(); } catch (e) { if (e !== CAKAJ) throw e; } finally { PLAN = null; } yield; plan.hotove.push(yield* plan.praca); yield; }
}

/** Vrstvená srsť: kópie povrchu posunuté po normále, v každej ostanú len dlhšie chlpy. style(x,y,z,n) → { c, len, comb:[x,y,z] } */
export function furShells(g, style, layers = 14) {
  const p = g.attributes.position, n = g.attributes.normal, N = p.count, out = new THREE.BufferGeometry(), rep = (a, T) => { const r = new T(a.length * layers); for (let l = 0; l < layers; l++) r.set(a, l * a.length); return r; }, col = new Float32Array(N * 3), comb = new Float32Array(N * 4), sh = new Float32Array(N * layers), idx = new Uint32Array(g.index.count * layers);
  for (let i = 0; i < N; i++) { const s = style(p.getX(i), p.getY(i), p.getZ(i), [n.getX(i), n.getY(i), n.getZ(i)]); col.set([s.c.r, s.c.g, s.c.b], i * 3); comb.set([...s.comb, s.len], i * 4); }
  const step = layers % 3 ? 9 : 7, order = Array.from({ length: layers }, (_, l) => (l * step + layers - 1) % layers); for (let l = 0; l < layers; l++) { sh.fill((order[l] + 1) / layers, l * N, (l + 1) * N); for (let i = 0; i < g.index.count; i++) idx[l * g.index.count + i] = g.index.getX(i) + l * N; }
  const sparse = FUR.slice(1).map((c) => { const ix = simplify(g, c), a = new Uint32Array(ix.length * layers); for (let l = 0; l < layers; l++) for (let i = 0; i < ix.length; i++) a[l * ix.length + i] = ix[i] + l * N; return [new THREE.BufferAttribute(a, 1), ix.length]; });
  for (const [k, s, T] of [['position', 3, Float32Array], ['normal', 3, Float32Array], ['skinIndex', 4, Uint16Array], ['skinWeight', 4, Float32Array]]) out.setAttribute(k, new THREE.BufferAttribute(rep(g.attributes[k].array, T), s)); out.setAttribute('color', new THREE.BufferAttribute(rep(col, Float32Array), 3)); out.setAttribute('aComb', new THREE.BufferAttribute(rep(comb, Float32Array), 4)); out.setAttribute('aSh', new THREE.BufferAttribute(sh, 1)); out.setIndex(new THREE.BufferAttribute(idx, 1)); out.userData.noShadow = true; out.userData.shells = [layers, [[out.index, g.index.count], ...sparse]]; // poradie vrstiev je premiešané, takže zďaleka stačí kresliť len prvých pár
  return out;
}
export function furMaterial(density = 620) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0 }), u = { uFlash: { value: new THREE.Color(0, 0, 0) }, uGlow: { value: 1 }, uFade: { value: 1 }, uDen: { value: density } };
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, m.userData.u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aComb; attribute float aSh; varying float vSh; varying vec3 vRP,vRN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSh=aSh; vRP=position; vRN=normal; transformed+=(normal*(1.-aSh*.35)+aComb.xyz*aSh*1.1)*aComb.w*aSh;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vSh; varying vec3 vRP,vRN; uniform vec3 uFlash; uniform float uFade,uDen; float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}')
      .replace('#include <color_fragment>', `#include <color_fragment>
 vec3 an=abs(vRN); vec2 q=(an.y>an.x&&an.y>an.z?vRP.xz:an.x>an.z?vRP.zy:vRP.xy)*uDen; vec2 ce=floor(q),fr=fract(q)-.5; float r1=hs(ce),r2=hs(ce+17.3); float clump=hs(floor(q*.16+r1*.7)); float L=.35+.65*r1*(.65+.35*clump); if(vSh>L||length(fr+(vec2(r2,r1)-.5)*.5)>.62*(1.-vSh/L*.72)||uFade<.5&&r2>.25) discard;
 diffuseColor.rgb*=mix(.42,1.22,pow(vSh,.75))*(.8+.4*r2);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=uFlash+diffuseColor.rgb*pow(1.-abs(dot(normalize(vViewPosition),normal)),3.)*.35;'); };
  m.customProgramCacheKey = () => 'odotia-fur'; m.userData.u = u; return m;
}
export { noise, smooth };
