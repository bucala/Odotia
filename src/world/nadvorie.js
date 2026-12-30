import { lozko } from './pribytky.js';
import * as THREE from 'three';

const W = Math.PI / 2, OAK = '#7a5a3a', DARK = '#5a4230', HAY = ['#c8a850', '#b8963e', '#d4b864'], GREEN = ['#3e5a2c', '#4c6a34', '#34502a'], RED = '#8a1a1e', CREAM = '#e4d6b8';
/** Miesta stavieb na nádvorí. Voľné ostávajú cesty medzi bránami, dverami, postavami a úlohami; stráži to tests/nadvorie.test.js. */
export const STAVBY = {
  fontana: [0, 30], sypka: [-21, 29], vyhna: [22.5, 27], mastal: [-21, 6.3], trebuset: [24, 9.5], veze: [[41, 40, 2.3, 15], [-41, 41, 2.3, 15]], stanky: [[17.6, 35.2, RED], [22.4, 35.2, '#2a4a7a']],
  carodejna: [-20.5, -24], stany: [[21.5, -27.2, RED], [23.2, -13, '#24457a']], domy: [[31, 73, -W], [-31, 73, W]],
};
const lathe = (l, seg = 24) => new THREE.LatheGeometry(l.map(([a, b]) => new THREE.Vector2(a, b)), seg);

