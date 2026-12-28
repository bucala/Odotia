import * as THREE from 'three';
import { WHEEL_YAW } from './props.js';
import { TAU, rng } from '../core/math.js';
import { Kit } from './kit.js';
import { CollisionMap } from './CollisionMap.js';

/** Stred mlyna a miesta, okolo ktorých nesmú rásť stromy. */
export const MLYN = [80.2, 10.4];
const BARE = [[...MLYN, 9.5], [76.6, 17.6, 4], [33.4, -20.6, 3], [47.5, 28, 3], [67.5, -23.6, 3], [-12, 87, 4], [70, -56, 9]];
export const bare = (x, z) => BARE.some(([a, b, r]) => Math.hypot(x - a, z - b) < r);

/** Zrúcaný mlyn pri Zakliatom jazere: múry bez kusa strechy, mlynské kamene a kúsok hrádze. Koleso je predmet úlohy, preto stojí zvlášť. */
export function mlyn(k, H) {
  const r = rng(41), S = '#c8c0b0', D = '#5a4430', [x, z] = MLYN, y = H(x, z); k.at(x, y, z, WHEEL_YAW, () => {
    // +z mieri od jazera; koleso je na strane −z
    k.box('stone', 0, -1.6, 0, 6.2, 1.65, 5.2, '#a8a090', 0, { ao: 0.3 }); const wall = (a, b, w, d, h, y0 = 0) => { k.box('stone', a, y0, b, w, h, d, S, 0, { ao: 0.3 }); if (!y0) k.solidBox(a, b, w / 2, d / 2, h); };
    wall(0, -2.4, 6.2, 0.4, 3.4); wall(-2.9, 0, 0.4, 4.4, 3.4); wall(2.9, -1, 0.4, 2.6, 2.2); wall(2.9, 1.5, 0.4, 1.4, 0.8); wall(-1.9, 2.4, 2.4, 0.4, 2.7); wall(2.35, 2.4, 1.5, 0.4, 1.3);
    for (let i = 0; i < 9; i++) k.box('stone', -2.9 + (i % 5) * 1.35 + r() * 0.3, 2.2 + r() * 1.3, i % 2 ? -2.4 : 2.4, 0.5 + r() * 0.4, 0.3 + r() * 0.35, 0.42, '#b8b0a0', r() * 0.2);
    // krov, z ktorého polovica spadla
    for (let i = 0; i < 5; i++) for (const s of i > 2 ? [-1] : [1, -1]) k.add('wood', new THREE.BoxGeometry(0.16, 3.7, 0.16), -2.7 + i * 1.3, 4.45, s * 1.28, -s * 0.85, 0, 0, D); k.box('wood', -0.8, 5.55, 0, 4.1, 0.18, 0.18, D);
    for (let i = 0; i < 26; i++) { const c = i % 9, q = Math.floor(i / 9); if (c > 4 && r() < 0.55) continue; k.add('roof', new THREE.BoxGeometry(0.62, 0.05, 1.15), -2.75 + c * 0.6, 3.6 + q * 0.68, -2.35 + q * 0.78, -0.85, 0, (r() - 0.5) * 0.12, i % 3 ? '#8a6a5a' : '#6a7a58'); }
    k.add('wood', new THREE.BoxGeometry(0.17, 3.9, 0.17), 1.9, 1.3, 0.8, 0.5, 0, 0.95, D); k.add('wood', new THREE.BoxGeometry(0.15, 3.1, 0.15), 1.3, 0.55, 1.2, 1.1, 0.5, 0.5, D);
    // mlynské kamene, hriadeľ a prestretý stôl s jedným tanierom navyše
    k.cyl('stone', -0.6, 0.05, -0.9, 0.95, 0.95, 0.34, '#d8d0c0', 28); k.cyl('stone', -0.6, 0.42, -0.9, 0.9, 0.9, 0.3, '#c8c0b0', 28); k.cyl('wood', -0.6, 0.7, -0.9, 0.09, 0.09, 1.9, D, 10); k.add('wood', new THREE.TorusGeometry(0.62, 0.08, 6, 22).rotateX(Math.PI / 2), -0.6, 2.1, -0.9, 0, 0, 0, '#6a4e34'); k.add('wood', new THREE.CylinderGeometry(0.13, 0.13, 2.2, 10).rotateX(Math.PI / 2), -0.6, 1.62, -2, 0, 0, 0, D); k.solid(-0.6, -0.9, 0.95, 1);
    k.box('wood', -2, 0.7, 1.2, 1.1, 0.08, 1.5, '#7a5a3c'); for (const a of [1, -1]) for (const b of [1, -1]) k.box('wood', -2 + a * 0.45, 0, 1.2 + b * 0.62, 0.09, 0.7, 0.09, D); for (const [a, b] of [[-0.28, -0.45], [-0.28, 0.45], [0.28, 0]]) k.cyl('metal', -2 + a, 0.78, 1.2 + b, 0.15, 0.09, 0.03, '#b8b0a8', 16); k.solidBox(-2, 1.2, 0.55, 0.75, 0.9);
    for (let i = 0; i < 3; i++) k.add('flag', new THREE.SphereGeometry(0.36, 12, 9).scale(1, 0.8, 0.8), 1.9 + (i % 2) * 0.55, 0.26, -1.7 + i * 0.35, 0, i, 0, '#a8997a'); k.barrel(-3.7, 2.1); for (let i = 0; i < 7; i++) k.rock(-4 + r() * 8.5, 0, 3.2 + r() * 1.8, 0.25 + r() * 0.35, { solid: false, color: '#b8b0a0' });
    for (let i = 0; i < 110; i++) { const c = Math.floor(r() * 5), x = [-2.6, -1.4, 1.9, 2.7, -2.2][c] + (r() - 0.5) * 0.8, t = r(); if (c > 1 && c < 4 && t > 0.6) continue; k.add('flag', new THREE.SphereGeometry(0.1 + r() * 0.07, 6, 4).scale(1, 0.85, 0.3), x, 0.1 + t * 2.3, 2.62, (r() - 0.5) * 0.8, (r() - 0.5) * 0.9, r() * 3, ['#2f4a24', '#3a5a2c', '#263e20'][i % 3]); } k.light(-0.6, 2.2, 0.6, '#90c8d8', 0.7, false);
  });
}

