import * as THREE from 'three';
import { Kit } from './kit.js';
import { TAU, fbm, lerp, smooth } from '../core/math.js';
import { bench, bed, candle, hearth, homeAt, jar, loaf, pot, rug, shelf, table } from './home.js';

const dummy = { add() {} }, DARK = '#5e4430', OAK = '#8a6844', VLNA = ['#a8443a', '#3a6a80', '#c89a4a', '#5a7a4a', '#7a4a7a', '#d8ccb0'];
/** Pod domami s `rovno` je terén rovný, aby podlaha nevisela vo svahu. S `terasy` sa zahladia iba drobné nerovnosti a schody či múry terás ostanú. */
export function srovnaj(def, H, terasy) {
  const L = (def.homes ?? []).filter((h) => h.rovno).map((h) => [h.pos[0], h.pos[1], H(h.pos[0], h.pos[1]), Math.max(...h.size) / 2 * (h.size[0] === h.size[1] ? 1.05 : 1.3)]); if (!L.length) return H;
  return (x, z) => { let h = H(x, z); for (let i = 0; i < L.length; i++) { const p = L[i], d = Math.hypot(x - p[0], z - p[1]); if (d < p[3] + 4.5) h = lerp(h, p[2], smooth(p[3] + 4.5, p[3] + 1.4, d) * (terasy ? smooth(0.7, 0.3, Math.abs(h - p[2])) : 1)); } return h; };
}

/** Porast, ktorý by inak prerástol podlahu domu, vypadne. */
export const mimoDomov = (def, L, pad = 0.35) => (def.homes ? L.filter((p) => !homeAt(def, p[0], p[2], pad)) : L);

// ---- drobnosti -------------------------------------------------------------
/** Rybárska sieť s plavákmi zavesená na stene; prednou stranou k +z. */
function siet(k, x, y, z, ry, w = 1.8) { k.at(x, y, z, ry, () => { const n = Math.round(w / 0.16); for (let i = 0; i <= n; i++) k.box('flag', -w / 2 + i * w / n, -0.15 - Math.sin(i / n * Math.PI) * 0.35, 0, 0.012, 0.95, 0.012, '#c0b490'); for (let j = 0; j < 6; j++) for (let i = 0; i < 8; i++) { const a = i / 8, b = (i + 1) / 8, ya = 0.8 - j * 0.17 - Math.sin(a * Math.PI) * 0.35, yb = 0.8 - j * 0.17 - Math.sin(b * Math.PI) * 0.35; k.add('flag', new THREE.BoxGeometry(w / 8 + 0.01, 0.012, 0.012), -w / 2 + (a + b) / 2 * w, (ya + yb) / 2, 0, 0, 0, Math.atan2(yb - ya, w / 8), '#c0b490'); } for (let i = 0; i < 5; i++) k.add('flag', new THREE.SphereGeometry(0.06, 9, 7), -w / 2 + (i + 0.5) * w / 5, 0.8 - Math.sin((i + 0.5) / 5 * Math.PI) * 0.35, 0.03, 0, 0, 0, i % 2 ? '#c0583a' : '#d8b060'); }); }
function ryba(k, x, y, z, ry, s = 1, c = '#8aa0ac', visi = false) { k.at(x, y, z, ry, () => { const g = new THREE.SphereGeometry(0.15 * s, 12, 8).scale(1.45, 0.55, 0.28), f = new THREE.ConeGeometry(0.075 * s, 0.13 * s, 4).scale(1, 1, 0.3).rotateZ(-Math.PI / 2).translate(-0.25 * s, 0, 0); if (visi) { g.rotateZ(-Math.PI / 2); f.rotateZ(-Math.PI / 2); } k.add('metal', g, 0, 0, 0, 0, 0, 0, c); k.add('flag', f, 0, 0, 0, 0, 0, 0, '#5a7080'); }); }
function veslo(k, x, z, ry) { k.at(x, 0, z, ry, () => { k.add('wood', new THREE.CylinderGeometry(0.025, 0.03, 1.9, 7), 0, 0.98, 0, -0.1, 0, 0, '#9a7a50'); k.add('wood', new THREE.BoxGeometry(0.17, 0.5, 0.03), 0, 2.08, -0.11, -0.1, 0, 0, '#3a6a80'); }); }
function lano(k, x, z, n = 4) { for (let i = 0; i < n; i++) k.add('flag', new THREE.TorusGeometry(0.24 - (i % 2) * 0.02, 0.04, 6, 18), x, 0.08 + i * 0.07, z, Math.PI / 2, 0, 0, '#b8a478'); }

