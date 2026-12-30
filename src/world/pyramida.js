import * as THREE from 'three';
import { Kit } from './kit.js';
import { CollisionMap } from './CollisionMap.js';
import { TYRKYS, lampa, macka, stlp, znak } from './zahar.js';

/** Stena medzi chodbou a hrobom, posuvný kameň, sarkofág a truhlica. */
export const STENA = -5.4, SARKOFAG = [0, -10.6], TRUHLA = [3.9, -11.8];
const S = '#e2c492', T = '#c8a468';
/** Vnútro Laftovej pyramídy: svetlá chodba s tromi nápismi a za kameňom hrob jeho otca. */
export function pyramida(def) {
  const map = new CollisionMap({ bounds: def.bounds }), k = new Kit(map, 304), W = 6.6, L = 14.8, H = 6.4, meshes = [];
  k.box('sandstone', 0, -0.45, 0, W * 2 + 2, 0.45, L * 2 + 2, '#d8b882'); for (const s of [1, -1]) { k.box('sandstone', s * (W + 0.5), -0.4, 0, 1, H, L * 2 + 2, S, 0, { ao: 0.35 }); k.box('sandstone', 0, -0.4, s * (L + 0.5), W * 2 + 2, H + 3, 1, S, 0, { ao: 0.3 }); }
  // stupňovitý strop sa zužuje ako pyramída zvonka
  for (let i = 0; i < 5; i++) for (const s of [1, -1]) k.box('sandstone', s * (W - 0.55 - i * 1.15), H - 0.75 + i * 0.55, 0, 1.3, 0.6, L * 2 + 1, i % 2 ? S : T); k.box('sandstone', 0, H + 2, 0, 3, 0.5, L * 2 + 1, T);
  for (const x of [-1, 1]) k.box('flag', x * 1.35, 0.005, 4.4, 0.12, 0.012, 18.6, TYRKYS); for (let i = 0; i < 9; i++) k.box('sandstone', 0, 0, 12.6 - i * 2.05, 2.5, 0.014, 1.9, i % 2 ? '#ecd0a0' : '#dcb880');
  for (const z of [11, 6, 0]) for (const s of [1, -1]) stlp(k, s * 4.3, z, 5.3, 0.8); for (const z of [9, 3, -3]) for (const s of [1, -1]) { k.at(s * (W - 0.06), 0, z, -s * Math.PI / 2, () => { k.box('sandstone', 0, 0.55, -0.02, 2.5, 2.7, 0.12, '#f0d8a8'); for (let a = 0; a < 5; a++) for (let b = 0; b < 4; b++) znak(k, -0.88 + a * 0.44, 2.75 - b * 0.55, 0.05, (a * 3 + b * 5 + z + 40) % 8, 0.32, ['#2c3878', '#b8322e', TYRKYS, '#8a5a1c'][(a + b) % 4]); }); lampa(k, s * (W - 0.5), 2.2, z + 2.2, 1.2, '#ffb04a', 1.1); }
  for (const s of [1, -1]) { macka(k, s * 2.7, STENA + 2, 0, 0.75); k.box('sandstone', s * 4.15, -0.4, STENA, 5.3, H + 3, 0.9, S, 0, { ao: 0.25 }); k.solidBox(s * 4.15, STENA, 2.65, 0.45, 8); k.box('metal', s * 1.62, 0, STENA + 0.42, 0.16, 3.7, 0.1, '#d8a83c'); } k.box('sandstone', 0, 3.6, STENA, 3.2, H - 1, 0.9, S); k.box('metal', 0, 3.62, STENA + 0.42, 3.4, 0.18, 0.1, '#d8a83c');
  // hrob
  const [x, z] = SARKOFAG; k.box('sandstone', x, 0, z, 3.6, 0.32, 4.6, '#c89a5c'); k.box('basalt', x, 0.32, z, 2, 0.95, 3.4, '#3a3a4c'); k.box('metal', x, 1.27, z, 2.16, 0.14, 3.56, '#d8a83c'); k.add('metal', new THREE.CapsuleGeometry(0.56, 1.5, 8, 22).rotateX(Math.PI / 2).scale(1, 0.62, 1), x, 1.42, z - 0.05, 0, 0, 0, '#e0b048'); k.add('metal', new THREE.SphereGeometry(0.36, 20, 14).scale(1, 0.75, 1.1), x, 1.62, z - 1.05, 0, 0, 0, '#f0c860'); for (let i = 0; i < 7; i++) k.box('flag', x, 1.7 - Math.abs(i - 3) * 0.012, z - 0.35 + i * 0.26, 0.86 - i * 0.05, 0.03, 0.1, i % 2 ? '#2c3878' : TYRKYS); k.solidBox(x, z, 1.05, 1.75, 1.6);
  for (const s of [1, -1]) { lampa(k, s * 2.4, 1.1, z + 2.1, 1.4, '#ffc060', 1.4); k.cyl('sandstone', s * 2.4, 0, z + 2.1, 0.24, 0.18, 1.05, T, 10); k.solid(s * 2.4, z + 2.1, 0.3, 1.4); } k.light(0, 4.4, z, '#ffd890', 1.6, false); k.light(0, 4.2, 8, '#ffd8a0', 1.1, false); k.light(0, 4.2, 0, '#ffd8a0', 1.1, false);
  // rozbité čierne zrkadlo na zadnej stene
  k.at(0, 3.1, -L + 0.06, 0, () => { k.add('metal', new THREE.TorusGeometry(1.25, 0.12, 10, 40), 0, 0, 0, 0, 0, 0, '#d8a83c'); for (let i = 0; i < 9; i++) { const a = i * 0.698, s = new THREE.Shape(); s.moveTo(0.1, 0.05); s.lineTo(Math.cos(a) * 1.15, Math.sin(a) * 1.15); s.lineTo(Math.cos(a + 0.6) * 1.12, Math.sin(a + 0.6) * 1.12); k.add('metal', new THREE.ShapeGeometry(s), i % 3 * 0.02, 0, 0.02 + (i % 2) * 0.02, 0, (i % 3 - 1) * 0.08, 0, '#0c0a14', { vary: 0 }); } });
  return { map, kit: k, meshes, fireflies: '#ffd890' };
}
/** Kameň, ktorý zatvára hrob. */
export function kamen(scene) { const k = new Kit({ add() {} }, 305); k.box('sandstone', 0, 0, 0, 3.1, 3.62, 0.62, '#caa264', 0, { ao: 0.2 }); for (let i = 0; i < 3; i++) znak(k, -0.8 + i * 0.8, 2, 0.32, i * 2, 0.62, '#2c3878'); const g = k.finish(scene); g.position.set(0, 0, STENA); return g; }
export function truhla(scene) { const k = new Kit({ add() {} }, 306); k.box('metal', 0, 0, 0, 1.3, 0.62, 0.8, '#c8963c'); for (const s of [1, -1]) k.box('flag', s * 0.45, 0, 0.005, 0.1, 0.64, 0.83, TYRKYS); const g = k.finish(scene), v = new Kit({ add() {} }, 307); v.add('metal', new THREE.CylinderGeometry(0.4, 0.4, 1.3, 18, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), 0, 0, 0.4, 0, 0, 0, '#d8a84a'); const t = v.finish(g); scene.remove(t); g.add(t); t.position.set(0, 0.62, -0.4); g.position.set(TRUHLA[0], 0, TRUHLA[1]); g.rotation.y = -0.5; return { g, veko: t }; }