/** Kôpka sena alebo slamy. */
function seno(k, x, z, s = 1) { for (let i = 0; i < 5; i++) { const a = i * 1.3, d = i ? 0.45 * s : 0; k.add('flag', new THREE.SphereGeometry((0.62 - i * 0.05) * s, 9, 6).scale(1, 0.62, 1), x + Math.sin(a) * d, 0.24 * s + (i ? 0 : 0.16 * s), z + Math.cos(a) * d, 0, a, 0, HAY[i % 3], { vary: 0.25 }); } for (let i = 0; i < 16; i++) { const a = k.r() * 6.28, d = k.r() * 0.95 * s; k.box('flag', x + Math.sin(a) * d, 0.05 + k.r() * 0.5 * s * (1 - d / s), z + Math.cos(a) * d, 0.02, 0.03, 0.55, HAY[i % 3], k.r() * 3); } }
const balik = (k, x, y, z, ry = 0) => { k.box('flag', x, y, z, 1.05, 0.5, 0.6, HAY[(x * 7 | 0) & 1], ry, { vary: 0.2 }); for (const q of [-0.28, 0.28]) k.at(x, y, z, ry, () => k.box('flag', q, -0.005, 0, 0.03, 0.515, 0.615, '#6a5230')); };
function vrecia(k, x, z, n = 3) { for (let i = 0; i < n; i++) k.add('flag', lathe([[0, 0], [0.27, 0.02], [0.33, 0.14], [0.31, 0.4], [0.2, 0.6], [0.08, 0.68], [0.14, 0.78], [0, 0.72]], 12), x + (i % 2) * 0.62, i > 1 ? 0.55 : 0, z + (i > 1 ? 0.1 : (i % 2) * 0.12), 0, i, 0, i % 2 ? '#8a7650' : '#9a865c'); k.solidBox(x + 0.31, z, 0.6, 0.35, 0.9); }
/** Koleso s lúčmi, stojace v rovine z–y. */
function koleso(k, x, y, z, r) { k.add('wood', new THREE.TorusGeometry(r - 0.05, 0.05, 7, 24).rotateY(W), x, y, z, 0, 0, 0, OAK); k.add('metal', new THREE.TorusGeometry(r, 0.018, 5, 24).rotateY(W), x, y, z, 0, 0, 0, '#5a5652'); for (let i = 0; i < 4; i++) k.add('wood', new THREE.BoxGeometry(0.045, r * 1.9, 0.055), x, y, z, i * Math.PI / 4, 0, 0, '#8a6844'); k.add('wood', new THREE.CylinderGeometry(0.09, 0.09, 0.2, 10).rotateZ(W), x, y, z, 0, 0, 0, DARK); }
/** Voz s ojom; `naklad` je seno, sudy alebo vrecia. */
function voz(k, x, z, ry, naklad) {
  k.at(x, 0, z, ry, () => {
    for (const s of [1, -1]) { koleso(k, s * 0.86, 0.56, -0.15, 0.56); k.box('wood', s * 0.66, 0.92, 0, 0.06, 0.42, 2.5, OAK); for (const q of [-1.1, 0, 1.1]) k.box('wood', s * 0.7, 0.78, q, 0.07, 0.72, 0.08, DARK); k.add('wood', new THREE.BoxGeometry(0.08, 0.08, 1.9), s * 0.3, 0.52, 2.05, 0.2, 0, 0, OAK); }
    k.box('wood', 0, 0.78, 0, 1.36, 0.08, 2.5, '#8a6a48'); k.box('wood', 0, 0.92, -1.24, 1.36, 0.42, 0.06, OAK); k.add('wood', new THREE.CylinderGeometry(0.05, 0.05, 1.8, 8).rotateZ(W), 0, 0.56, -0.15, 0, 0, 0, DARK);
    if (naklad === 'seno') { for (const [q, h, u] of [[-0.6, 0.95, 0.72], [0.1, 1.1, 0.8], [0.75, 0.9, 0.66]]) k.add('flag', new THREE.SphereGeometry(u, 10, 7).scale(0.95, 0.75, 0.95), 0, h + 0.2, q, 0, 0, 0, HAY[(u * 10 | 0) % 3], { vary: 0.25 }); }
    else if (naklad === 'sudy') for (const [a, b] of [[-0.3, -0.7], [0.32, -0.6], [0, 0.2]]) k.barrel(a, b, 0.86, 0.8); else for (let i = 0; i < 4; i++) k.crate((i % 2 - 0.5) * 0.62, (i >> 1) * 0.75 - 0.65, 0.58, 0.86, i * 0.4);
  }); const c = k.at(x, 0, z, ry, () => k.solidBox(0, 0, 0.95, 1.35, 1.3)); return c;
}
function lavica(k, x, z, ry = 0) { k.at(x, 0, z, ry, () => { k.box('stone', 0, 0.42, 0, 1.9, 0.13, 0.5, '#d8d0c4'); for (const s of [1, -1]) k.box('stone', s * 0.68, 0, 0, 0.26, 0.42, 0.42, '#c4bcb0'); k.solidBox(0, 0, 0.95, 0.27, 0.55); }); }
/** Murovaný záhon: ker, kvety a trávnik. */
function zahon(k, x, z, w, d, kvet) {
  for (const s of [1, -1]) { k.box('stone', x, 0, z + s * (d / 2 - 0.1), w, 0.46, 0.2, '#cfc6ba'); k.box('stone', x + s * (w / 2 - 0.1), 0, z, 0.2, 0.46, d - 0.4, '#cfc6ba'); } k.box('flag', x, 0, z, w - 0.36, 0.38, d - 0.36, '#3a2c20'); const n = Math.round(w * d * 5);
  for (let i = 0; i < n; i++) { const a = x + (k.r() - 0.5) * (w - 0.7), b = z + (k.r() - 0.5) * (d - 0.7), g = k.r(); k.add('flag', new THREE.IcosahedronGeometry(0.2 + g * 0.14, 0).scale(1, 0.85, 1), a, 0.5 + g * 0.14, b, g * 5, g * 9, 0, GREEN[i % 3], { vary: 0.3 }); if (i % 2) k.add('flag', new THREE.OctahedronGeometry(0.062), a + 0.07, 0.76 + g * 0.16, b + 0.05, g, g * 3, 0, i % 3 ? kvet : '#f0e4d4'); } k.solidBox(x, z, w / 2, d / 2, 0.9);
}
/** Stojan so zbraňami. */
function stojan(k, x, z, ry) { k.at(x, 0, z, ry, () => { for (const s of [1, -1]) k.box('wood', s * 0.95, 0, 0, 0.1, 1.5, 0.1, DARK); for (const y of [0.45, 1.35]) k.box('wood', 0, y, 0, 2.0, 0.08, 0.1, OAK); for (let i = 0; i < 6; i++) { const q = -0.75 + i * 0.3; if (i % 3 === 2) { k.add('wood', new THREE.CylinderGeometry(0.02, 0.02, 2.2, 6), q, 1.08, 0.1, 0.09, 0, 0, '#8a6a44'); k.add('metal', new THREE.ConeGeometry(0.05, 0.26, 6), q, 2.27, 0.21, 0.09, 0, 0, '#b8bec8'); } else { k.add('metal', new THREE.BoxGeometry(0.055, 0.95, 0.018), q, 0.72, 0.09, 0.07, 0, 0, '#b8bec8'); k.add('metal', new THREE.BoxGeometry(0.2, 0.04, 0.045), q, 1.2, 0.12, 0.07, 0, 0, '#a08040'); k.add('wood', new THREE.CylinderGeometry(0.02, 0.02, 0.2, 6), q, 1.32, 0.13, 0.07, 0, 0, DARK); } } k.solidBox(0, 0.05, 1.05, 0.3, 1.5); }); }
/** Lampáš na stĺpe. */
function lampas(k, x, z, power = 0) { k.box('stone', x, 0, z, 0.34, 0.3, 0.34, '#b8b0a6'); k.cyl('metal', x, 0.3, z, 0.05, 0.04, 2.5, '#34302e', 8); k.box('metal', x, 2.78, z, 0.3, 0.04, 0.3, '#34302e'); k.box('glow', x, 2.82, z, 0.19, 0.28, 0.19, '#ffb050'); for (const a of [1, -1]) for (const b of [1, -1]) k.box('metal', x + a * 0.12, 2.82, z + b * 0.12, 0.025, 0.3, 0.025, '#34302e'); k.add('metal', new THREE.ConeGeometry(0.25, 0.22, 4).rotateY(Math.PI / 4), x, 3.23, z, 0, 0, 0, '#34302e'); if (power) k.light(x, 2.95, z, '#ffab58', power, false); k.solid(x, z, 0.2, 3); }