// ---- vybavenie izieb -------------------------------------------------------
function rybar(k, X, Z) {
  hearth(k, -X * 0.35, -Z + 0.42, 0, 1.7); bed(k, X - 0.62, -Z * 0.4, 0, '#34607a'); table(k, -X * 0.4, Z * 0.35, 1.5, 0.85); bench(k, -X * 0.4, Z * 0.35 - 0.68, 1.4); for (let i = 0; i < 4; i++) ryba(k, -X * 0.4 - 0.45 + i * 0.24, 0.89, Z * 0.35 + (i % 2) * 0.16 - 0.08, 0.4 + i * 0.5, 0.9, i % 2 ? '#a0b0b4' : '#7a98a8'); loaf(k, -X * 0.4 + 0.55, 0.84, Z * 0.35 - 0.1); candle(k, -X * 0.4 + 0.5, 0.84, Z * 0.35 + 0.22);
  siet(k, X * 0.25, 1.35, -Z + 0.12, 0, 1.7); siet(k, -X + 0.1, 1.35, -Z * 0.42, Math.PI / 2, 1.5); for (const s of [0, 0.35]) veslo(k, -X + 0.35 + s, Z - 0.32, Math.PI); k.box('wood', X * 0.25, 1.05, -Z + 0.18, 0.01, 0.01, 0.01, DARK);
  k.box('wood', X * 0.3, 2.28, 0, X * 0.9, 0.05, 0.05, DARK); for (let i = 0; i < 7; i++) { const x = X * 0.3 - X * 0.4 + i * X * 0.13; k.box('flag', x, 2.12, 0, 0.008, 0.17, 0.008, '#c8b890'); ryba(k, x, 1.95, 0, i * 0.7, 0.85, i % 2 ? '#b09070' : '#9a8468', true); }
  k.barrel(-X + 0.5, -Z + 0.5); lano(k, X - 0.55, Z * 0.42); k.crate(X - 0.6, Z - 0.55, 0.6, 0, 0.2); k.solid(X - 0.6, Z - 0.55, 0.35, 0.6); rug(k, X * 0.1, Z * 0.1, 1.6, 1.1, '#2a5a6a', '#d8ccb0');
}
/** Johana a Samko: šál za každú zimu, ktorú syn nebol doma, a nedostavaná loďka. */
function johana(k, X, Z) {
  rybar(k, X, Z); k.box('wood', X - 0.12, 1.98, Z * 0.05, 0.06, 0.06, 2.3, DARK); for (let i = 0; i < 9; i++) { const z = Z * 0.05 - 1 + i * 0.25; k.box('flag', X - 0.14, 1.08 + (i % 3) * 0.07, z, 0.05, 0.9 - (i % 3) * 0.07, 0.2, VLNA[i % 6], 0, { vary: 0.05 }); k.box('flag', X - 0.15, 1.2 + (i % 3) * 0.07, z, 0.05, 0.07, 0.205, VLNA[(i + 2) % 6]); }
  k.at(-X * 0.4 - 0.55, 0.84, Z * 0.35 + 0.22, 0.4, () => { k.add('wood', new THREE.SphereGeometry(0.16, 12, 6, 0, TAU, 1.57, 1.57).scale(1.7, 0.8, 0.7), 0, 0.13, 0, 0, 0, 0, '#c0a070'); k.cyl('wood', 0, 0.12, 0, 0.01, 0.01, 0.34, DARK, 6); }); k.add('flag', new THREE.SphereGeometry(0.11, 12, 9), X * 0.1 + 0.4, 0.17, Z * 0.1, 0, 0, 0, '#a8443a'); k.add('flag', new THREE.SphereGeometry(0.09, 12, 9), X * 0.1 + 0.6, 0.15, Z * 0.1 + 0.18, 0, 0, 0, '#c89a4a');
}
/** Domácnosť Fatamorgany: kotlík, metla pri peci, posteľ s baldachýnom, podstavec po kompase a list na stole. */
export const BOS = { kotol: [0.3, -0.95], stol: [-1.75, 1.2], podstavec: [2.55, 1.25] };
const FLASE = ['#6aff5a', '#b46aff', '#5affc0', '#ff5ad0', '#d0ff5a'];
function bosorka(k, X, Z) {
  const flaska = (q, x, y, z, i) => { const c = FLASE[(i * 2 + Math.floor(q.r() * 5)) % 5], h = 0.1 + q.r() * 0.07; if (i % 3 === 1) return jar(q, x, y, z, i); q.add('glow', new THREE.SphereGeometry(0.06, 10, 8).scale(1, h * 9, 1), x, y + h * 0.55, z, 0, 0, 0, c); q.cyl('metal', x, y + h, z, 0.02, 0.022, 0.08, '#a8b8ac', 7); q.cyl('wood', x, y + h + 0.07, z, 0.024, 0.02, 0.04, '#8a6a48', 7); };
  hearth(k, BOS.kotol[0], -Z + 0.42, 0, 1.7); k.at(BOS.kotol[0], 0, BOS.kotol[1] - 0.15, 0, () => { for (let i = 0; i < 3; i++) k.add('metal', new THREE.CylinderGeometry(0.025, 0.03, 0.4, 6), Math.sin(i * 2.1) * 0.3, 0.2, Math.cos(i * 2.1) * 0.3, 0, 0, 0, '#2a2624'); k.cyl('metal', 0, 0.22, 0, 0.26, 0.42, 0.28, '#34302e', 20); k.cyl('metal', 0, 0.5, 0, 0.42, 0.37, 0.24, '#34302e', 20); k.add('metal', new THREE.TorusGeometry(0.38, 0.045, 8, 26), 0, 0.75, 0, Math.PI / 2, 0, 0, '#4a4542'); k.add('glow', new THREE.CircleGeometry(0.36, 22), 0, 0.71, 0, -Math.PI / 2, 0, 0, '#8aff4a', { vary: 0 }); k.light(0, 1.15, 0.1, '#7dff5a', 1.5); k.solid(0, 0, 0.45, 0.8); });
  shelf(k, X - 0.22, -Z * 0.15, -Math.PI / 2, 2.1, flaska); shelf(k, -X * 0.02 - 1.35, -Z + 0.2, 0, 1.1, flaska);
  // metla opretá o pec
  k.add('wood', new THREE.CylinderGeometry(0.025, 0.028, 1.7, 7), BOS.kotol[0] + 1.12, 1.05, -Z + 0.42, -0.14, 0, 0.12, '#7a5634'); k.add('flag', new THREE.ConeGeometry(0.17, 0.55, 9), BOS.kotol[0] + 1.22, 0.29, -Z + 0.54, -0.14, 0, 0.12, '#b08a48');
  // posteľ s baldachýnom v ľavom zadnom rohu
  const bx = -X + 0.68, bz = -Z + 1.15; bed(k, bx, bz, 0, '#5a3a7a'); for (const a of [1, -1]) for (const b of [1, -1]) k.cyl('wood', bx + a * 0.6, 0, bz + b * 1.05, 0.04, 0.035, 2.1, DARK, 8); k.box('flag', bx, 2.08, bz, 1.32, 0.06, 2.22, '#4a2a6a'); for (let i = 0; i < 9; i++) k.add('flag', new THREE.ConeGeometry(0.13, 0.2, 3).rotateX(Math.PI), bx + 0.64, 2.0, bz - 1.02 + i * 0.255, 0, Math.PI / 2, 0, '#6a3a94'); for (const b of [1, -1]) for (let i = 0; i < 4; i++) k.box('flag', bx + 0.62 - (i % 2) * 0.03, 0.25, bz + b * (1.0 - i * 0.08), 0.03, 1.83, 0.09, i % 2 ? '#5a3482' : '#4a2a6a');
  // stôl s listom a sviečkou, prázdny podstavec po kompase
  const [sx, sz] = BOS.stol; table(k, sx, sz, 1.3, 0.8); candle(k, sx - 0.45, 0.84, sz - 0.2, 0.35); k.box('flag', sx + 0.1, 0.845, sz + 0.05, 0.3, 0.006, 0.4, '#f0e4c4', 0.25, { vary: 0 }); k.cyl('flag', sx + 0.13, 0.85, sz + 0.17, 0.045, 0.045, 0.012, '#8a2a7a', 14); for (let i = 0; i < 7; i++) k.add('glow', new THREE.SphereGeometry(0.007, 6, 4), sx + 0.13 + Math.sin(i * 0.9) * 0.028, 0.864, sz + 0.17 + Math.cos(i * 0.9) * 0.028, 0, 0, 0, '#ffe08a', { vary: 0 }); flaska(k, sx + 0.5, 0.84, sz - 0.22, 0);
  const [px, pz] = BOS.podstavec; k.cyl('stone', px, 0, pz, 0.3, 0.26, 0.12, '#9a8ca4', 12); k.cyl('stone', px, 0.12, pz, 0.17, 0.17, 0.75, '#a89ab0', 12); k.cyl('stone', px, 0.87, pz, 0.24, 0.28, 0.1, '#9a8ca4', 12); k.cyl('flag', px, 0.97, pz, 0.23, 0.21, 0.05, '#5a2a7a', 16); k.add('metal', new THREE.TorusGeometry(0.12, 0.012, 6, 22), px, 1.025, pz, Math.PI / 2, 0, 0, '#c8a050'); k.solid(px, pz, 0.32, 1.1);
  for (let i = 0; i < 8; i++) k.add('flag', new THREE.ConeGeometry(0.06, 0.36, 5), 0.2 + i * 0.3, 2.35, -Z + 0.2, Math.PI, 0, 0, ['#6a8a3a', '#8a5a9a', '#b08a3a'][i % 3]); rug(k, 0.35, 0.55, 1.7, 1.2, '#3a2454', '#5a8a4a'); k.light(-X * 0.5, 1.9, -Z * 0.1, '#a060ff', 1.3, false); k.light(X * 0.7, 1.7, Z * 0.4, '#b070ff', 0.8, false);
}
/** Vodníkova chalúpka: hrnčeky s viečkami, posteľ z tŕstia a kaďa namiesto vane. */
function vodnik(k, X) {
  const R = X; k.at(0, 0, 0, 0, () => { const p = (a, q = R - 0.35) => [Math.sin(a) * q, Math.cos(a) * q]; { const [x, z] = p(4.4, R - 0.75); k.at(x, 0, z, 0, () => { k.box('flag', 0, 0, 0, 0.95, 0.28, 1.9, '#7a8a44'); k.box('flag', 0, 0.28, 0.2, 0.92, 0.1, 1.4, '#3a7a5a'); k.add('flag', new THREE.SphereGeometry(0.2, 12, 8).scale(1.6, 0.5, 1), 0, 0.34, -0.7, 0, 0, 0, '#a8c08a'); k.solidBox(0, 0, 0.48, 0.95, 0.5); }); }
    { const [x, z] = p(2.5); shelf(k, x, z, 2.5 + Math.PI, 1.5, (q, a, y, b, i) => { q.cyl('flag', a, y, b, 0.055, 0.075, 0.13, ['#5a9a8a', '#d8d0b0', '#6a8ab0', '#b0c07a'][i % 4], 10); q.cyl('flag', a, y + 0.13, b, 0.08, 0.05, 0.03, '#c8b48a', 10); q.add('flag', new THREE.SphereGeometry(0.018, 6, 5), a, y + 0.17, b, 0, 0, 0, '#c8b48a'); }); }
    { const [x, z] = p(1.35, R - 0.75); k.cyl('wood', x, 0, z, 0.55, 0.62, 0.65, '#6a5a40', 18); k.add('glow', new THREE.CircleGeometry(0.55, 20), x, 0.6, z, -Math.PI / 2, 0, 0, '#2a8a7a', { vary: 0 }); for (let i = 0; i < 3; i++) k.add('flag', new THREE.CircleGeometry(0.13, 10, 0.3, 5.7), x + Math.sin(i * 2) * 0.28, 0.615, z + Math.cos(i * 2) * 0.28, -Math.PI / 2, 0, i, '#5a8a3a'); k.solid(x, z, 0.62, 0.8); }
    table(k, -0.1, -0.75, 1, 0.65); for (let i = 0; i < 2; i++) pot(k, -0.35 + i * 0.4, 0.84, -0.75); candle(k, 0.2, 0.84, -0.9, 0.4); k.light(0, 1.8, 0, '#80ffc0', 0.45, false); for (let i = 0; i < 9; i++) { const [x, z] = p(0.75 + i * 0.6, R - 0.1); k.add('flag', new THREE.ConeGeometry(0.05, 0.7, 5).rotateX(Math.PI), x, 1.9, z, 0, 0, 0, '#5a7a34'); } });
}
/** Rosničkina kuchyňa pod klobúkom hríba. */
function hrib(k, X) {
  const R = X, p = (a, q) => [Math.sin(a) * q, Math.cos(a) * q]; { const [x, z] = p(Math.PI, R - 0.42); hearth(k, x, z, 0, 1.3); k.cyl('metal', x, 0.4, z + 0.18, 0.18, 0.24, 0.28, '#3a3836', 16); k.cyl('glow', x, 0.66, z + 0.18, 0.21, 0.21, 0.02, '#9ad040', 16); }
  { const [x, z] = p(1.75, R - 0.32); shelf(k, x, z, 1.75 + Math.PI, 1.3, (q, a, y, b, i) => (i % 2 ? jar : pot)(q, a, y, b, i)); } { const [x, z] = p(4.35, R - 0.65); table(k, x, z, 0.7, 1.3); loaf(k, x, 0.84, z - 0.35); pot(k, x + 0.1, 0.84, z + 0.1); for (let i = 0; i < 4; i++) { k.cyl('flag', x - 0.1 + (i % 2) * 0.16, 0.84, z + 0.35 + (i > 1 ? 0.14 : 0), 0.025, 0.02, 0.06, '#e8dcc0', 7); k.add('flag', new THREE.SphereGeometry(0.05, 9, 5, 0, TAU, 0, 1.6), x - 0.1 + (i % 2) * 0.16, 0.89, z + 0.35 + (i > 1 ? 0.14 : 0), 0, 0, 0, '#b05a34'); } candle(k, x - 0.15, 0.84, z - 0.08, 0.6); }
  rug(k, 0, 0.2, 1.3, 1, '#8a3a30', '#f0e4cc'); for (let i = 0; i < 6; i++) { const [x, z] = p(2.3 + i * 0.3, R - 0.12); k.add('flag', new THREE.ConeGeometry(0.05, 0.3, 5), x, 1.95, z, Math.PI, 0, 0, i % 2 ? '#6a8a4a' : '#a88a4a'); }
}
/** Snežkino iglu: ľadový stôl, kožušiny a modré svetlo. */
function iglu(k, X) {
  const R = X, p = (a, q) => [Math.sin(a) * q, Math.cos(a) * q], I = '#a8d8f4'; { const [x, z] = p(4.3, R - 0.75); k.at(x, 0, z, 0, () => { k.box('snow', 0, 0, 0, 1, 0.36, 1.9, I); k.box('flag', 0, 0.36, 0.05, 0.96, 0.12, 1.75, '#e8e4dc'); k.box('flag', 0, 0.46, 0.3, 1.02, 0.07, 1.1, '#5a80b0'); k.add('flag', new THREE.SphereGeometry(0.2, 12, 8).scale(1.6, 0.5, 1), 0, 0.52, -0.65, 0, 0, 0, '#ffffff'); k.solidBox(0, 0, 0.5, 0.95, 0.6); }); }
  { const [x, z] = p(3.0, R - 0.9); k.cyl('snow', x, 0, z, 0.22, 0.18, 0.62, I, 7); k.cyl('snow', x, 0.62, z, 0.5, 0.55, 0.1, '#d8f0ff', 9); k.solid(x, z, 0.5, 0.8); for (let i = 0; i < 4; i++) k.add('snow', new THREE.IcosahedronGeometry(0.07, 1), x - 0.2 + i * 0.13, 0.78, z + (i % 2) * 0.14, 0, 0, 0, '#ffffff'); k.add('glow', new THREE.OctahedronGeometry(0.1).scale(0.8, 1.6, 0.8), x + 0.32, 0.86, z - 0.1, 0, 0, 0, '#70c8ff'); }
  for (let i = 0; i < 9; i++) { const [x, z] = p(0.9 + i * 0.19, R - 0.3 - (i % 2) * 0.12), h = 0.5 + ((i * 7) % 5) * 0.28; k.add('snow', new THREE.ConeGeometry(0.15, h, 5), x, h / 2, z, 0.06, i, 0, i % 2 ? '#c4e8ff' : '#8cc8ec'); } k.add('flag', new THREE.CircleGeometry(0.85, 13).rotateX(-Math.PI / 2).scale(1.2, 1, 0.85), 0.1, 0.055, 0.35, 0, 0.5, 0, '#f4f4f0'); k.light(0, 1.9, -0.3, '#80ccff', 0.6, false); for (let i = 0; i < 5; i++) { const [x, z] = p(5.5 + i * 0.16, R - 0.14); k.add('snow', new THREE.ConeGeometry(0.05, 0.5, 5).rotateX(Math.PI), x, 1.85, z, 0, 0, 0, '#c8ecff'); }
}
export const IZBY = { rybar, johana, bosorka, vodnik, hrib, iglu };

