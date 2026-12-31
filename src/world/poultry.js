import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const LOOK = [['#f4ece0', '#e0d4c0'], ['#a85a2c', '#6a3418'], ['#3a302c', '#241c1a'], ['#d8a058', '#a8703a']];
let mat = null;
/** Sliepka (kohút je v `kohut.js`): trup, hlava s krkom a dve nohy, farby sú vo vrcholoch, takže stačia štyri kresby. */
export function makeHen(i = 0) {
  mat ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }); const [A, B] = LOOK[i % LOOK.length], g = new THREE.Group(), c = new THREE.Color();
  const put = (L, q, col, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = q.index ? q.toNonIndexed() : q; o.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z)); const n = o.attributes.position.count, a = new Float32Array(n * 3); c.set(col); for (let k = 0; k < n; k++) { const v = 0.88 + Math.sin(o.attributes.position.getZ(k) * 90 + o.attributes.position.getY(k) * 70) * 0.1; a.set([c.r * v, c.g * v, c.b * v], k * 3); } o.setAttribute('color', new THREE.BufferAttribute(a, 3)); L.push(o); };
  const S = (r, x = 1, y = 1, z = 1) => new THREE.SphereGeometry(r, 16, 12).scale(x, y, z), done = (L) => { const m = new THREE.Mesh(mergeGeometries(L), mat); m.castShadow = true; return m; };
  const body = []; put(body, S(0.13, 0.85, 0.92, 1.35), A, 0, 0.27, 0, -0.25); put(body, S(0.09, 0.86, 1.1, 0.95), A, 0, 0.3, 0.09, 0.3); for (const s of [1, -1]) put(body, S(0.1, 0.3, 0.66, 1.25), B, s * 0.092, 0.285, -0.035, -0.18); // krídla
  for (let k = 0; k < 5; k++) put(body, S(0.075, 0.26, 1.15, 0.6), B, (k - 2) * 0.022, 0.37, -0.17, -0.65, 0, (k - 2) * -0.16);
  const head = []; put(head, new THREE.CylinderGeometry(0.042, 0.075, 0.17, 16, 3), A, 0, 0.055, -0.005, 0.2); put(head, S(0.05, 0.92, 1, 1.05), A, 0, 0.14, 0.03); put(head, new THREE.ConeGeometry(0.017, 0.055, 7), '#e8a030', 0, 0.137, 0.1, Math.PI / 2); const h = 0.8; for (let k = 0; k < 4; k++) put(head, S(0.017 * h, 0.4, 1.3, 1), '#d8201c', 0, 0.19 + (k === 1 || k === 2 ? 0.012 * h : 0), 0.065 - k * 0.024); for (const s of [1, -1]) { put(head, S(0.014 * h, 0.5, 1.5, 0.8), '#d8201c', s * 0.012, 0.1, 0.075); put(head, S(0.0085), '#0c0806', s * 0.042, 0.15, 0.05); }
  const H = new THREE.Group(); H.position.set(0, 0.34, 0.13); H.add(done(head)); g.add(done(body), H); g.legs = [1, -1].map((s) => { const L = [], o = new THREE.Group(); o.position.set(s * 0.045, 0.18, 0.01); put(L, new THREE.CylinderGeometry(0.009, 0.009, 0.17, 6), '#e0a040', 0, -0.09, 0); for (const a of [-0.45, 0, 0.45]) put(L, new THREE.CylinderGeometry(0.006, 0.004, 0.065, 5), '#e0a040', Math.sin(a) * 0.03, -0.173, Math.cos(a) * 0.03, Math.PI / 2, 0, -a); o.add(done(L)); g.add(o); return o; });
  g.head = H; g.scale.setScalar(1.22); return g;
}
