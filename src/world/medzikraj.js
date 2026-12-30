import ZONY from '../data/zones.json' with { type: 'json' };
import * as THREE from 'three';
import { material } from './kit.js';
import { LM, chodnikLM, doSveta, mrazivo, potokLM, priechod, prvySneh, rovno, zoSveta } from './svet.js';
import { GLADES, HRBOL, LES_PATHS, ROVINA, rimAt } from './forest.js';
import { ICE, pathDist } from './paths.js';
import { fbm, lerp, rng, smooth } from '../core/math.js';

/** Medzikraj medzi lesom a Mrazivým krajom. Oba kraje stavajú tú istú krajinu z týchto výšok, preto na hranici nie je schod ani škára. */
export { prvySneh };
const O = { x: 0, z: 0 }, O2 = { x: 0, z: 0 };

/** Výška lesa vo vlastných súradniciach, ktoré sú zároveň svetové. `arena` je dvor bosorky, `chodnik(x, z)` vzdialenosť od starých chodníkov. */
const tvarLesa = (AX, AZ, pd, LX, LZ, MX, MZ) => (x, z) => {
  const R = Math.hypot(x, z), m = Math.hypot(x - MX, z - MZ), l = Math.hypot(x - LX, z - LZ), c = Math.hypot(x + 22, z - 56), calm = smooth(6, 16, c) * smooth(2, 9, pd(x, z)) * 0.8 + 0.2, pr = rovno(x, z);
  let h = (fbm(x * 0.035 + 40, z * 0.035 + 40, 4) - 0.5) * 7 * calm * smooth(24, 40, l); h = lerp(h, 13, smooth(47, 21, m)); h += smooth(24, 50, m) * smooth(80, 40, m) * (fbm(x * 0.1 + 9, z * 0.1 + 9, 3) - 0.5) * 3 * calm; h = lerp(h, 0.35, smooth(23, 14, Math.hypot(x - AX - 2, z - AZ + 2))); h = lerp(h, -3.6, smooth(27, 19, l)); for (const [a, b, q] of Object.values(GLADES)) { const d = Math.hypot(x - a, z - b); if (d < q + 12) h = lerp(h, 0.6, smooth(q + 12, q - 6, d) * 0.85); } { const d = Math.hypot(x - HRBOL[0], z - HRBOL[1]); if (d < ROVINA + 5) h = lerp(h, 0.4, smooth(ROVINA + 5, ROVINA - 2, d) * 0.9); }
  if (pr > 0) h = lerp(h, 0.5 + h * 0.3, pr); const e = rimAt(x, z); if (R > e) h += smooth(e, e + 51, R) * 26 * (0.4 + fbm(x * 0.03 + 70, z * 0.03 + 70, 3)) * (1 - priechod(x, z)); return h;
};
/** Výška Mrazivého kraja v jeho súradniciach. */
const tvarMrazu = (LX, LZ, YX, YZ) => (x, z) => {
  const R = Math.hypot(x, z), l = Math.hypot(x - LX, z - LZ), y = Math.hypot(x - YX, z - YZ + 4), calm = smooth(2, 10, pathDist(x, z, ICE)); let h = (fbm(x * 0.04 + 60, z * 0.04 + 60, 4) - 0.45) * 8 * (0.15 + calm * 0.85); h = lerp(h, -0.4, smooth(25, 17, l)); h = lerp(h, 0.6, smooth(21, 13, y));
  if (z > 60) { doSveta('mraz', x, z, O2); const pr = rovno(O2.x, O2.z); if (pr > 0) h = lerp(h, 0.5 + h * 0.3, pr); if (R > 80) h += smooth(80, 135, R) * 42 * (0.45 + fbm(x * 0.03 + 11, z * 0.03 + 11, 3)) * (1 - priechod(O2.x, O2.z)); return h; }
  return h + smooth(80, 135, R) * 42 * (0.45 + fbm(x * 0.03 + 11, z * 0.03 + 11, 3));
};
export const LES = { jazero: [52, 0], hora: [-46, -42] }, MRAZ = { jazero: [24, 4], brloh: [-12, -50] };
const brazda = (h, X, Z) => { const d = potokLM(X, Z); return d < 5 ? h - 0.75 * smooth(4.2, 1.6, d) : h; };
let mrazH; const mrazVyska = (x, z) => (mrazH ??= tvarMrazu(...MRAZ.jazero, ...MRAZ.brloh))(x, z);
let lesH; /** `W` sú údaje bosorky, jej dvor je vyrovnaný. */
/** Mrazivý kraj a pozadie môžu stáť skôr než les (hra uložená v mraze), jeho výšky však potrebujú tiež. */
export const poistiLes = () => pripravLes(ZONY.les.witch, (x, z) => pathDist(x, z, LES_PATHS));
export const pripravLes = (W, pd) => (lesH ??= tvarLesa(W.arena[0], W.arena[1], pd, ...LES.jazero, ...LES.hora));
/** Krajina lesa až za hranicu: od okraja lesa sa plynule mení na tvar mrazu. */
export function vyskaLesa(x, z) { const k = mrazivo(x); if (!k) return x > -110 ? lesH(x, z) : brazda(lesH(x, z), x, z); zoSveta('mraz', x, z, O); const b = mrazVyska(O.x, O.z); return brazda(k < 1 ? lerp(lesH(x, z), b, k) : b, x, z); }
/** To isté v súradniciach mrazu. */
export function vyskaMrazu(x, z) { if (z < 60) return mrazVyska(x, z); doSveta('mraz', x, z, O); return vyskaLesa(O.x, O.z); }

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
export { material };
