import * as THREE from 'three';
import binUrl from '../assets/humans/humans.bin?url'; import hairUrl from '../assets/humans/hair.webp'; import sf from '../assets/humans/skin_f.webp'; import sm from '../assets/humans/skin_m.webp'; import smm from '../assets/humans/skin_mm.webp'; import smo from '../assets/humans/skin_mo.webp'; import sfo from '../assets/humans/skin_fo.webp';
import { kus } from './kusy.js'; import { grab } from '../core/net.js';

/** Ľudské tvary (MakeHuman, CC0) pripravené skriptom tools/bake_humans.py. */
const SKINS = { f: sf, m: sm, mm: smm, mo: smo, fo: sfo }, TYPES = { uint16: Uint16Array, int16: Int16Array, uint8: Uint8Array }, tex = {};
let H = null, buf = null, pending = null;
async function bytes(url) { if (!url.startsWith('data:')) return new Uint8Array(await grab(url)); const s = atob(url.slice(url.indexOf(',') + 1)), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; }
const image = async (url, srgb = true) => { const own = url.startsWith('data:') ? null : URL.createObjectURL(new Blob([await grab(url)], { type: 'image/webp' })); try { return await picture(own ?? url, srgb); } finally { if (own) URL.revokeObjectURL(own); } };
const picture = (url, srgb) => new Promise((ok, no) => new THREE.TextureLoader().load(url, (t) => { t.flipY = false; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; ok(t); }, undefined, no));
export function loadHumans() {
  return (pending ??= (async () => {
    const raw = bytes(binUrl).then((b) => new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    const [b, hair, ...skins] = await Promise.all([raw, image(hairUrl), ...Object.values(SKINS).map((u) => image(u))]);
    const n = new DataView(b).getUint32(0, true); H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); buf = b; H.base = 4 + n; tex.hair = hair; Object.keys(SKINS).forEach((k, i) => (tex[k] = skins[i]));
  })().catch((e) => { pending = null; throw e; }));
}
const arr = (k) => { const e = H.index[k]; if (!e) throw new Error(`Chýba ${k}`); return new TYPES[e[2]](buf.slice(H.base + e[0], H.base + e[0] + e[1] * TYPES[e[2]].BYTES_PER_ELEMENT)); };
const pos = (k) => { const a = arr(k), f = new Float32Array(a.length); for (let i = 0; i < f.length; i++) f[i] = a[i] / 32767 * 2.2; return f; };
export const headInfo = (id) => H.chars[id];
const shared = {};

/** Normály spočítané cez spoločné body, aby na UV švoch nebola hrana. */
function weldNormals(p, idx, weld) {
  const n = new Float32Array(p.length), acc = new Float32Array(p.length), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < idx.length; i += 3) { const [x, y, z] = [idx[i], idx[i + 1], idx[i + 2]]; a.fromArray(p, x * 3); b.fromArray(p, y * 3).sub(a); c.fromArray(p, z * 3).sub(a); b.cross(c); for (const v of [x, y, z]) { const w = weld ? weld[v] : v; acc[w * 3] += b.x; acc[w * 3 + 1] += b.y; acc[w * 3 + 2] += b.z; } }
  for (let i = 0; i < p.length / 3; i++) { const w = weld ? weld[i] : i; a.fromArray(acc, w * 3).normalize().toArray(n, i * 3); } return n;
}
const remap = (bones, si) => { const m = H.bones.map((n) => bones[n].i), o = new Uint16Array(si.length); for (let i = 0; i < si.length; i++) o[i] = m[si[i]]; return o; };

