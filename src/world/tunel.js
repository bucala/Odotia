import * as THREE from 'three';
import { CollisionMap } from './CollisionMap.js';
import { Kit } from './kit.js';
import { CERVENA, TERAKOTA, ZLATO, vojak } from './cina.js';
import { rng } from '../core/math.js';

/** Miesta v sieni: brána za vojskom, socha cisára, truhlica a kamenná kniha. Vojakov kreslí príhoda, lebo sa vedia otočiť. */
export const BRANA = -13.6, CISAR = [0, -11.2], TRUHLICA = [3.4, -19], KNIHA = [-3.4, -19];
/** Dvanásť hlinených vojakov: tri stĺpce po oboch stranách uličky a dva rady. */
export const RADY = [-7.8, -5.2, -2.6, 2.6, 5.2, 7.8].flatMap((x) => [[x, -1.4], [x, 3.8]]);
const K = '#a88e70', T = '#7e6650', hluche = { add() {} };
/** Tunel z Laftovej pyramídy na sever: pieskovec prejde do červených stĺpov a v strede čaká zakopané vojsko. */
export function tunel(def) {
  const map = new CollisionMap({ bounds: def.bounds }), k = new Kit(map, 641), r = rng(64);
  k.box('sandstone', 0, -0.5, 0, 26, 0.5, 70, '#c0a07c');
  // chodba na oboch koncoch: na juhu pieskovcové kvádre, na severe červené drevené rámy
  for (const [a, b] of [[8.6, 33], [-33, BRANA]]) for (const s of [1, -1]) for (let z = a; z < b; z += 2.2) for (let y = 0; y < 4; y++) k.box('sandstone', s * (a > 0 ? 3.2 : 5.2) + (r() - 0.5) * 0.12, y * 1.1, z + 1.1 + (y % 2) * 0.4, 0.9, 1.08, 2.16, r() > 0.5 ? K : '#9a8064');
  for (let z = 32; z > 9; z -= 4.6) { for (const s of [1, -1]) k.box('sandstone', s * 2.55, 0, z, 0.6, 3.7, 0.9, '#c8ac86'); k.box('sandstone', 0, 3.7, z, 6.2, 0.6, 0.95, '#c8ac86'); }
  for (let z = -17; z > -33; z -= 5) { for (const s of [1, -1]) { k.cyl('wood', s * 4.5, 0, z, 0.28, 0.24, 4, CERVENA, 12); k.solid(s * 4.5, z, 0.35, 4); } k.box('wood', 0, 3.9, z, 9.8, 0.4, 0.4, CERVENA); k.box('metal', 0, 4.02, z + 0.21, 1.1, 0.16, 0.03, ZLATO); }
  k.box('sandstone', 0, 4.3, 21, 7.4, 0.6, 25, T); k.box('wood', 0, 4.35, -24, 11.4, 0.4, 21, '#4a2c22');
  // steny zastavia hrdinu aj kameru
  for (const s of [1, -1]) { k.solidBox(s * 7.05, 20.8, 4.3, 12.7, 5); k.solidBox(s * 8.05, -23.8, 3.3, 9.7, 5); k.solidBox(s * 7.2, -13.6, 4.3, 0.5, 6.5); k.solidBox(s * 11.4, -2.5, 0.5, 11.5, 6.5); k.solidBox(0, s * 33.6, 5.5, 0.4, 5); }
  // sieň vojska
  for (const s of [1, -1]) { for (let i = 0; i < 9; i++) for (let y = 0; y < 5; y++) k.box('sandstone', s * 11.4, y * 1.3, -12 + i * 2.4 + (y % 2) * 0.5, 1, 1.28, 2.36, r() > 0.5 ? K : '#96795c'); for (const z of [8.6, -13.6]) for (let y = 0; y < 5; y++) k.box('sandstone', s * 7.2, y * 1.3, z, 8.6, 1.28, 1, y % 2 ? K : '#96795c'); for (const z of [-9, 0, 7]) { k.cyl('wood', s * 9.9, 0, z, 0.42, 0.38, 6.4, CERVENA, 14); k.solid(s * 9.9, z, 0.5, 6); k.add('metal', new THREE.TorusGeometry(0.43, 0.06, 6, 20).rotateX(Math.PI / 2), s * 9.9, 5.4, z, 0, 0, 0, ZLATO); } }
  k.box('sandstone', 0, 6.4, -2.5, 24, 0.7, 23, T); for (let i = 0; i < 5; i++) k.box('wood', 0, 6, 6 - i * 4.4, 22, 0.42, 0.42, '#5a2a20'); k.box('sandstone', 0, 4.4, 8.6, 6.4, 2.2, 1, K); k.box('sandstone', 0, 4.6, BRANA, 6.4, 2, 1, K);
  for (const [x, z] of [[2.1, 26], [-2.1, 16.8], [-4.3, -22], [4.3, -27]]) k.torch(x, 2.2, z); for (const s of [1, -1]) for (const z of [-4.6, 4.6]) { k.cyl('metal', s * 10.2, 0, z, 0.34, 0.5, 1.1, '#6a5434', 10); k.light(s * 9.8, 1.7, z, '#ff9a50', 1.6); k.solid(s * 10.2, z, 0.5, 1.4); } k.light(0, 5.2, -6, '#ffd8a0', 1.6, false);
  // cisár z hliny na podstavci, k nemu má vojsko hľadieť
  for (let i = 0; i < 2; i++) k.box('stone', CISAR[0] - 7.4, i * 0.3, CISAR[1] + 0.4, 3.4 - i * 0.8, 0.3, 2.6 - i * 0.7, '#b8a48c'); k.solidBox(CISAR[0] - 7.4, CISAR[1] + 0.4, 1.7, 1.3, 2.4);
  k.at(CISAR[0] - 7.4, 0.6, CISAR[1] + 0.4, 0.5, () => { vojak(k, 0, 0, 0, 0, 0, TERAKOTA, 1.35); k.box('metal', 0, 2.62, 0, 0.75, 0.06, 0.95, ZLATO); for (let i = 0; i < 6; i++) for (const s of [1, -1]) k.cyl('metal', -0.3 + i * 0.12, 2.38, s * 0.42, 0.012, 0.012, 0.24, ZLATO, 5); });
  // rozsypané črepy a prach
  for (let i = 0; i < 40; i++) { const x = (r() - 0.5) * 18, z = -10 + r() * 17; k.add('sandstone', new THREE.TetrahedronGeometry(0.07 + r() * 0.12), x, 0.05, z, r() * 3, r() * 3, 0, TERAKOTA); }
  // kamenná kniha mien s vysekaným riadkom
  k.at(KNIHA[0], 0, KNIHA[1], 0.6, () => { k.box('stone', 0, 0, 0, 1.3, 0.9, 0.8, '#8a8078'); k.box('stone', 0, 0.9, 0, 1.5, 0.14, 1, '#a89c8e'); for (let i = 0; i < 6; i++) k.box('flag', -0.05, 1.045, -0.36 + i * 0.14, i === 3 ? 0.5 : 1.1, 0.01, 0.05, i === 3 ? '#4a3a34' : '#5e5248'); k.solidBox(0, 0, 0.8, 0.6, 1); });
  for (const z of [33.6, -33.6]) k.box('sandstone', 0, 0, z, 11, 5, 0.8, T);
  return { map, kit: k, meshes: [], fireflies: '#ffd8a0' };
}
/** Jeden hlinený vojak ako samostatný kus: stojí na otočnom podstavci. */
export function hlineny(scene, i) { const k = new Kit(hluche, 650 + (i % 3)); k.cyl('stone', 0, 0, 0, 0.62, 0.55, 0.12, '#8e7c68', 18); vojak(k, 0, 0.12, 0, 0, i % 2, TERAKOTA, 1.08); return k.finish(scene); }
/** Brána z hliny a bronzu za vojskom. */
export function branaSiene(scene) { const k = new Kit(hluche, 655); k.box('wood', 0, 0, 0, 5.8, 4.6, 0.5, '#6a2a20', 0, { ao: 0.2 }); for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) k.add('metal', new THREE.SphereGeometry(0.13, 10, 6, 0, 6.3, 0, 1.6).rotateX(Math.PI / 2), -2.25 + x * 0.9, 0.6 + y * 0.85, 0.25, 0, 0, 0, ZLATO); const g = k.finish(scene); g.position.set(0, 0, BRANA); return g; }
export function truhlica(scene) { const k = new Kit(hluche, 656); k.box('wood', 0, 0, 0, 1.3, 0.6, 0.8, '#7a2018'); for (const s of [1, -1]) k.box('metal', s * 0.5, 0, 0, 0.1, 0.62, 0.84, ZLATO); k.add('metal', new THREE.CylinderGeometry(0.16, 0.16, 0.04, 18).rotateX(Math.PI / 2), 0, 0.42, 0.41, 0, 0, 0, ZLATO); const g = k.finish(scene), v = new Kit(hluche, 657); v.box('wood', 0, 0, 0.4, 1.36, 0.16, 0.86, '#8a2a20'); v.box('metal', 0, 0.16, 0.4, 1, 0.03, 0.12, ZLATO); const t = v.finish(g); scene.remove(t); g.add(t); t.position.set(0, 0.6, -0.4); g.position.set(TRUHLICA[0], 0, TRUHLICA[1]); g.rotation.y = -0.6; return { g, veko: t }; }