/** Fontána so sochou: osemhranná nádrž, dva kamenné taniere a voda. */
function fontana(k, [x, z], S) {
  k.at(x, 0, z, 0, () => {
    k.cyl('stone', 0, 0, 0, 2.75, 2.7, 0.16, '#c8beb2', 8); k.add('stone', lathe([[2.35, 0.16], [2.4, 0.72], [2.5, 0.78], [2.5, 0.9], [2.08, 0.9], [2.06, 0.3], [0, 0.3]], 8), 0, 0, 0, 0, 0, 0, S); k.add('metal', new THREE.CircleGeometry(2.1, 24).rotateX(-W), 0, 0.72, 0, 0, 0, 0, '#2a5468'); k.add('stone', lathe([[0.5, 0.2], [0.42, 0.7], [0.26, 0.95], [0.24, 1.5], [0.4, 1.62], [1.1, 1.86], [1.16, 1.98], [1.02, 1.98], [0.3, 1.8], [0, 1.8]]), 0, 0, 0, 0, 0, 0, '#d4cabd');
    k.add('metal', new THREE.CircleGeometry(1.03, 20).rotateX(-W), 0, 1.93, 0, 0, 0, 0, '#3a6a80'); k.add('stone', lathe([[0.2, 1.8], [0.15, 2.5], [0.3, 2.62], [0.56, 2.76], [0.58, 2.84], [0, 2.8]]), 0, 0, 0, 0, 0, 0, '#d4cabd'); k.add('stone', new THREE.SphereGeometry(0.17, 14, 10).scale(1, 1.35, 1), 0, 3.05, 0, 0, 0, 0, S);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.2, c = new THREE.CatmullRomCurve3([[1.12, 1.96], [1.34, 1.9], [1.5, 1.5], [1.58, 0.74]].map(([q, y]) => new THREE.Vector3(Math.sin(a) * q, y, Math.cos(a) * q))); k.add('metal', new THREE.TubeGeometry(c, 8, 0.022, 5), 0, 0, 0, 0, 0, 0, '#b8d4e0'); k.add('metal', new THREE.TorusGeometry(0.12, 0.012, 4, 14).rotateX(W), Math.sin(a) * 1.58, 0.735, Math.cos(a) * 1.58, 0, 0, 0, '#a8c8d4'); }
    k.solid(0, 0, 2.55, 1.0); k.solid(0, 0, 0.6, 2.9);
  });
}
/** Otvorená vyhňa pre hradného kováča. */
function vyhna(k, [x, z], S) {
  k.at(x, 0, z, 0, () => {
    for (const a of [1, -1]) for (const b of [1, -1]) { k.box('stone', a * 3.4, 0, b * 2.5, 0.6, 0.6, 0.6, S); k.box('wood', a * 3.4, 0.6, b * 2.5, 0.3, 2.5, 0.3, OAK); k.solid(a * 3.4, b * 2.5, 0.36, 3); k.add('wood', new THREE.BoxGeometry(0.14, 1.1, 0.14), a * 3.02, 2.75, b * 2.5, 0, 0, a * -0.78, DARK); }
    for (const b of [1, -1]) k.box('wood', 0, 3.05, b * 2.5, 7.4, 0.26, 0.28, OAK); for (const a of [-3.4, 0, 3.4]) k.box('wood', a, 3.1, 0, 0.22, 0.24, 5.4, OAK); k.at(0, 0, 0, W, () => k.roofGable(5.2, 7.4, 1.9, 3.3, 'slate', '#ffffff', 0.35)); for (const a of [1, -1]) k.add('wood', new THREE.ShapeGeometry(new THREE.Shape([[-2.5, 0], [2.5, 0], [0, 1.8]].map((p) => new THREE.Vector2(...p)))).rotateY(a * W), a * 3.4, 3.3, 0, 0, 0, 0, '#6a4e34');
    // výheň s komínom, ohniskom a mechmi
    k.box('stone', -2.1, 0, -1.2, 1.9, 0.95, 1.6, '#b4a89c'); k.box('stone', -2.1, 0.95, -1.8, 1.9, 4.9, 0.5, '#a89c90'); k.add('stone', new THREE.CylinderGeometry(0.5, 1.25, 1.1, 4).rotateY(Math.PI / 4), -2.1, 2.7, -1.35, 0, 0, 0, '#9c9084'); k.box('stone', -2.1, 3.1, -1.55, 1.0, 3.2, 0.95, '#a89c90'); k.box('stone', -2.1, 6.3, -1.55, 1.2, 0.16, 1.15, '#8c8074');
    for (let i = 0; i < 14; i++) k.add(i % 3 ? 'glow' : 'stone', new THREE.IcosahedronGeometry(0.09 + k.r() * 0.05, 0), -2.1 + (k.r() - 0.5) * 1.1, 0.99, -1.05 + (k.r() - 0.5) * 0.8, k.r() * 3, 0, 0, i % 3 ? ['#ff6a1a', '#ff9a30'][i % 2] : '#2a2624'); k.light(-2.1, 1.35, -0.95, '#ff7a30', 1.5); k.solidBox(-2.1, -1.35, 1.0, 0.95, 3.2);
    k.add('flag', new THREE.CylinderGeometry(0.42, 0.42, 0.24, 14).scale(1, 1, 0.75), -0.75, 1.0, -1.3, 0, 0, W * 0.8, '#5a3626'); k.box('wood', -0.75, 0, -1.3, 0.6, 0.75, 0.5, DARK); k.solid(-0.75, -1.3, 0.45, 1.2);
    // nákova na pni, kaď a police
    k.cyl('wood', -0.3, 0, 0.55, 0.36, 0.32, 0.55, '#6a4c30', 12); k.box('metal', -0.3, 0.55, 0.55, 0.26, 0.16, 0.22, '#4a4a50'); k.box('metal', -0.3, 0.71, 0.55, 0.62, 0.15, 0.26, '#565860'); k.add('metal', new THREE.ConeGeometry(0.11, 0.36, 10).rotateZ(W), -0.78, 0.79, 0.55, 0, 0, 0, '#565860'); k.box('metal', -0.18, 0.86, 0.55, 0.2, 0.03, 0.05, '#ff7a30'); k.solid(-0.3, 0.55, 0.42, 1); k.barrel(1.1, -1.7, 0, 1); k.solid(1.1, -1.7, 0.42, 1);
    k.model('wooden_table_02', 2.4, 0, -1.4, 0, [1.7, 0.85, 0.8], () => k.box('wood', 2.4, 0.75, -1.4, 1.7, 0.09, 0.8, OAK)); for (let i = 0; i < 5; i++) k.box('metal', 1.8 + i * 0.28, 0.86, -1.4, 0.05, 0.04, 0.5 + (i % 2) * 0.12, '#9a9ea8', i * 0.13); k.solidBox(2.4, -1.4, 0.9, 0.45, 1); k.model('wooden_bucket_01', 1.3, 0, 0.9, 1, 0.95);
  }); stojan(k, x + 2.2, z + 3.6, Math.PI);
}
/** Maštaľ pri hradbe: päť otvorených státí pod bridlicovou strechou. */
function mastal(k, [x, z], S) {
  k.at(x, 0, z, 0, () => {
    k.box('stone', 0, -0.4, -2.0, 17, 3.5, 0.4, S); for (const s of [1, -1]) k.box('stone', s * 8.4, -0.4, -0.2, 0.4, 3.2, 3.6, S); k.solidBox(0, -2.0, 8.6, 0.3, 3.2); for (const s of [1, -1]) k.solidBox(s * 8.4, -0.2, 0.3, 1.9, 3.2);
    for (let i = 0; i <= 5; i++) { const q = -8.2 + i * 3.28; k.box('wood', q, -0.3, 1.7, 0.24, 3.0, 0.24, OAK); k.solid(q, 1.7, 0.2, 2.8); if (i && i < 5) { k.box('wood', q, 0, -0.4, 0.09, 1.25, 3.0, '#7a5c3e'); k.box('wood', q, 1.25, -0.4, 0.15, 0.1, 3.1, DARK); k.solidBox(q, -0.4, 0.1, 1.5, 1.35); } } k.box('wood', 0, 2.68, 1.7, 17, 0.24, 0.28, OAK);
    const L = Math.hypot(4.7, 1.25); k.add('slate', new THREE.BoxGeometry(17.8, 0.14, L), 0, 3.35, 0.05, Math.atan2(1.25, 4.7), 0, 0, '#ffffff'); for (let i = 0; i < 9; i++) k.add('wood', new THREE.BoxGeometry(0.13, 0.15, L + 0.2), -8 + i * 2, 3.22, 0.07, Math.atan2(1.25, 4.7), 0, 0, DARK);
    for (let i = 0; i < 5; i++) { const q = -6.56 + i * 3.28; k.box('wood', q, 0.55, -1.55, 2.2, 0.36, 0.5, DARK); k.add('flag', new THREE.SphereGeometry(0.5, 9, 6).scale(1.9, 0.42, 0.45), q, 0.92, -1.55, 0, 0, 0, HAY[i % 3], { vary: 0.25 }); k.box('flag', q, 0.02, -0.2, 2.9, 0.03, 3.0, '#9a8246', 0, { vary: 0.3 }); if (i % 2) k.box('wood', q, 0.95, 1.7, 3.0, 0.1, 0.09, '#8a6844'); }
    k.box('metal', -2.2, 1.7, 1.86, 0.05, 0.3, 0.05, '#3a3634'); k.add('metal', new THREE.TorusGeometry(0.17, 0.035, 6, 14, 4.4), -2.2, 1.62, 1.88, 0, 0, 0.9, '#6a6660'); k.light(0, 2.4, 1.95, '#ffab58', 0.8);
  }); seno(k, x + 10, z + 0.3, 1.2); balik(k, x - 10.2, 0, z + 0.6); balik(k, x - 10.1, 0.5, z + 0.55, 0.2); balik(k, x - 10.3, 0, z - 0.2, 0.06);
}
/** Obranný prak na rozlohe pred kasárňami. */
function trebuset(k, [x, z]) {
  k.at(x, 0, z, 0.35, () => {
    for (const s of [1, -1]) { k.box('wood', s * 1.1, 0.35, 0, 0.3, 0.3, 5.4, OAK); for (const q of [-1.6, 1.6]) k.add('wood', new THREE.BoxGeometry(0.24, 4.2, 0.24), s * 1.0, 2.35, q / 2, -Math.sign(q) * 0.42, 0, 0, OAK); for (const q of [-2.2, 2.2]) koleso(k, s * 1.45, 0.5, q, 0.5); } for (const q of [-2.4, 0, 2.4]) k.box('wood', 0, 0.38, q, 2.4, 0.24, 0.26, DARK);
    k.add('metal', new THREE.CylinderGeometry(0.09, 0.09, 2.5, 10).rotateZ(W), 0, 4.2, 0, 0, 0, 0, '#4a4642'); k.at(0, 4.2, 0, 0, () => { k.add('wood', new THREE.BoxGeometry(0.26, 0.3, 7.4), 0, 0.75, -1.4, 0.5, 0, 0, '#8a6844'); for (const q of [-3.4, -2.2, -1]) k.add('metal', new THREE.BoxGeometry(0.3, 0.34, 0.1), 0, 0.75 + (q + 1.4) * -0.48, q * 0.88 - 0.17, 0.5, 0, 0, '#4a4642'); });
    k.box('wood', 0, 2.35, 1.95, 1.3, 1.2, 1.1, '#6a4c32'); for (const y of [2.45, 3.3]) k.box('metal', 0, y, 1.95, 1.36, 0.1, 1.16, '#4a4642'); k.box('wood', 0, 3.5, 1.9, 0.12, 0.5, 0.12, DARK); k.solidBox(0, 0, 1.5, 2.8, 3.6);
  }); for (const [a, b, s] of [[3.4, 1.0, 0.42], [3.9, 0.4, 0.36], [3.3, 0.1, 0.38], [3.6, 0.6, 0.36]]) k.add('rock', new THREE.IcosahedronGeometry(s, 2), x + a, s * 0.85 + (s < 0.37 && a === 3.6 ? 0.5 : 0), z + b, a, b, 0, '#b8b0a8'); k.solid(x + 3.6, z + 0.5, 0.75, 1);
}
/** Pruhovaný rytiersky stan. */
function stan(k, x, z, c) {
  k.at(x, 0, z, 0, () => { const n = 14; for (let i = 0; i < n; i++) { const a = i * 6.2832 / n, l = 6.2832 / n, col = i % 2 ? CREAM : c, door = i === 0 || i === n - 1; if (!door) k.add('flag', new THREE.CylinderGeometry(1.95, 2.1, 2.0, 2, 3, true, a, l), 0, 1.0, 0, 0, 0, 0, col, { vary: 0.05 }); k.add('flag', new THREE.CylinderGeometry(0.06, 2.3, 1.7, 2, 4, true, a, l), 0, 2.82, 0, 0, 0, 0, col, { vary: 0.05 }); k.add('flag', new THREE.CylinderGeometry(2.3, 2.26, 0.26, 2, 1, true, a, l), 0, 1.87, 0, 0, 0, 0, i % 2 ? c : CREAM, { vary: 0.05 }); }
    k.cyl('wood', 0, 3.5, 0, 0.05, 0.04, 0.9, DARK, 8); k.add('metal', new THREE.SphereGeometry(0.1, 10, 8), 0, 4.42, 0, 0, 0, 0, '#d8b050'); k.add('flag', new THREE.PlaneGeometry(0.9, 0.36, 4, 1).translate(0.45, 0, 0), 0, 4.15, 0, 0, 0.6, 0, c); for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.45; k.add('flag', new THREE.CylinderGeometry(0.012, 0.012, 2.2, 4), Math.sin(a) * 2.68, 0.95, Math.cos(a) * 2.68, -0.44 * Math.cos(a), 0, 0.44 * Math.sin(a), '#c8b890'); } lozko(k, 2, x > 22 ? 1 : 2); });
}
/** Drevená pavlač pod hradbou s rebríkom. */
function ochodza(k, x, z0, z1, side) {
  const L = Math.abs(z1 - z0), c = (z0 + z1) / 2; k.box('wood', x, 5.2, c, 1.7, 0.14, L, '#7a5c3e'); for (let i = 0; i <= Math.round(L / 3.4); i++) { const z = z0 + i * L / Math.round(L / 3.4); k.box('wood', x - side * 0.75, 0, z, 0.2, 5.2, 0.2, OAK); k.add('wood', new THREE.BoxGeometry(1.6, 0.13, 0.13), x - side * 0.1, 4.6, z, 0, 0, side * 0.75, DARK); k.box('wood', x - side * 0.8, 5.3, z, 0.1, 1.0, 0.1, DARK); k.solid(x - side * 0.75, z, 0.18, 5); } for (const y of [5.75, 6.2]) k.box('wood', x - side * 0.8, y, c, 0.08, 0.09, L, '#8a6844');
  k.at(x - side * 1.35, 0, c + 1.2, side * W, () => { for (const s of [1, -1]) k.add('wood', new THREE.BoxGeometry(0.08, 5.7, 0.08), s * 0.26, 2.75, 0, 0.12, 0, 0, OAK); for (let i = 0; i < 13; i++) k.add('wood', new THREE.BoxGeometry(0.5, 0.05, 0.05), 0, 0.35 + i * 0.4, (i - 6) * 0.048, 0, 0, 0, '#8a6844'); });
}
const vlajka = (k, x, z, c) => { k.cyl('stone', x, 0, z, 0.42, 0.34, 0.5, '#c4bcb0', 8); k.cyl('wood', x, 0.5, z, 0.07, 0.05, 6.2, DARK, 8); k.add('metal', new THREE.SphereGeometry(0.12, 10, 8), x, 6.8, z, 0, 0, 0, '#d8b050'); k.box('wood', x, 6.2, z, 1.4, 0.07, 0.07, DARK); k.banner(x, 6.15, z + 0.1, 0, c); k.solid(x, z, 0.4, 6); };
const drevo = (k, x, z, ry) => k.at(x, 0, z, ry, () => { for (let y = 0; y < 4; y++) for (let i = 0; i < 6 - y; i++) k.add('wood', new THREE.CylinderGeometry(0.14, 0.14, 1.1, 8).rotateX(W), -0.72 + i * 0.29 + y * 0.145, 0.14 + y * 0.25, 0, 0, 0, 0, i % 2 ? '#8a6a48' : '#74563a'); k.solidBox(0, 0, 0.95, 0.58, 1.1); });