/** Pleť hlavy, krku a rúk s výrazmi tváre. */
export const skinGeometry = (...a) => kus(() => plet(...a), true);
function plet(id, bones, { hands = true, head = true, cut, makeup, beard } = {}) {
  const S = (shared.hi ??= { uv: arr('hi.uv'), idx: arr('hi.idx'), si: arr('hi.si'), sw: arr('hi.sw'), reg: arr('hi.reg'), weld: arr('hi.weld'), morphs: ['blink', 'open', 'smile', 'angry', 'brow'].map((k) => { const a = arr('morph.' + k), f = new Float32Array(a.length); for (let i = 0; i < f.length; i++) f[i] = a[i] / 20000; return f; }) });
  const p = pos(id + '.hi'), n = weldNormals(p, S.idx, S.weld), idx = []; const ok = (v) => { const r = S.reg[v]; if (r === 6 || r === 5) return hands && (hands === true || (p[v * 3] > 0) === (hands === 'L')) && (r === 6 || p[v * 3 + 1] < 1.07); return head && !(cut && cut(p[v * 3], p[v * 3 + 1], p[v * 3 + 2])); };
  for (let i = 0; i < S.idx.length; i += 3) if (ok(S.idx[i]) && ok(S.idx[i + 1]) && ok(S.idx[i + 2])) idx.push(S.idx[i], S.idx[i + 1], S.idx[i + 2]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.BufferAttribute(S.uv, 2, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(remap(bones, S.si), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(S.sw, 4, true)); g.setIndex(idx);
  if (beard) { const lip = H.chars[id].eye[1] - 0.077, m = new Float32Array(p.length / 3 * 2), sm = THREE.MathUtils.smoothstep; for (let i = 0; i < p.length / 3; i++) { const x = Math.abs(p[i * 3]), y = p[i * 3 + 1] - lip; if (p[i * 3 + 2] < -0.01) continue; const chin = sm(0.004 + Math.max(0, x - 0.026) * 0.9 - y, -0.004, 0.008) * sm(y, -0.1, -0.068) * (1 - sm(0.012 - Math.hypot(x * 0.4, y), 0, 0.004)), lipHair = sm(0.036 - x, 0, 0.012) * sm(y, 0.008, 0.012) * (1 - sm(y, 0.018, 0.024)); m[i * 2 + 1] = -Math.max(chin, lipHair); } g.setAttribute('aMk', new THREE.BufferAttribute(m, 2)); } /* tieň brady na koži */
  if (makeup) { const [, ey] = H.chars[id].eye, m = new Float32Array(p.length / 3 * 2), G = (a, b) => Math.exp(-(a * a + b * b)); for (let i = 0; i < p.length / 3; i++) { const x = Math.abs(p[i * 3]), y = p[i * 3 + 1]; if (p[i * 3 + 2] < 0.03) continue; m[i * 2] = THREE.MathUtils.smoothstep(1.25 - Math.hypot(x / 0.027, (y - ey + 0.0755) / 0.0125), 0, 0.5); m[i * 2 + 1] = G((x - 0.043) / 0.02, (y - ey + 0.04) / 0.017); } g.setAttribute('aMk', new THREE.BufferAttribute(m, 2)); }
  if (head) { g.morphAttributes.position = S.morphs.map((m) => new THREE.BufferAttribute(m, 3)); g.morphTargetsRelative = true; } return compact(g);
}
function compact(g) { // vyhodí nepoužité body
  const idx = g.index.array, N = g.attributes.position.count, map = new Int32Array(N).fill(-1); let n = 0; const o = new Uint16Array(idx.length); for (let i = 0; i < idx.length; i++) { if (map[idx[i]] < 0) map[idx[i]] = n++; o[i] = map[idx[i]]; }
  const cp = (a) => { const s = a.itemSize, r = new a.array.constructor(n * s); for (let i = 0; i < N; i++) if (map[i] >= 0) for (let k = 0; k < s; k++) r[map[i] * s + k] = a.array[i * s + k]; return new THREE.BufferAttribute(r, s, a.normalized); };
  for (const k in g.attributes) g.setAttribute(k, cp(g.attributes[k])); if (g.morphAttributes.position) g.morphAttributes.position = g.morphAttributes.position.map(cp); g.setIndex(new THREE.BufferAttribute(o, 1)); return g;
}
const low = () => (shared.low ??= { idx: arr('low.idx'), si: arr('low.si'), sw: arr('low.sw'), reg: arr('low.reg') });
/** Základ odevu: telo odsadené smerom von. off(x,y,z,reg) vracia hrúbku alebo null, ak tam odev nie je. */
export const garment = (...a) => kus(() => odev(...a), true);
function odev(id, bones, off, div = 0) {
  let S = low(), p = pos(id + '.low'), n = weldNormals(p, S.idx); if (div) [S, p, n] = refine(S, p, n, div, off); const N = p.length / 3, d = new Array(N), idx = [];
  for (let i = 0; i < N; i++) d[i] = off(p[i * 3], p[i * 3 + 1], p[i * 3 + 2], S.reg[i], n[i * 3 + 2]);
  for (let i = 0; i < S.idx.length; i += 3) { const a = S.idx[i], b = S.idx[i + 1], c = S.idx[i + 2]; if (d[a] !== null && d[b] !== null && d[c] !== null) idx.push(a, b, c); }
  for (let i = 0; i < N; i++) { const t = d[i] ?? 0; for (let k = 0; k < 3; k++) p[i * 3 + k] += n[i * 3 + k] * t; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(weldNormals(p, S.idx), 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(remap(bones, S.si), 4)); const w = new Float32Array(S.sw.length); for (let i = 0; i < w.length; i++) w[i] = S.sw[i] / 255; g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4)); g.setIndex(idx); compact(g); const c = g.attributes.position.count, uv = new Float32Array(c * 2); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}
/** Zjemní trojuholníky odevu, aby vzory a okraje boli ostré; zakrivenie dopočíta z normál. */
function refine(S, p, n, div, off) {
  let P = [...p], Nn = [...n], SI = [...S.si], SW = [...S.sw], R = [...S.reg], I = []; const near = (v) => off(P[v * 3], P[v * 3 + 1], P[v * 3 + 2], R[v], Nn[v * 3 + 2]) !== null; for (let i = 0; i < S.idx.length; i += 3) if (near(S.idx[i]) || near(S.idx[i + 1]) || near(S.idx[i + 2])) I.push(S.idx[i], S.idx[i + 1], S.idx[i + 2]);
  for (let q = 0; q < div; q++) {
    const E = new Map(), O = [], mid = (a, b) => { const k = a < b ? a * 1e6 + b : b * 1e6 + a; let m = E.get(k); if (m !== undefined) return m; m = P.length / 3; E.set(k, m); const pa = [], na = [0, 0, 0]; let ha = 0, hb = 0; for (let c = 0; c < 3; c++) { const e = P[b * 3 + c] - P[a * 3 + c]; ha += e * Nn[a * 3 + c]; hb -= e * Nn[b * 3 + c]; } for (let c = 0; c < 3; c++) { pa.push((P[a * 3 + c] + P[b * 3 + c]) / 2 - (ha * Nn[a * 3 + c] + hb * Nn[b * 3 + c]) * 0.125); na[c] = Nn[a * 3 + c] + Nn[b * 3 + c]; } const l = Math.hypot(...na) || 1; P.push(...pa); Nn.push(na[0] / l, na[1] / l, na[2] / l); R.push(R[a]); const w = new Map(); for (const v of [a, b]) for (let c = 0; c < 4; c++) w.set(SI[v * 4 + c], (w.get(SI[v * 4 + c]) ?? 0) + SW[v * 4 + c] / 2); const t = [...w].sort((x, y) => y[1] - x[1]).slice(0, 4); while (t.length < 4) t.push([0, 0]); const sm = t.reduce((x, y) => x + y[1], 0) || 1; for (const [i, v] of t) { SI.push(i); SW.push(v / sm * 255); } return m; };
    for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i], I[i + 1], I[i + 2]], x = mid(a, b), y = mid(b, c), z = mid(c, a); O.push(a, x, z, x, b, y, z, y, c, x, y, z); } I = O;
  }
  return [{ idx: I, si: SI, sw: SW, reg: R }, Float32Array.from(P), Float32Array.from(Nn)];
}
/** Telo s normálami; body sú aj zoradené podľa výšky, takže najbližší sa nehľadá v celej postave. */
function skinned(id) { const k = '$' + id; return (shared[k] ??= (() => { const p = pos(id + '.low'); return { p, n: weldNormals(p, low().idx), y: Uint32Array.from({ length: p.length / 3 }, (_, i) => i * 3).sort((a, b) => p[a + 1] - p[b + 1]) }; })()); }
/** Posunie body dielu von z tela, aby odev spod neho nepresvital. */
export function drape(g, id, gap) {
  const h = kus(() => { posun(g, id, gap); return [g.attributes.position, g.attributes.normal].map((a) => a.array.slice()); }); g.attributes.position.array.set(h[0]); if (g.attributes.normal) g.attributes.normal.array.set(h[1]); else g.computeVertexNormals(); return g;
}
function posun(g, id, gap) {
  const S = low(), B = skinned(id), P = B.p, Y = B.y, p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); for (let it = 0; it < 2; it++) { let b = 0.0081, m = -1; let lo = 0, hi = Y.length; while (lo < hi) { const c = (lo + hi) >> 1; if (P[Y[c] + 1] < v.y - 0.0901) lo = c + 1; else hi = c; } for (; lo < Y.length; lo++) { const j = Y[lo], dy = P[j + 1] - v.y; if (dy > 0.09) break; const d = (P[j] - v.x) ** 2 + dy * dy + (P[j + 2] - v.z) ** 2; if (d < b || (d === b && j < m)) { b = d; m = j; } } if (m < 0 || S.reg[m / 3] === 6) break; const h = (v.x - P[m]) * B.n[m] + (v.y - P[m + 1]) * B.n[m + 1] + (v.z - P[m + 2]) * B.n[m + 2]; if (h >= gap) break; v.x += B.n[m] * (gap - h); v.y += B.n[m + 1] * (gap - h); v.z += B.n[m + 2] * (gap - h); } p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g;
}
/** Predná (alebo zadná) plocha trupu v bode x,y – na výšivky a spony. */
export const surfaceZ = (...a) => kus(() => plocha(...a));
function plocha(id, x, y, side = 1) { const S = low(), B = skinned(id); let sw = 0, sz = 0; for (let j = 0; j < B.p.length; j += 3) { if (B.p[j + 2] * side < 0 || S.reg[j / 3] > 4) continue; const d = (B.p[j] - x) ** 2 + (B.p[j + 1] - y) ** 2; if (d < 0.0036) { const w = 1 / (d + 0.0001) ** 1.5; sw += w; sz += w * B.p[j + 2]; } } return sw ? sz / sw : 0.1 * side; }
/** Hrubé pancierové rukavice / vlastná farba rúk z podrobnej siete. */
export function handGeometry(id, bones, t = 0.006, which = true) { const g = skinGeometry(id, bones, { head: false, hands: which }), p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * t, p.getY(i) + n.getY(i) * t, p.getZ(i) + n.getZ(i) * t); const w = g.attributes.skinWeight, f = new Float32Array(w.array.length); for (let i = 0; i < f.length; i++) f[i] = w.array[i] / 255; g.setAttribute('skinWeight', new THREE.BufferAttribute(f, 4)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(p.count * 2), 2)); return g; }