/** Pivnica pod Katovým domom: suché steny, rebrík hore a Blažejova skrýša. */
export function pivnica(def) {
  const map = new CollisionMap({ bounds: def.bounds }), k = new Kit(map, 53), S = '#b0a498', D = '#5e4430', r = rng(7), W = 5, L = 6, HH = 3; k.box('cobble', 0, -0.4, 0, W * 2 + 1, 0.4, L * 2 + 1, '#8a8078');
  for (const s of [1, -1]) { k.box('stone', s * (W + 0.4), 0, 0, 0.8, HH, L * 2 + 1.6, S, 0, { ao: 0.35 }); k.box('stone', 0, 0, s * (L + 0.4), W * 2 + 1.6, HH, 0.8, S, 0, { ao: 0.35 }); } k.box('wood', 0, HH, 0, W * 2 + 1, 0.12, L * 2 + 1, '#4a3626'); for (let i = 0; i < 6; i++) k.box('wood', 0, HH - 0.26, -5 + i * 2, W * 2, 0.26, 0.24, D);
  // rebrík k padacím dverám
  for (const s of [1, -1]) k.add('wood', new THREE.BoxGeometry(0.09, 3.2, 0.09), 3.4 + s * 0.32, 1.5, 5.75, -0.12, 0, 0, '#7a5a3c'); for (let i = 0; i < 8; i++) k.box('wood', 3.4, 0.25 + i * 0.36, 5.92 - i * 0.043, 0.62, 0.06, 0.07, '#8a6844');
  // stolička, posteľ zo slamy, zoznam na stole a sekera, ktorá nikdy nesekla
  k.cyl('wood', -1.7, 0, -2.3, 0.26, 0.24, 0.42, '#7a5a3c', 12); k.box('flag', -3.7, 0, -3.9, 1.5, 0.28, 2.3, '#b89a58', 0, { ao: 0.2 }); k.box('flag', -3.7, 0.28, -3.6, 1.4, 0.08, 1.6, '#5a4a5a'); k.solidBox(-3.7, -3.9, 0.75, 1.15, 0.4);
  k.box('wood', 0.2, 0.72, -3.6, 1.6, 0.08, 0.85, '#8a6844'); for (const a of [1, -1]) for (const b of [1, -1]) k.box('wood', 0.2 + a * 0.7, 0, -3.6 + b * 0.34, 0.09, 0.72, 0.09, D); k.solidBox(0.2, -3.6, 0.8, 0.42, 0.9); k.box('plaster', 0, 0.805, -3.55, 0.36, 0.012, 0.85, '#f2e8d0', 0.12); for (let i = 0; i < 9; i++) k.box('flag', -0.02 + (r() - 0.5) * 0.03, 0.82, -3.9 + i * 0.085, 0.2 + r() * 0.08, 0.004, 0.018, '#3a2a20', 0.12); k.cyl('plaster', 0.65, 0.8, -3.7, 0.035, 0.03, 0.2, '#f4ead0', 8); k.add('glow', new THREE.SphereGeometry(0.028, 8, 6).scale(1, 1.9, 1), 0.65, 1.06, -3.7, 0, 0, 0, '#ffd070', { vary: 0 }); k.light(0.65, 1.7, -3.6, '#ffb868', 1.9, false);
  k.add('wood', new THREE.CylinderGeometry(0.028, 0.03, 1.2, 8), -4.75, 0.62, 0.4, 0, 0, 0.18, '#6a4a2c'); k.add('metal', new THREE.CylinderGeometry(0.26, 0.26, 0.035, 18, 1, false, 0.5, 2.1).rotateX(Math.PI / 2), -4.72, 1.1, 0.4, 0, 0, 0.18, '#7a7e88');
  for (const [x, z] of [[4.3, -4.9], [3.4, -5.1], [4.3, -4], [-4.3, 4.9]]) k.barrel(x, z); k.crate(-3.2, 5, 0.8, 0, 0.3); k.crate(4.3, -2.6, 0.75, 0, 0.1); for (let i = 0; i < 6; i++) k.cyl('metal', -4.7, 1.55, -1.6 + i * 0.5, 0.07, 0.06, 0.2, ['#4a7a5a', '#8a4a7a', '#4a6a9a'][i % 3], 10); k.box('wood', -4.75, 1.48, -0.35, 0.4, 0.06, 3.1, D); k.torch(4.7, 1.7, 1.2); k.torch(-4.7, 1.7, 3); k.light(0, 2.4, 2, '#ffb070', 1.3, false);
  return { map, kit: k, meshes: [] };
}