/** Zástavba hradných nádvorí. `S` je farba kameňa hradu, `house` nastavenie domov. */
export function* nadvorie(k, S, house) {
  const keep = k.r, B = STAVBY; let s = 77; k.r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  // predhradie: dva domy, vozy a tovar pred kontrolou
  voz(k, 18.5, 77, 0.5, 'seno'); voz(k, -21, 64.6, 1.9, 'sudy'); seno(k, 22.5, 78.4, 1.1); vrecia(k, -17.6, 64.2); drevo(k, 26.6, 66.8, 0.1); for (const [x, z] of [[-24.4, 66.2], [24.6, 80.4]]) { k.barrel(x, z); k.solid(x, z, 0.42, 1); } for (const e of [1, -1]) lampas(k, e * 5.6, 72, e > 0 ? 1 : 0); yield;
  // dolné nádvorie
  fontana(k, B.fontana, S); k.at(B.sypka[0], 0, B.sypka[1], W, () => { k.box('wood', 0, 6.6, 3.9, 0.18, 0.18, 1.9, DARK); k.add('metal', new THREE.TorusGeometry(0.16, 0.03, 6, 14), 0, 6.4, 4.7, 0, W, 0, '#4a4642'); k.add('flag', new THREE.CylinderGeometry(0.015, 0.015, 3.4, 5), 0, 4.65, 4.7, 0, 0, 0, '#c8b080'); k.crate(0, 4.7, 0.6, 2.4, 0.3); }); yield;
  vrecia(k, -15.9, 32.9, 3); vrecia(k, -16.2, 24.2, 2); voz(k, -14.6, 31.6, 0.25, 'vrecia'); yield; vyhna(k, B.vyhna, S); yield; mastal(k, B.mastal, S); yield; trebuset(k, B.trebuset); yield; for (const [x, z, r, h] of B.veze) k.tower(x, z, r, h, { color: S, cone: 1.5 }); for (const [x, z, c] of B.stanky) k.stall(x, z, 0, c); yield;
  ochodza(k, 42, 26, 36, 1); ochodza(k, -42, 20, 36, -1); for (const [x, z, p] of [[-10.5, 41.5, 1], [6.5, 23, 0], [-6.5, 23, 1], [-27.5, 22, 0], [28.5, 17.5, 1]]) lampas(k, x, z, p); lavica(k, -3.6, 33.8, 0.75); lavica(k, 3.6, 33.8, -0.75); lavica(k, 3.6, 26.2, 0.75 + W * 2); lavica(k, -3.6, 26.2, -0.75 + W * 2); stojan(k, -26.4, 42.6, 1.2); drevo(k, 29.4, 25.4, W); drevo(k, -34.2, 23.2, 0.3); voz(k, 32.6, 41.2, 2.4, 'sudy'); zahon(k, -12.4, 50.2, 2.6, 1.3, '#d04858'); zahon(k, 12.8, 50.2, 2.6, 1.3, '#d04858'); yield;
  for (const [x, z] of [[27, 31.4], [-25.8, 23.4], [36, 39.2]]) { k.barrel(x, z); k.solid(x, z, 0.42, 1); k.crate(x + 0.9, z + 0.2, 0.7, 0, 0.4); k.solidBox(x + 0.9, z + 0.2, 0.36, 0.36, 0.75); } yield;
  // horné nádvorie je o 3 m vyššie
  k.at(0, 3, 0, 0, () => {
    k.tower(...B.carodejna, 2.4, 17, { color: S, cone: 1.9, y: -0.5 }); for (const [x, z, c] of B.stany) stan(k, x, z, c); for (const e of [1, -1]) { zahon(k, e * 12.6, -26.8, 4.2, 1.6, e > 0 ? '#e0b040' : '#d04858'); lavica(k, e * 17, -17.2, 0); lavica(k, e * 17, -10.8, 0); vlajka(k, e * 5.6, -27, RED); vlajka(k, e * 5.6, -6.6, '#1e3a6e'); zahon(k, e * 21.4, -6.4, 3.2, 1.3, '#c070c0'); }
    lampas(k, -13, -21.6, 1); lampas(k, 13, -21.8, 0); lampas(k, -32.4, -18, 1); lampas(k, 31.6, -18.6, 1); drevo(k, -36.8, -16, 0); stojan(k, 26.6, -15.2, -0.4); voz(k, -30.2, -5.6, 1.35, 'vrecia'); for (const [x, z] of [[26.6, -29.4], [-26.6, -29]]) { k.barrel(x, z); k.solid(x, z, 0.42, 1); }
  }); yield;
  k.r = keep;
}