// ---- okrúhle príbytky ------------------------------------------------------
const kopa = (R, h, seed, seg = 34) => { const g = new THREE.SphereGeometry(1, seg, 14, 0, TAU, 0, Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = 0.94 + fbm(x * 2 + seed, z * 2 + y * 2 + seed, 3) * 0.14; p.setXYZ(i, x * R * q, y * h * q, z * R * q); } g.computeVertexNormals(); return g; };
const RAZ = {
  vodnik: { stena: ['dirt', '#d8cc8a'], vnutro: ['plaster', '#a89c70'], dlazka: '#8a9a6a', h: 2.25, svetlo: '#80ffc0', dvere: '#5a4028', strecha(u, R) { u.add('dirt', kopa(R + 0.12, 1.1, 3), 0, 2.2, 0, 0, 0, 0, '#d8cc8a'); u.add('roof', new THREE.ConeGeometry(R + 0.75, 2.2, 18), 0, 3.3, 0, 0, 0, 0, '#5a7a3a'); for (let i = 0; i < 26; i++) { const a = i * 0.2417, h = 0.5 + (i * 7 % 5) * 0.12; u.add('flag', new THREE.ConeGeometry(0.1, h, 5, 1, true).rotateX(Math.PI), Math.sin(a) * (R + 0.6), 2.25 - h / 2 + 0.1, Math.cos(a) * (R + 0.6), 0, 0, 0, i % 2 ? '#5a7a34' : '#6e8a40'); } } },
  hrib: { stena: ['plaster', '#e8dcc0'], vnutro: ['plaster', '#f4e8cc'], dlazka: '#c0a880', h: 2.35, svetlo: '#ffb050', dvere: '#5a4028', strecha(u, R) { u.cyl('plaster', 0, 2.3, 0, R + 0.02, R - 0.35, 0.8, '#e8dcc0', 26); u.add('flag', new THREE.SphereGeometry(R + 1.9, 30, 14, 0, TAU, 0, 1.55).scale(1, 0.6, 1), 0, 2.7, 0, 0, 0, 0, '#a83a30'); u.add('flag', new THREE.CylinderGeometry(R + 1.88, R - 0.2, 0.42, 30, 1, true), 0, 2.55, 0, 0, 0, 0, '#e4d4b4'); for (let i = 0; i < 13; i++) { const q = 0.7 + i * 0.27, a = i * 2.4; u.add('flag', new THREE.SphereGeometry(0.46, 10, 6).scale(1, 0.35, 1), Math.cos(a) * q, 2.7 + Math.sqrt(1 - (q / (R + 1.9)) ** 2) * (R + 1.9) * 0.6, Math.sin(a) * q, 0, 0, 0, '#f0e4cc'); } u.cyl('stone', 1.1, 4.4, -0.8, 0.22, 0.2, 1.5, '#a89c90', 9); } },
  iglu: { stena: ['snow', '#d4eaff'], vnutro: ['snow', '#c4e0f8'], dlazka: '#b8d4ec', h: 1.95, svetlo: '#70c8ff', dvere: '#8ab8d8', strecha(u, R) { u.add('snow', new THREE.SphereGeometry(R + 0.03, 28, 10, 0, TAU, 0, Math.PI / 2).scale(1, 0.62, 1), 0, 1.93, 0, 0, 0, 0, '#d4eaff'); for (let j = 0; j < 4; j++) u.add('snow', new THREE.TorusGeometry((R + 0.05) * Math.cos(j * 0.36), 0.035, 4, 44), 0, 1.95 + (R + 0.03) * 0.62 * Math.sin(j * 0.36), 0, Math.PI / 2, 0, 0, '#8cb8dc'); u.add('snow', new THREE.TorusGeometry(0.95, 0.24, 8, 18, Math.PI), 0, 1.15, R + 0.18, 0, 0, 0, '#e8f4ff'); } },
};
/** Dutý okrúhly dom: stena z oblúka, dvere uprostred prednej strany (+z) a klobúk, ktorý sa pri vstupe skryje. Tvar výsledku je rovnaký ako v `mould`. */
export function okruhly(c, WALL = 0.3) {
  const R = c.size[0] / 2, { stena, vnutro, dlazka, h, svetlo, dvere, strecha } = RAZ[c.kind], solids = [], rec = { add: (s) => solids.push(s) }, scene = new THREE.Group(), open = 0.62, hd = 1.85, ga = Math.asin((open + 0.04) / R), k = new Kit(rec, 9), N = 15, dl = (TAU - ga * 2) / N, X = R - WALL;
  k.cyl('stone', 0, -0.9, 0, R + 0.05, R + 0.05, 0.91, '#a89c90', 30); k.add(stena[0], new THREE.CylinderGeometry(R, R + 0.1, h, 48, 4, true, ga, TAU - ga * 2), 0, h / 2, 0, 0, 0, 0, stena[1], { ao: 0.3 }); k.add(stena[0], new THREE.CylinderGeometry(R, R, h - hd, 6, 1, true, -ga, ga * 2), 0, (h + hd) / 2, 0, 0, 0, 0, stena[1]);
  for (let i = 0; i < N; i++) { const a = ga + (i + 0.5) * dl; k.at(Math.sin(a) * (R - WALL / 2), 0, Math.cos(a) * (R - WALL / 2), a, () => k.solidBox(0, 0, Math.sin(dl / 2) * R + 0.04, WALL / 2, h + 1.4)); }
  for (const s of [1, -1]) k.box(c.kind === 'iglu' ? 'snow' : 'wood', s * (open + 0.02), 0, R - 0.18, 0.13, hd, 0.42, c.kind === 'iglu' ? '#e8f4ff' : '#6a4c30'); k.box(c.kind === 'iglu' ? 'snow' : 'wood', 0, hd - 0.03, R - 0.16, open * 2 + 0.2, 0.13, 0.44, c.kind === 'iglu' ? '#e8f4ff' : '#6a4c30');
  for (const a of [1.15, -1.15, 2.5]) k.add('glow', new THREE.CircleGeometry(0.27, 16), Math.sin(a) * (R + 0.075), 1.35, Math.cos(a) * (R + 0.075), 0, a, 0, svetlo);
  const q = new Kit(rec, 14); q.cyl(c.kind === 'iglu' ? 'snow' : 'wood', 0, 0.005, 0, X + 0.02, X + 0.02, 0.04, dlazka, 34); { const g = new THREE.CylinderGeometry(X, X, h, 48, 3, true, ga * 1.12, TAU - ga * 2.24); g.scale(-1, 1, 1); q.add(vnutro[0], g, 0, h / 2, 0, 0, 0, 0, vnutro[1], { ao: 0.2 }); } IZBY[c.kind](q, X, X);
  const u = new Kit(dummy, 12); strecha(u, R); const D = new Kit(dummy, 3); D.box('wood', open, 0, 0, open * 2 - 0.05, hd - 0.05, 0.08, dvere); for (const y of [0.35, 1.35]) D.box('metal', open, y, 0, open * 1.7, 0.08, 0.1, '#4a4440'); for (const s of [1, -1]) D.add('metal', new THREE.TorusGeometry(0.06, 0.014, 6, 14), open * 2 - 0.22, 0.95, s * 0.07, 0, 0, 0, '#a8884c');
  return { kruh: R, tall: false, shell: k.finish(scene), room: q.finish(scene), hat: u.finish(scene), door: D.finish(scene), solids, lights: q.lights, hinge: [-open, R - 0.2], top: h + 1.4, dx: 0, X, Z: X, open };
}

