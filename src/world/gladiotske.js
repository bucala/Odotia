import * as THREE from 'three';
import { Kit } from './kit.js';
import { zbran } from './gladiotia.js';

const hluche = { add() {} };
/** Koľko rôznych zbraní sa strieda v rukách sochy. */
export const ZBRANI = 6;
/** Čierny štít nad trónom: celý a rozbitý. */
export function stit(scene, rozbity) {
  const g = new THREE.Group(), k = new Kit(hluche, 61), z = new Kit(hluche, 62); for (const q of [k, z]) { q.add('metal', new THREE.TorusGeometry(1.5, 0.15, 10, 44), 0, 0, 0, 0, 0, 0, '#6a707c'); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; q.add('metal', new THREE.ConeGeometry(0.1, 0.42, 5), Math.sin(a) * 1.72, Math.cos(a) * 1.72, 0, 0, 0, -a, '#8a909c'); } }
  k.add('metal', new THREE.SphereGeometry(2.2, 40, 14, 0, 6.283, 0, 0.75).rotateX(Math.PI / 2).translate(0, 0, -1.62), 0, 0, 0, 0, 0, 0, '#08070e', { vary: 0 }); k.add('glow', new THREE.TorusGeometry(1.36, 0.02, 6, 44), 0, 0, 0.06, 0, 0, 0, '#7a4ad0', { vary: 0 });
  for (let i = 0; i < 7; i++) { const a = i * 0.9, s = new THREE.Shape(); s.moveTo(Math.cos(a) * 0.5, Math.sin(a) * 0.5); s.lineTo(Math.cos(a) * 1.42, Math.sin(a) * 1.42); s.lineTo(Math.cos(a + 0.5) * 1.42, Math.sin(a + 0.5) * 1.42); z.add('metal', new THREE.ShapeGeometry(s), 0, 0, 0.03, 0, 0, 0, '#08070e', { vary: 0 }); }
  const a = k.finish(g), b = z.finish(g); a.visible = !rozbity; b.visible = !!rozbity; scene.add(g); return g;
}
/** Signálny oheň na kamennom podstavci, plameň sa zapaľuje zvlášť. */
export function vatraOhna(scene) {
  const k = new Kit(hluche, 63); k.cyl('stone', 0, -0.4, 0, 0.75, 0.55, 1.7, '#a4a8b0', 8); k.cyl('metal', 0, 1.3, 0, 0.35, 0.72, 0.42, '#3a3836', 12); for (let i = 0; i < 6; i++) { const a = i * 1.05; k.add('wood', new THREE.CylinderGeometry(0.07, 0.08, 0.95, 7), Math.sin(a) * 0.2, 1.85, Math.cos(a) * 0.2, Math.cos(a) * -0.5, 0, Math.sin(a) * 0.5, '#5a4030'); } const g = k.finish(scene);
  const p = new Kit(hluche, 64); for (let i = 0; i < 5; i++) { const a = i * 1.257; p.add('glow', new THREE.ConeGeometry(0.2, 1.1 + (i % 2) * 0.45, 7), Math.sin(a) * 0.17, 0.5, Math.cos(a) * 0.17, 0, 0, 0, i % 2 ? '#ffb040' : '#ff7a24'); } const plamen = p.finish(g); plamen.position.y = 1.75; plamen.visible = false; return { g, plamen };
}
const KORUNY = ['#8e929c', '#9a948c', '#949aa2', '#8a8e96'];
/** Kamenný kráľ s natiahnutou rukou, v ktorej drží jednu zo šiestich zbraní. Druhá v poradí tretia je kráľovná. */
export function socha(scene, i) {
  const k = new Kit(hluche, 70 + i), c = KORUNY[i], zena = i === 2; k.box('stone', 0, -0.4, 0, 1.6, 1.1, 1.6, '#a4a8b0'); k.box('stone', 0, 0.7, 0, 1.3, 0.14, 1.3, '#8a8e96'); k.cyl('stone', 0, 0.84, 0, zena ? 0.62 : 0.5, 0.34, 1.5, c, 14); k.cyl('stone', 0, 2.34, 0, 0.32, 0.44, 0.85, c, 14); k.add('stone', new THREE.SphereGeometry(0.46, 14, 8, 0, 6.283, 0, 1.6).scale(1, 0.5, 0.75), 0, 3.17, 0, 0, 0, 0, c); k.add('stone', new THREE.SphereGeometry(0.24, 16, 12).scale(0.92, 1.15, 1), 0, 3.6, 0.02, 0, 0, 0, c); if (!zena) k.add('stone', new THREE.ConeGeometry(0.17, 0.42, 9).rotateX(Math.PI), 0, 3.34, 0.13, -0.15, 0, 0, c); else k.cyl('stone', 0, 2.9, -0.13, 0.2, 0.22, 0.8, c, 10);
  k.cyl('stone', 0, 3.72, 0, 0.21, 0.25, 0.12, '#b4b8c0', 12); for (let j = 0; j < 7; j++) { const a = j / 7 * 6.283; k.add('stone', new THREE.ConeGeometry(0.045, 0.16, 4), Math.sin(a) * 0.23, 3.9, Math.cos(a) * 0.23, 0, 0, 0, '#b4b8c0'); }
  for (const s of [1, -1]) { const d = s > 0; k.add('stone', new THREE.CylinderGeometry(0.12, 0.14, 0.75, 9), s * 0.46, 2.82, d ? 0.16 : 0.02, d ? -0.6 : 0, 0, s * 0.18, c); k.add('stone', new THREE.CylinderGeometry(0.1, 0.12, 0.7, 9), s * 0.52, 2.5, d ? 0.62 : 0.22, d ? 1.5 : 0.7, 0, 0, c); } k.add('stone', new THREE.SphereGeometry(0.14, 10, 8), 0.52, 2.5, 0.98, 0, 0, 0, c); k.box('stone', 0, 0.2, 0.82, 0.9, 0.3, 0.06, '#c4c8d0'); const g = k.finish(scene);
  const zbrane = Array.from({ length: ZBRANI }, (_, j) => { const w = new Kit(hluche, 80 + j); zbran(w, j, 0, 0, 0, 0, 0, 1.25); const o = w.finish(g); o.position.set(0.52, 1.55, 1); return o; }); return { g, zbrane };
}
/** Zbraň štyroch kráľov, ktorá vystúpi z pomníka. */
export function otvorDvor(scene) { const g = new THREE.Group(), k = new Kit(hluche, 90); k.add('glow', new THREE.OctahedronGeometry(0.24).scale(0.7, 2.6, 0.7), 0, 0, 0, 0, 0, 0, '#a8c4ff'); for (let i = 0; i < 4; i++) { const a = i * 1.571; zbran(k, [2, 0, 3, 5][i], Math.sin(a) * 0.5, -0.7, Math.cos(a) * 0.5, 0, 0, 0.6); } k.finish(g).position.y = 1.7; scene.add(g); return g; }