/** Vlasy, obočie, riasy, oči a fúzy v jednej sieti s jedným atlasom. */
export const hairGeometry = (id, bones, h = {}) => { const fuzy = h.beard && kus(() => beardCards(id, h.beard)); return kus(() => vlasy(id, bones, h, fuzy), true); };
function vlasy(id, bones, { hair = '#8a5a30', back = 0, brow, eye = 0, beard, noHair, style, wig, eyeGlow, lash = 1, tip } = {}, fuzy) {
  const P = [], U = [], C = [], I = [], SI = [], SW = [], M = [], F = [], top = H.chars[id].eye[1] + 0.13, info = H.chars[id], col = new THREE.Color(), head = bones.head.i, neck = bones.neck.i, chest = bones.chest.i, bl = arr('lash.blink');
  const add = (p, uv, idx, color, { gloss = 0, bone = head, fn, blink, glow = 0 } = {}) => { const o = P.length / 3, c = new THREE.Color(color); for (let i = 0; i < p.length; i += 3) { P.push(p[i], p[i + 1], p[i + 2]); col.copy(c); if (fn) fn(col, p[i], p[i + 1], p[i + 2]); C.push(col.r, col.g, col.b); M.push(gloss, glow); F.push(p[i], p[i + 1] - top, p[i + 2] + 0.02); const w = typeof bone === 'function' ? bone(p[i], p[i + 1], p[i + 2]) : [bone, bone, 0]; SI.push(w[0], w[1], 0, 0); SW.push(1 - w[2], w[2], 0, 0); if (blink) B.push(blink[i] / 20000, blink[i + 1] / 20000, blink[i + 2] / 20000); else B.push(0, 0, 0); } for (const v of uv) U.push(v); for (const v of idx) I.push(v + o); };
  const B = []; const norm = (a) => Float32Array.from(a, (v) => v / 65535), mop = wig ?? id, hs = style ?? H.chars[mop].hair; // wig: vlasy z inej hlavy rovnakých mier
  const hp = !noHair && hs && pos(mop + '.hair'); if (hp && back) for (let i = 0; i < hp.length; i += 3) { const k = THREE.MathUtils.smoothstep(1.56 - hp[i + 1], 0, 0.2); hp[i + 2] -= back * k; hp[i] *= 1 + k * 0.1; }
  if (hp) add(hp, norm(arr(hs + '.uv')), arr(hs + '.idx'), hair, { bone: (x, y) => (y > 1.56 ? [head, neck, 0] : [head, chest, Math.min(0.85, (1.56 - y) * 5)]), fn: tip && ((c, x, y) => c.lerp(new THREE.Color(tip), THREE.MathUtils.smoothstep(1.66 - y, 0, 0.3))) });
  add(pos(id + '.brow'), norm(arr(info.brow + '.uv')), arr(info.brow + '.idx'), brow ?? hair);
  if (lash) add(pos(id + '.lash'), norm(arr('lash.uv')), arr('lash.idx'), '#120c0a', { blink: bl });
  const eu = norm(arr('eyes.uv')); for (let i = 0; i < eu.length; i += 2) { eu[i] += (eye % 2) * 0.125; eu[i + 1] += (eye >> 1) * 0.125; }
  add(pos(id + '.eyes'), eu, arr('eyes.idx'), eyeGlow ?? '#e6e2de', { gloss: 1, glow: eyeGlow ? 1.5 : 0, bone: (x) => [bones[x > 0 ? 'eyeL' : 'eyeR'].i, head, 0] });
  if (beard) { const g = fuzy; add(g.p, g.u, g.i, beard.color ?? hair, { bone: (x, y) => (y > 1.53 ? [head, neck, 0] : [head, chest, Math.min(0.6, (1.53 - y) * 3)]), fn: beard.tip && ((c, x, y) => c.lerp(new THREE.Color(beard.tip), THREE.MathUtils.smoothstep(1.6 - y, 0, beard.len))) }); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aG', new THREE.Float32BufferAttribute(M, 2)); g.setAttribute('aFlow', new THREE.Float32BufferAttribute(F, 3)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4)); g.setIndex(I); g.computeVertexNormals();
  g.morphAttributes.position = [new THREE.Float32BufferAttribute(B, 3), ...[1, 2, 3, 4].map((k) => browMorph(g, info, k))]; g.morphTargetsRelative = true; return g;
}
function browMorph(g, info, k) { // obočie, fúzy a brada nasledujú výraz tváre
  const p = g.attributes.position, a = new Float32Array(p.count * 3), [, ey] = info.eye; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (z < 0.05) continue; const eb = y > ey + 0.012 && y < ey + 0.045 && Math.abs(x) < 0.062; if (k === 3 && eb) { a[i * 3 + 1] = -0.0075 * (1 - Math.abs(x) * 9); a[i * 3 + 2] = 0.001; } if (k === 4 && eb) a[i * 3 + 1] = 0.007; if (k === 1 && y < ey - 0.085) a[i * 3 + 1] = -0.012 * Math.min(1, (ey - 0.085 - y) * 40); } return new THREE.BufferAttribute(a, 3);
}
function beardCards(id, { len = 0.12, width = 1, full = 1, mustache = 1, density = 1 }) {
  const hi = shared.hi, p = pos(id + '.hi'), n = weldNormals(p, hi.idx, hi.weld), [ex, ey] = H.chars[id].eye, P = [], U = [], I = []; const short = len < 0.05, more = short ? 4 : 3; /* veľa úzkych chumáčikov rôznej dĺžky; z malého počtu širokých boli cencúle a diery */ let seed = 7; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const lip = ey - 0.077, card = (x, y, z, nx, ny, nz, L, w, lane, side = 0) => { const o = P.length / 3, S = short ? 2 : 4; for (let j = 0; j <= S; j++) { const t = j / S, c = 1 - t, out = 0.35 * Math.sqrt(t), cx = x + nx * L * out + side * t * L - x * t * 0.55 * Math.min(1, L * 5) + Math.sin(t * 5 + lane * 2 + x * 90) * L * 0.035 * t, cy = y - L * (t * t * 0.75 + t * 0.25), cz = z + Math.max(nz, 0.15) * L * out * 0.75 + 0.003; const tx = nz, tz = -nx, q = Math.hypot(tx, tz) || 1, hw = w * (1 - t * 0.35); for (const s of [-1, 1]) { P.push(cx + tx / q * hw * s, cy, cz + tz / q * hw * s); U.push((lane + 0.5 + s * 0.46) / 16, 0.75 + (0.01 + t * 0.95) / 4); } if (j < S) { const a = o + j * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } } };
  for (let i = 0; i < p.length / 3; i++) { if (hi.reg[i] > 1) continue; const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2], ax = Math.abs(x), nz = n[i * 3 + 2]; if (z < 0.02 || nz < -0.35) continue; const jaw = lip - 0.004 + Math.max(0, (ax - 0.028)) * 0.85; const mouth = ax < 0.026 && y > lip - 0.013; if (y < jaw && !mouth && y > lip - 0.075 && z > 0.02 - full * 0.02) for (let q = 0; q < more; q++) { if (r() >= 0.55 * density) continue; const jx = (r() - 0.5) * 0.007, jy = (r() - 0.5) * 0.006; const front = THREE.MathUtils.smoothstep(z, 0.02, 0.09), L = len * (0.3 + 0.7 * front) * (1 - Math.min(0.75, (ax / 0.075) ** 1.6 * 0.7)) * (0.5 + r() * 0.62) * (y > lip - 0.02 ? 0.75 : 1); card(x + jx, y + jy, z - Math.abs(jx) * 0.4, n[i * 3], n[i * 3 + 1], nz, Math.max(0.014, L), (short ? 0.0046 : 0.0058 + len * 0.014) * width * (0.8 + r() * 0.5), (r() * 4) | 0); } }
  if (mustache) for (let i = -9; i <= 9; i++) { if (!i) continue; const s = Math.sign(i), a = Math.abs(i) / 9, y = lip + 0.0165 - a * 0.004, x = s * a * 0.03, z = zAt(p, x, y); for (let q = 0; q < 4; q++) card(x + (r() - 0.5) * 0.004, y + 0.001 - q * 0.0028, z + 0.0015 - q * 0.0003, s * 0.18, 0, 0.75, (0.011 + a * 0.012 + len * 0.055) * (0.8 + r() * 0.4), 0.0038, (r() * 4) | 0, s * (0.75 - a * 0.25)); } /* fúzy sú sčesané do strán a neprekrývajú ústa */
  return { p: P, u: U, i: I };
}
function zAt(p, x, y) { let b = 1e9, z = 0; for (let i = 0; i < p.length; i += 3) { if (p[i + 2] < 0.05) continue; const d = (p[i] - x) ** 2 + (p[i + 1] - y) ** 2; if (d < b - 1e-7) { b = d; z = p[i + 2]; } } return z; }

