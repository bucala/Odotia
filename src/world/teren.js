import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { tube } from '../render/rig.js';
import { fbm, noise, rng, smooth } from '../core/math.js';
import { boxUV, chunks, weathered } from './kit.js';

/** Drobnosti terénu: kamienky pri cestách a korene pri päte stromov. Každý druh je jeden tvar kreslený mnohokrát, zblízka jemnejší a zďaleka nijaký. */
const M4 = new THREE.Matrix4(), V = new THREE.Vector3(), N = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), Q = new THREE.Quaternion(), R = new THREE.Quaternion(), S = new THREE.Vector3();
let shapes, mats;
const own = () => (mats ??= { rock: weathered(new THREE.MeshStandardMaterial({ roughness: 1 }), 'rock'), bark: weathered(new THREE.MeshStandardMaterial({ roughness: 1 }), 'bark') });
/** Hŕstka siedmich kamienkov, najväčší má asi štvrť metra. */
function pebbles(detail) {
  const r = rng(12), L = []; for (let i = 0; i < 7; i++) {
    const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, o = i * 17 + 3, s = i ? 0.036 + r() * 0.05 : 0.125, a = i * 2.4, d = i ? 0.14 + Math.sqrt(i) * 0.17 : 0, sx = 0.8 + r() * 0.5, sy = 0.45 + r() * 0.25, sz = 0.7 + r() * 0.5;
    for (let j = 0; j < p.count; j++) { const x = p.getX(j), y = p.getY(j), z = p.getZ(j), k = 0.74 + noise(x * 1.3 + o, y * 1.3 + z * 1.7 + o) * 0.5; p.setXYZ(j, x * k * sx * s, Math.max(-0.4, y * k) * sy * s, z * k * sz * s); }
    L.push(g.rotateY(r() * 6.3).translate(Math.cos(a) * d, sy * s * 0.35, Math.sin(a) * d));
  }
  const g = mergeGeometries(L), p = g.attributes.position, n = g.attributes.normal, sum = new Map(), key = (i) => `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`; g.computeVertexNormals();
  for (let i = 0; i < p.count; i++) { const k = key(i), v = sum.get(k) ?? [0, 0, 0]; v[0] += n.getX(i); v[1] += n.getY(i); v[2] += n.getZ(i); sum.set(k, v); } // obrúsené hrany, nie brúsený diamant
  for (let i = 0; i < p.count; i++) { const [x, y, z] = sum.get(key(i)), l = Math.hypot(x, y, z) || 1; n.setXYZ(i, x / l, y / l, z / l); } return boxUV(g);
}
/** Päta stromu: rozšírený kmeň a šesť koreňov, ktoré sa kľukatia a zahrabú do zeme. */
function foot(seg, rad) {
  const r = rng(33), L = []; for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283 + (r() - 0.5) * 0.5, len = 0.75 + r() * 0.65, b = (r() - 0.5) * 0.9, at = (t, y) => [Math.cos(a + b * t * t) * len * t, y, Math.sin(a + b * t * t) * len * t]; L.push(tube([at(0.08, 0.5), at(0.2, 0.2), at(0.45, 0.055 + r() * 0.03), at(0.72, 0.035), at(1, -0.09)], 0.085 + r() * 0.03, seg, rad, 0.72)); }
  for (const g of L) for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); return boxUV(mergeGeometries(L));
}
/** Položí tvar na zem a nakloní ho podľa svahu. */
function lay(H, x, z, turn, s, sink = 0) { const e = 0.4; N.set(H(x - e, z) - H(x + e, z), e * 2, H(x, z - e) - H(x, z + e)).normalize(); Q.setFromUnitVectors(UP, N).multiply(R.setFromAxisAngle(UP, turn)); return M4.compose(V.set(x, H(x, z) - sink, z), Q, S.setScalar(s)).clone(); }
function field(L, geo, mat, cols, reach, thin) { const g = new THREE.Group(); for (const m of chunks(geo[0], mat, L, cols, 26)) { m.receiveShadow = true; m.userData.lod = [geo[0], geo[1], null]; m.userData.reach = reach; m.userData.grass = thin; g.add(m); } return g; }
/** Kamienky po krajoch chodníkov, v strede sú udupané. `free(x, z)` povie, kam smú, `tint` je ich farba. */
export function stones(paths, H, { free = () => true, tint = '#d8d2c6', width = 1.9, seed = 71, extra = [] } = {}) {
  shapes ??= {}; shapes.stone ??= [pebbles(2), pebbles(0)]; const r = rng(seed), L = [], cols = [], base = new THREE.Color(tint), put = (x, z, s) => { if (!free(x, z)) return; L.push(lay(H, x, z, r() * 6.3, s, 0.01)); cols.push(base.clone().multiplyScalar(0.7 + r() * 0.6)); };
  for (const p of paths) for (let i = 0; i < p.length - 1; i++) { const [a, b] = [p[i], p[i + 1]], len = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / len, nz = (b[0] - a[0]) / len; for (let d = 0; d < len; d += 0.75) { const t = d / len, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, w = smooth(0.35, 0.65, fbm(x * 0.21 + 80, z * 0.21 + 80, 2)); if (r() > 0.25 + w * 0.7) continue; const o = (r() < 0.5 ? -1 : 1) * (r() < 0.2 ? r() * width * 0.6 : width * (0.62 + r() * 0.75)); put(x + nx * o, z + nz * o, 0.6 + r() * 0.8 + (r() < 0.08 ? 1 : 0)); } }
  for (const [x, z, s] of extra) put(x, z, s); return field(L, shapes.stone, own().rock, cols, 42, true);
}
/** Korene ku kmeňom; v snehu ich nevidno. */
export function roots(list, H, { reach = 46 } = {}) {
  shapes ??= {}; shapes.foot ??= [foot(14, 8), foot(6, 4)]; const r = rng(91), L = []; for (const [x, , z, s, , snow = 0] of list) { const q = r() * 6.3, k = r(); if (snow > 0.6) continue; L.push(lay(H, x, z, q, s * (0.95 + k * 0.45))); } return field(L, shapes.foot, own().bark, null, reach, false);
}
