import * as THREE from 'three';
import { LM, chodnikLM, potokLM, prvySneh, zoSveta } from './svet.js';
import { rng, smooth } from '../core/math.js';

/** Medzikraj medzi lesom a Mrazivým krajom: čo v ňom stojí. Jeho tvar je v `krajina.js`. */
export { prvySneh };

/** Smie tu rásť strom alebo ležať skala? `X, Z` sú svetové súradnice. */
export const volnyPriechod = (X, Z, okraj = 3.4) => chodnikLM(X, Z) > okraj && potokLM(X, Z) > 2.8 && Math.hypot(X - LM.vozik[0], Z - LM.vozik[1]) > 4.2;
/** V medzikraji sa chodí aj mimo starých kruhov, kmene tam preto musia byť pevné. */
export const vPriechode = (X, Z) => chodnikLM(X, Z) < LM.sirka + 2.5;

/** Rozbitý vozík pri ceste: zlomená náprava, vysypané debny a sneh na plachte. */
export function vozik(k, H) {
  const [x, z, ry] = LM.vozik, D = '#7a6248', T = '#5e4a34'; k.at(x, H(x, z), z, ry * Math.PI / 180, () => {
    k.at(0, 0.34, 0, 0, () => { k.add('wood', new THREE.BoxGeometry(1.7, 0.1, 3), 0, 0.2, 0, 0.16, 0, -0.24, D); for (const s of [1, -1]) k.add('wood', new THREE.BoxGeometry(0.08, 0.6, 3), s * 0.84, 0.5 - s * 0.2, 0, 0.16, 0, -0.24, T); k.add('wood', new THREE.BoxGeometry(1.7, 0.6, 0.08), 0, 0.75, -1.45, 0.16, 0, -0.24, T); k.add('snow', new THREE.SphereGeometry(1, 14, 7, 0, 6.3, 0, 1.5).scale(0.74, 0.32, 1.25), 0.04, 0.24, -0.1, 0.16, 0, -0.24, '#f4f8ff'); });
    const koleso = (x, y, z, rx, ry, rz) => { const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z); k.stack.push(k.stack.at(-1).clone().multiply(m)); k.add('wood', new THREE.TorusGeometry(0.56, 0.065, 7, 22), 0, 0, 0, 0, 0, 0, T); k.add('metal', new THREE.TorusGeometry(0.625, 0.02, 5, 22), 0, 0, 0, 0, 0, 0, '#5a5450'); k.add('wood', new THREE.CylinderGeometry(0.11, 0.11, 0.2, 10).rotateX(Math.PI / 2), 0, 0, 0, 0, 0, 0, D); for (let i = 0; i < 4; i++) if (i !== 2) k.add('wood', new THREE.BoxGeometry(0.06, 1.1, 0.05), 0, 0, 0, 0, 0, i * 0.785, D); k.stack.pop(); };
    koleso(-1.02, 0.55, 0.7, 0, Math.PI / 2, 0.12); koleso(-1.02, 0.55, -0.9, 0, Math.PI / 2, -0.05); koleso(2.1, 0.12, 1.5, 1.42, 0.3, 0.1); k.add('wood', new THREE.CylinderGeometry(0.05, 0.06, 1.3, 7).rotateZ(1.2), 0.8, 0.22, 0.75, 0, 0.3, 0, T); for (const s of [1, -1]) k.add('wood', new THREE.BoxGeometry(0.08, 0.08, 2.3), s * 0.42, 0.3, 2.5, 0.2, s * 0.06, 0, D);
    k.crate(1.7, -0.9, 0.7, 0, 0.5); k.crate(2.3, 0.1, 0.55, 0, 1.2); k.barrel(-0.4, -2.4); k.solidBox(0, 0, 1, 1.6, 1.3);
  });
}
/** Zamrznutý potok: pás ľadu s inovaťou, po ktorom sa dá prejsť. V súradniciach mrazu. */
export function potok(k, H) {
  const c = new THREE.CatmullRomCurve3(LM.potok.map(([X, Z]) => { const q = zoSveta('mraz', X, Z); return new THREE.Vector3(q.x, 0, q.z); })), n = 46, P = c.getSpacedPoints(n), pos = [], uv = [], ix = [], T = new THREE.Vector3(), r = rng(57);
  for (let i = 0; i <= n; i++) { const p = P[i]; T.copy(P[Math.min(n, i + 1)]).sub(P[Math.max(0, i - 1)]).normalize(); const w = (1.75 + Math.sin(i * 0.9) * 0.35) * smooth(0, 0.08, i / n) * smooth(1, 0.92, i / n) + 0.15, y = H(p.x, p.z) + 0.2; for (const s of [-1, 0, 1]) { pos.push(p.x - T.z * w * s, y, p.z + T.x * w * s); uv.push(s, i); } if (i) for (const o of [0, 1]) { const a = (i - 1) * 3 + o, b = i * 3 + o; ix.push(a, a + 1, b, b, a + 1, b + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color: '#7fb8dc', roughness: 0.14, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.1, transparent: true, opacity: 0.9, side: THREE.DoubleSide })); m.receiveShadow = true;
  for (let i = 3; i < n - 2; i += 2) { const p = P[i], a = r() * 6.28; k.box('flag', p.x + (r() - 0.5) * 1.6, H(p.x, p.z) + 0.205, p.z + (r() - 0.5) * 1.6, 0.04, 0.006, 0.7 + r() * 1.3, '#f4fbff', a); }
  for (const i of [0, n]) { const p = P[i], y = H(p.x, p.z); for (let j = 0; j < 4; j++) { const h = 1.1 + r() * 1.3; k.add('snow', new THREE.ConeGeometry(0.4 + r() * 0.3, h, 5), p.x + (r() - 0.5) * 2.4, y + h / 2 - 0.25, p.z + (r() - 0.5) * 2.4, (r() - 0.5) * 0.5, r() * 6, (r() - 0.5) * 0.5, '#b4def6'); } k.solid(p.x, p.z, 1.2, 1.5); } return m;
}
