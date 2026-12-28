import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const OFF = new THREE.Matrix4().makeTranslation(0, 0.14, -0.2); let geo = null; const mat = new THREE.MeshStandardMaterial({ color: '#cdd3de', vertexColors: true, roughness: 0.9, side: THREE.DoubleSide });
/** Jedno krídlo z troch radov pier: dlhé letky, krycie perie a páperie pri ramene. */
function perie() {
  const list = [], tmp = new THREE.Color(); const pero = (x, y, len, w, a, c, z) => { const g = new THREE.PlaneGeometry(w, len, 2, 8).translate(0, -len / 2, 0), p = g.attributes.position, col = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const v = -p.getY(i) / len, k = Math.sin(Math.min(1, 0.25 + v * 1.1) * Math.PI * 0.55) * Math.sqrt(Math.max(0, 1 - Math.max(0, v - 0.72) / 0.28)); p.setX(i, p.getX(i) * k + v * v * 0.06); p.setZ(i, (1 - Math.abs(p.getX(i)) / w * 2) * 0.012 - v * v * 0.05); tmp.set(c).multiplyScalar(1 - v * v * 0.34); tmp.toArray(col, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.rotateZ(a).translate(x, y, z); list.push(g); };
  for (let i = 0; i < 13; i++) { const u = i / 12; pero(0.1 + u * 0.95, 0.16 + Math.sin(u * 2.4) * 0.17, 0.62 + Math.sin(u * 2.6) * 0.42, 0.15, 0.1 + u * 1.15, i % 3 ? '#e9ecf4' : '#c9cfde', 0); } for (let i = 0; i < 11; i++) { const u = i / 10; pero(0.07 + u * 0.88, 0.19 + Math.sin(u * 2.4) * 0.17, 0.36, 0.13, 0.08 + u * 0.95, '#dde2ee', 0.018); } for (let i = 0; i < 9; i++) { const u = i / 8; pero(0.05 + u * 0.8, 0.22 + Math.sin(u * 2.4) * 0.17, 0.19, 0.11, u * 0.7, '#f8f9fd', 0.034); }
  const g = mergeGeometries(list); g.computeVertexNormals(); return g;
}
/** Krídla holubej zbroje. Vyrastú pri vzlete, v lete mávajú a na zemi sa zložia a zmiznú. */
export function kridla(r) {
  geo ??= perie(); const P = new THREE.Group(), L = new THREE.Mesh(geo, mat), R = new THREE.Mesh(geo, mat); R.scale.x = -1; L.castShadow = R.castShadow = true; P.add(L, R); P.matrixAutoUpdate = false; r.group.add(P); /* kosti sa nekreslia, preto krídla visia na postave a hrudník iba nasledujú */ let k = 0, t = 0;
  return { update(dt, on, hore) { k += ((on ? 1 : 0) - k) * (1 - Math.exp(-7 * dt)); P.visible = k > 0.03; if (!P.visible) return; P.matrix.copy(r.group.matrixWorld).invert().multiply(r.b.chest.matrixWorld).multiply(OFF); t += dt * (hore ? 11 : 4.2); const m = Math.sin(t) * (hore ? 0.62 : 0.24), z = 0.28 + m; L.scale.set(k * 1.25, k * 1.25, 1); R.scale.set(-k * 1.25, k * 1.25, 1); L.rotation.set(-0.25, -0.35 + m * 0.35, z * k - (1 - k) * 1.1); R.rotation.set(-0.25, 0.35 - m * 0.35, -z * k + (1 - k) * 1.1); } };
}
