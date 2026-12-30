import * as THREE from 'three';
import { CollisionMap } from './CollisionMap.js';
import { Kit } from './kit.js';
import { rng } from '../core/math.js';

/** Dve dlane, kamenné dvere medzi nimi a truhlica za nimi. */
export const DLANE = [[-6.9, 1], [6.9, 1]], DVERE = -8.2, TRUHLA = [1.9, -12], KRESBA = [-2.3, 14];
const S = '#8e8c92', T = '#6c6a72', hluche = { add() {} };
/** Tajná chodba medzi hradom a Gladiotiou: kopali ju dvaja chlapci, každý zo svojej strany, a v strede sa stretli. */
export function chodba(def) {
  const map = new CollisionMap({ bounds: def.bounds }), k = new Kit(map, 511), r = rng(51);
  k.box('dirt', 0, -0.5, 0, 24, 0.5, 74, '#8a7a68'); const stena = (x, a, b, juh) => { for (let z = a; z < b; z += 1.7) for (let y = 0; y < 3; y++) k.add('rock', new THREE.DodecahedronGeometry(1.25 + r() * 0.35, 0).scale(0.8, 0.95, 1.1), x + Math.sign(x) * (0.75 + r() * 0.3 - y * 0.12), 0.35 + y * 1.35, z + 0.8, r() * 3, r() * 3, 0, juh ? '#8e8478' : '#80848e'); };
  for (const s of [1, -1]) { stena(s * 2.9, 7.4, 36, true); stena(s * 2.9, -36, -9, false); } strop(k, r);
  // dva konce sa líšia: hradná strana je vystužená drevom, gladiotská kresaným kameňom
  for (let z = 34; z > 8; z -= 4.2) { for (const s of [1, -1]) k.box('wood', s * 2.55, 0, z, 0.26, 3.2, 0.26, '#6a4c32'); k.box('wood', 0, 3.1, z, 5.5, 0.3, 0.3, '#6a4c32'); } for (let z = -13; z > -36; z -= 4.6) { for (const s of [1, -1]) k.box('stone', s * 2.6, 0, z, 0.6, 3.1, 0.8, S); k.box('stone', 0, 3.1, z, 5.9, 0.55, 0.9, S); }
  for (const [x, z] of [[2.2, 26], [-2.2, 17.4], [2.2, -17.2], [-2.2, -27]]) k.torch(x, 2.1, z);
  // cez skalu sa neprechádza ani sa cez ňu nepozerá kamera
  for (const s of [1, -1]) { k.solidBox(s * 6.25, 22.6, 3.5, 14, 5); k.solidBox(s * 6.25, -22.6, 3.5, 13.9, 5); k.solidBox(0, s * 36.4, 5, 0.4, 5); } for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, x = Math.sin(a) * 9.4, z = Math.cos(a) * 9.4; if (Math.abs(x) >= 2.7) k.solid(x, z, 1.4, 6); }
  // stredná sieň
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, x = Math.sin(a) * 9.1, z = Math.cos(a) * 9.1; if (Math.abs(x) < 2.7) continue; for (let y = 0; y < 4; y++) k.add('rock', new THREE.DodecahedronGeometry(1.5 + r() * 0.3, 0), x * (1 - y * 0.035), 0.4 + y * 1.45, z * (1 - y * 0.035), r() * 3, r() * 3, 0, z > 0 ? '#8e8478' : '#80848e'); }
  k.cyl('stone', 0, -0.05, 0, 3.4, 3.4, 0.08, S, 30); for (const s of [1, -1]) k.box('flag', s * 1.6, 0.02, 0, 1.5, 0.03, 0.34, s > 0 ? '#24406a' : '#7a1c22');
  for (const [i, [x, z]] of DLANE.entries()) k.at(x, 0, z, x < 0 ? Math.PI / 2 : -Math.PI / 2, () => { k.box('stone', 0, 0, -0.2, 1.7, 2.5, 0.5, S); k.box('stone', 0, 2.5, -0.2, 2, 0.24, 0.7, T); k.add('stone', new THREE.CylinderGeometry(0.17, 0.2, 0.07, 14).rotateX(Math.PI / 2), 0, 1.32, 0.05, 0, 0, 0, '#4e4c54'); for (let q = 0; q < 5; q++) k.add('stone', new THREE.CapsuleGeometry(0.04, q ? 0.2 : 0.13, 3, 7), q ? -0.21 + q * 0.085 : -0.25, q ? 1.6 : 1.36, 0.05, 0, 0, q ? (2.5 - q) * 0.1 : 0.9, '#4e4c54'); k.light(0, 2.9, 0.6, i ? '#8ab8ff' : '#ffb070', 1.1, false); });
  for (const s of [1, -1]) { k.box('stone', s * 2.7, 0, DVERE, 1.5, 4.4, 1, S); k.solidBox(s * 2.9, DVERE, 1.1, 0.5, 4.4); } k.box('stone', 0, 3.4, DVERE, 4.2, 1.2, 1, S); for (let i = 0; i < 2; i++) k.box('flag', 0, 3.75 + i * 0.3, DVERE + 0.52, 2.6 - i * 0.7, 0.1, 0.02, '#55525a');
  // detské kresby a zabudnuté hračky
  k.at(-2.18, 1.1, 14, Math.PI / 2, () => { const c = '#e8e0cc', L = (x, y, w, h, a = 0) => k.add('flag', new THREE.BoxGeometry(w, h, 0.02), x, y, 0.12, 0, 0, a, c, { vary: 0 }); k.box('stone', 0, -0.5, 0, 2.4, 1.9, 0.2, '#6a6870'); for (const s of [1, -1]) { k.add('flag', new THREE.TorusGeometry(0.12, 0.02, 5, 14), s * 0.42, 0.95, 0.12, 0, 0, 0, c); L(s * 0.42, 0.62, 0.035, 0.42); L(s * 0.42 - 0.09, 0.3, 0.03, 0.28, -0.4); L(s * 0.42 + 0.09, 0.3, 0.03, 0.28, 0.4); L(s * 0.24, 0.68, 0.34, 0.03, s * 0.25); L(s * 0.72, 0.8, 0.03, 0.5, -s * 0.5); } L(0, 0.02, 1.7, 0.03); });
  k.at(1.8, 0, 13, 0.4, () => { k.box('wood', 0, 0, 0, 0.7, 0.36, 0.5, '#7a5a3a'); k.box('wood', 0.1, 0.4, 0, 0.9, 0.06, 0.1, '#a07a4a', 0.4); k.box('wood', -0.15, 0.4, 0.05, 0.05, 0.05, 0.4, '#a07a4a'); }); k.light(0, 3.2, 14, '#ffd8a0', 0.9, false);
  for (const z of [36.4, -36.4]) k.box('stone', 0, 0, z, 7, 5, 0.8, S);
  return { map, kit: k, meshes: [], fireflies: '#cfd8e8' };
}
/** Strop z hrubých balvanov. */
function strop(k, r) { for (let z = -35; z < 36; z += 2.4) if (Math.abs(z) > 8) for (const x of [-1.6, 1.6]) k.add('rock', new THREE.DodecahedronGeometry(1.7, 0).scale(1.2, 0.5, 1), x, 4.5, z, 0, r() * 3, 0, '#6a6870'); k.box('rock', 0, 6.1, 0, 20, 0.6, 20, '#5e5c66'); for (let i = 0; i < 34; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 9; k.add('rock', new THREE.DodecahedronGeometry(1.5 + r() * 0.7, 0).scale(1.2, 0.55, 1), Math.sin(a) * d, 6.1, Math.cos(a) * d, r(), r() * 3, 0, '#76747e'); } k.light(0, 4.8, 3, '#ffd8a8', 1.8, false); k.light(0, 4.4, -4, '#b8ccff', 1.5, false); }
export function dvere(scene) { const k = new Kit(hluche, 512); k.box('stone', 0, 0, 0, 3.9, 3.5, 0.6, '#9a98a0', 0, { ao: 0.2 }); for (const s of [1, -1]) { k.add('metal', new THREE.TorusGeometry(0.42, 0.06, 8, 24), s * 0.8, 1.8, 0.32, 0, 0, 0, s > 0 ? '#5a7ab0' : '#b0503a'); k.box('metal', s * 0.8, 1.55, 0.31, 0.1, 0.5, 0.05, '#c0b080'); } const g = k.finish(scene); g.position.set(0, 0, DVERE); return g; }
export function truhlica(scene) { const k = new Kit(hluche, 513); k.box('wood', 0, 0, 0, 1.2, 0.58, 0.75, '#6a4a30'); for (const s of [1, -1]) k.box('metal', s * 0.42, 0, 0, 0.1, 0.6, 0.79, '#8a8e98'); const g = k.finish(scene), v = new Kit(hluche, 514); v.add('wood', new THREE.CylinderGeometry(0.375, 0.375, 1.2, 16, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), 0, 0, 0.375, 0, 0, 0, '#7a5638'); const t = v.finish(g); scene.remove(t); g.add(t); t.position.set(0, 0.58, -0.375); g.position.set(TRUHLA[0], 0, TRUHLA[1]); g.rotation.y = -1.2; return { g, veko: t }; }