/** Stred ľavého oka na hlave danej postavy. */
export const oko = (id) => H.chars[id].eye;
const SKIN_FRAG = `
 #define LH(o) dot(texture2D(map,vMapUv+o).rgb,vec3(.35,.5,.15))*uBump
 float h0=LH(vec2(0.)),hx=LH(dFdx(vMapUv))-h0,hy=LH(dFdy(vMapUv))-h0; vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx); float dt=dot(sx,r1); vec3 gr=sign(dt)*(hx*r1+hy*r2); normal=normalize(abs(dt)*normal-gr);`;
const FX = '\n#include <dithering_fragment>';
/** Pleť: mäkký prechod svetla do tieňa, póry a vrásky z textúry, matný mastný lesk. */
/** Stará zahojená jazva cez ľavé obočie na líce. Je nakreslená v pokožke podľa pokojnej polohy tváre, preto sedí pri každom výraze. */
const JAZVA = `
#ifdef JAZVA
varying vec3 vJz; uniform vec2 uOko;
float jazva(vec3 p){ vec2 q=p.xy-uOko; float y=clamp(q.y,-.052,.056), k=(.056-y)/.108, x=mix(-.012,.02,k)+sin(k*6.3)*.0016+sin(y*520.)*.0003; float d=length(vec2(q.x-x,q.y-y)), w=.0015*(.45+.55*sin(3.1416*clamp(k*.92+.06,0.,1.))), a=max(fwidth(d),1e-5); float oci=smoothstep(.007,.012,abs(q.y+.002)); return (1.-smoothstep(w-a*.5,w+a*.5+.0016,d))*step(.03,p.z)*oci; }
#endif`;
export function skinMaterial(key, tint = '#ffffff', { rough = 0.52, bump = 0.012, veins = 0, lips = '#b8323c', stub = '#4a3020', jazva } = {}) {
  const m = new THREE.MeshStandardMaterial({ map: tex[key], color: tint, roughness: rough, metalness: 0, envMapIntensity: 0.75 }), u = { uFlash: { value: new THREE.Color(0, 0, 0) }, uGlow: { value: 1 }, uFade: { value: 1 }, uBump: { value: bump }, uVeins: { value: veins }, uLips: { value: new THREE.Color(lips) }, uStub: { value: new THREE.Color(stub) } };
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aMk; varying vec2 vMk;\n#ifdef JAZVA\nvarying vec3 vJz;\n#endif').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMk=aMk;\n#ifdef JAZVA\nvJz=position;\n#endif');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uFlash,uLips,uStub; uniform float uFade,uBump,uVeins; varying vec2 vMk;' + JAZVA).replace('#include <map_fragment>', '#include <map_fragment>\n{ vec3 q=diffuseColor.rgb; float red=smoothstep(.36,.62,(q.r-q.g)/max(q.r,.001)); float l=vMk.x*red; diffuseColor.rgb=mix(q,uLips*(.45+q.g*2.2),l*.8); diffuseColor.rgb*=mix(vec3(1.),vec3(1.,.8,.8),max(vMk.y,0.)*.6); diffuseColor.rgb=mix(diffuseColor.rgb,uStub*(.35+q.g*.6),max(-vMk.y,0.)*.82);\n#ifdef JAZVA\n float jz=jazva(vJz); diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.5,.2,.15),vec3(.95,.72,.64),smoothstep(.35,.8,jz)),smoothstep(.05,.7,jz)*.55);\n#endif\n }').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{' + SKIN_FRAG + '}')
    .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
 float ndl=dot(normal,directionalLights[0].direction); float sss=smoothstep(-.45,.12,ndl)*(1.-smoothstep(.05,.5,ndl)); reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.,.28,.14)*directionalLights[0].color*sss*.085;