// ---- stany -----------------------------------------------------------------
/** Stan s odhrnutou plachtou: dnu vidno lôžko, batoh a lampáš. `R`, `H` je polomer a výška, vchod mieri k +z. */
export function stanDnu(k, R, H, c, i = 0) {
  const o = 0.46, g = new THREE.CylinderGeometry(0.1, R, H, 22, 6, true, o, TAU - o * 2), p = g.attributes.position; for (let j = 0; j < p.count; j++) { const t = 0.5 - p.getY(j) / H, q = 1 + Math.sin(Math.atan2(p.getX(j), p.getZ(j)) * 10) * 0.05 * t - Math.sin(t * Math.PI) * 0.08; p.setX(j, p.getX(j) * q); p.setZ(j, p.getZ(j) * q); } g.computeVertexNormals(); k.add('flag', g, 0, H / 2, 0, 0, 0, 0, c, { ao: 0.4 });
  const nad = new THREE.CylinderGeometry(0.1, R * 0.5, H * 0.46, 6, 2, true, -o, o * 2); k.add('flag', nad, 0, H * 0.77, 0, 0, 0, 0, c); for (const s of [1, -1]) { const v = (t) => new THREE.Vector3(s * Math.sin(o) * R * (1 - t) * (1.02 - Math.sin(t * Math.PI) * 0.08), H * t, Math.cos(o) * R * (1 - t) * (1.02 - Math.sin(t * Math.PI) * 0.08)); k.add('flag', new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v(0), v(0.18), v(0.36), v(0.56)]), 10, 0.075, 7), 0, 0, 0, 0, 0, 0, c); }
  lozko(k, R, i);
}
/** Čo je v stane: lôžko, deka, batoh a lampáš. */
export function lozko(k, R, i = 0) {
  k.add('flag', new THREE.CircleGeometry(R * 0.86, 20).rotateX(-Math.PI / 2), 0, 0.04, 0, 0, 0, 0, '#6a5a44'); const s = i % 2 ? 1 : -1; k.at(s * R * 0.2, 0, -R * 0.12, s * 0.12, () => { k.box('flag', 0, 0.04, 0, 0.72, 0.12, 1.65, '#b0a07a'); k.box('flag', 0, 0.12, 0.2, 0.76, 0.08, 1.1, VLNA[i % 5]); k.add('flag', new THREE.CylinderGeometry(0.1, 0.1, 0.55, 10).rotateZ(Math.PI / 2), 0, 0.23, -0.65, 0, 0, 0, '#d8ccb0'); });
  k.at(-s * R * 0.42, 0, -R * 0.2, 0.5, () => { k.add('flag', new THREE.SphereGeometry(0.24, 12, 9).scale(1, 1.05, 0.75), 0, 0.24, 0, 0, 0, 0, '#7a5a3a'); k.box('flag', 0, 0.28, 0.16, 0.26, 0.05, 0.08, '#4a3422'); }); k.at(-s * R * 0.4, 0, R * 0.22, 0, () => { k.cyl('metal', 0, 0.04, 0, 0.09, 0.09, 0.04, '#4a4440', 9); k.cyl('glow', 0, 0.08, 0, 0.055, 0.055, 0.15, '#ffc060', 9); k.cyl('metal', 0, 0.23, 0, 0.1, 0.02, 0.07, '#4a4440', 9); k.light(0, 0.5, 0, '#ffb050', 0.7, false); });
  k.solid(0, -R * 0.16, R * 0.84, 3);
}