#endif`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=uFlash+vec3(1.,.25,.05)*uVeins*pow(1.-dot(texture2D(map,vMapUv).rgb,vec3(.333)),3.);').replace('#include <dithering_fragment>', 'if(uFade<.999){float r=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.);gl_FragColor=vec4(mix(vec3(.35,1.,.7),gl_FragColor.rgb,uFade),max(uFade,r*.8));}' + FX); };
  if (jazva) { m.defines = { ...m.defines, JAZVA: '' }; u.uOko = { value: new THREE.Vector2(...oko(jazva)) }; } m.customProgramCacheKey = () => 'odotia-skin'; m.userData.u = u; return m;
}
/** Pramene a lesk vlasov; na nízkej kvalite sa preskočia. */
export const RICH = { value: 1 };
const HAIR = `
varying vec3 vHp,vFl; uniform float uRich;
float sn(float x){ float i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(fract(sin(i*127.1)*43758.5453),fract(sin((i+1.)*127.1)*43758.5453),f); }
float strands(vec3 p){ float r=max(length(p.xz),.02), a=atan(p.x,-p.z)*.1, y=p.y+r*.3; a+=sin(y*31.)*.0011+sin(y*13.+a*40.)*.0018; float px=max(fwidth(p.x)+fwidth(p.z),1e-5); vec3 k=1.-smoothstep(vec3(.0012,.004,.012),vec3(.004,.012,.04),vec3(px)); return .5+(sn(a*1500.+17.)-.5)*.42*k.x+(sn(a*480.+y*3.)-.5)*.5*k.y+(sn(a*130.+y*5.)-.5)*.45*k.z; }`;
/** Dva odlesky pozdĺž prameňov: ostrý vo farbe svetla a širší vo farbe vlasov. */
const HAIR_LIGHT = `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
 if(uRich>.5&&vG.x<.5){ vec3 V=normalize(vViewPosition),L=directionalLights[0].direction,H=normalize(L+V),N=normal; vec3 T=vFl-N*dot(vFl,N); T/=max(length(T),1e-4); float sh=strand-.5;
  float a=dot(normalize(T+N*(sh*.55-.10)),H),b=dot(normalize(T+N*(sh*.55+.16)),H),w=smoothstep(-.15,.45,dot(N,L)); float s1=pow(max(0.,1.-a*a),60.),s2=pow(max(0.,1.-b*b),14.);
  reflectedLight.directSpecular*=.3; reflectedLight.directSpecular+=directLight.color*w*(s1*.05+s2*.16*diffuseColor.rgb); reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*pow(max(0.,dot(-V,L)),4.)*(1.-abs(dot(N,V)))*.10; }
#endif`;
export function hairMaterial() {
  const m = new THREE.MeshStandardMaterial({ map: tex.hair, vertexColors: true, roughness: 0.5, metalness: 0, alphaTest: 0.4, alphaToCoverage: true, side: THREE.DoubleSide }), u = { uRich: RICH, uFlash: { value: new THREE.Color(0, 0, 0) }, uGlow: { value: 1 }, uFade: { value: 1 } };
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aG; attribute vec3 aFlow; varying vec2 vG; varying vec3 vHp,vFl;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=aG; vHp=aFlow; vFl=aFlow;\n#ifdef USE_SKINNING\n vFl=mat3(skinWeight.x*boneMatX+skinWeight.y*boneMatY)*vFl;\n#endif\n vFl=normalMatrix*vFl;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vG; uniform vec3 uFlash; uniform float uFade,uGlow;' + HAIR).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.5+.25*(1.-sampledDiffuseColor.g),.08,vG.x);').replace('#include <map_fragment>', 'vec4 sampledDiffuseColor=texture2D(map,vMapUv); if(vG.x<.5) sampledDiffuseColor.rgb=mix(vec3(.28),vec3(1.12),sampledDiffuseColor.rgb); float strand=.5; if(uRich>.5&&vG.x<.5){ strand=strands(vHp); sampledDiffuseColor.rgb*=.62+.76*strand; } diffuseColor*=sampledDiffuseColor;').replace('#include <lights_fragment_end>', HAIR_LIGHT)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=uFlash+vColor.rgb*vG.y*uGlow;').replace('#include <dithering_fragment>', 'if(uFade<.999){gl_FragColor=vec4(mix(vec3(.35,1.,.7),gl_FragColor.rgb,uFade),max(uFade,.35));}' + FX); };
  m.customProgramCacheKey = () => 'odotia-hair'; m.userData.u = u; return m;
}
