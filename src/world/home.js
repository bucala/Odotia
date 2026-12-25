import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Kit, material } from './kit.js';

const dummy = { add() {} }, WALL = 0.3, H0 = 2.7, RAD = Math.PI / 180;
/** Poschodia a strecha sa po vstupe prestanú kresliť, tieň však vrhajú ďalej, aby v dome neostalo slnko. */
const GHOST = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
export const homeAt = (def, x, z, pad = 0) => def.homes?.find((h) => { const [lx, lz] = local(h, x, z); return Math.abs(lx) < h.size[0] / 2 + pad && Math.abs(lz) < h.size[1] / 2 + pad; });
function local({ pos: [px, pz, yaw] }, x, z) { const s = Math.sin(yaw * RAD), c = Math.cos(yaw * RAD), dx = x - px, dz = z - pz; return [dx * c - dz * s, dx * s + dz * c]; }

// ---- nábytok ---------------------------------------------------------------
const OAK = '#8a6844', DARK = '#5e4430';
function table(k, x, z, w = 1.6, d = 0.8, y = 0.76) { k.box('wood', x, y, z, w, 0.08, d, OAK); for (const a of [1, -1]) for (const b of [1, -1]) k.box('wood', x + a * (w / 2 - 0.1), 0, z + b * (d / 2 - 0.1), 0.09, y, 0.09, DARK); k.solidBox(x, z, w / 2, d / 2, 0.9); }
function bench(k, x, z, w = 1.5, ry = 0) { k.at(x, 0, z, ry, () => { k.box('wood', 0, 0.42, 0, w, 0.07, 0.3, OAK); for (const a of [1, -1]) k.box('wood', a * (w / 2 - 0.14), 0, 0, 0.08, 0.42, 0.26, DARK); k.solidBox(0, 0, w / 2, 0.16, 0.5); }); }
function bed(k, x, z, ry = 0, color = '#7a3434') { k.at(x, 0, z, ry, () => { k.box('wood', 0, 0.16, 0, 1.05, 0.2, 2, DARK); for (const s of [1, -1]) k.box('wood', 0, 0, s * 0.98, 1.1, s < 0 ? 0.95 : 0.55, 0.08, DARK); k.box('flag', 0, 0.36, 0, 0.96, 0.14, 1.86, '#d8ccb0'); k.box('flag', 0, 0.42, 0.28, 1.0, 0.13, 1.3, color); k.add('flag', new THREE.SphereGeometry(0.2, 14, 10).scale(1.7, 0.5, 0.95), 0, 0.55, -0.68, 0, 0, 0, '#ece4d0'); k.solidBox(0, 0, 0.55, 1.02, 0.7); }); }
function hearth(k, x, z, ry = 0, w = 1.7) {
  k.at(x, 0, z, ry, () => { for (const s of [1, -1]) k.box('stone', s * (w / 2 - 0.17), 0, 0, 0.34, 1.35, 0.7, '#b8aca0'); k.box('stone', 0, 1.3, 0, w + 0.16, 0.24, 0.78, '#c8bcb0'); k.box('stone', 0, 1.5, -0.08, w * 0.72, H0 - 1.5, 0.52, '#b0a498'); k.box('basalt', 0, 0, -0.26, w - 0.6, 1.3, 0.12, '#5a5050'); k.box('stone', 0, 0, 0.1, w, 0.07, 1, '#a89c90');
    for (let i = 0; i < 5; i++) k.add('wood', new THREE.CylinderGeometry(0.06, 0.07, 0.75, 7), (i - 2) * 0.12, 0.15 + (i % 2) * 0.09, 0.02, 0, 0.5 + i * 0.5, Math.PI / 2, '#3a2a20'); k.add('glow', new THREE.SphereGeometry(0.26, 12, 8).scale(1.3, 0.35, 0.8), 0, 0.13, 0.02, 0, 0, 0, '#ff6a1c', { vary: 0 }); k.light(0, 0.42, 0.12, '#ff9444', 1.5); k.solidBox(0, 0, w / 2, 0.38, 1.4); });
}
function shelf(k, x, z, ry, w, fill) { k.at(x, 0, z, ry, () => { for (const s of [1, -1]) k.box('wood', s * w / 2, 0, 0, 0.07, 1.95, 0.34, DARK); for (const y of [0.35, 0.85, 1.35, 1.85]) k.box('wood', 0, y, 0, w, 0.05, 0.34, OAK); for (const y of [0.4, 0.9, 1.4]) for (let i = 0; i < w / 0.24 - 1; i++) if (k.r() < 0.82) fill(k, -w / 2 + 0.2 + i * 0.24, y, (k.r() - 0.5) * 0.08, i); k.solidBox(0, 0, w / 2 + 0.04, 0.2, 1.4); }); }
const JARS = ['#4a7a5a', '#8a4a7a', '#4a6a9a', '#a87a34', '#7a3a34'];
const jar = (k, x, y, z, i) => { const h = 0.16 + k.r() * 0.12; k.cyl('metal', x, y, z, 0.07, 0.06, h, JARS[(i * 3 + Math.floor(k.r() * 5)) % 5], 10); k.cyl('wood', x, y + h, z, 0.035, 0.035, 0.05, '#a08460', 8); };
const pot = (k, x, y, z) => { k.add('flag', new THREE.SphereGeometry(0.1, 12, 9).scale(1, 0.95, 1), x, y + 0.09, z, 0, 0, 0, ['#9a5a38', '#b8906a', '#7a6a58'][Math.floor(k.r() * 3)]); };
const loaf = (k, x, y, z) => { k.add('flag', new THREE.SphereGeometry(0.13, 12, 8).scale(0.85, 0.62, 1.15), x, y + 0.07, z, 0, k.r(), 0, ['#9a5c22', '#b0742c', '#84481a'][Math.floor(k.r() * 3)]); };
const book = (k, x, y, z) => { for (let i = 0; i < 3; i++) k.box('flag', x + i * 0.07 - 0.07, y, z, 0.055, 0.24 + k.r() * 0.1, 0.2, ['#6a2a28', '#2a4a6a', '#5a5a2a', '#4a2a5a'][Math.floor(k.r() * 4)]); };
function rug(k, x, z, w, d, c, e) { k.box('flag', x, 0.05, z, w, 0.02, d, c, 0, { vary: 0.05 }); k.box('flag', x, 0.062, z, w - 0.3, 0.02, d - 0.3, e, 0, { vary: 0.05 }); k.box('flag', x, 0.074, z, w - 0.6, 0.02, d - 0.6, c, 0, { vary: 0.05 }); }
function sacks(k, x, z, n = 4) { for (let i = 0; i < n; i++) k.at(x + (i % 2) * 0.62 + (i > 3 ? 0.3 : 0), i > 3 ? 0.62 : 0, z + Math.floor((i % 4) / 2) * 0.56 + (i > 3 ? 0.25 : 0), i * 1.3, () => { const c = i % 3 ? '#8a7650' : '#766340'; k.add('flag', new THREE.LatheGeometry([[0, 0], [0.27, 0.02], [0.33, 0.14], [0.32, 0.38], [0.24, 0.58], [0.09, 0.67], [0.07, 0.71], [0.15, 0.8], [0.12, 0.81], [0, 0.72]].map(([a, b]) => new THREE.Vector2(a, b)), 16).scale(1, 1, 0.82), 0, 0, 0, 0, 0, 0, c); k.add('flag', new THREE.TorusGeometry(0.08, 0.018, 5, 12).rotateX(Math.PI / 2), 0, 0.69, 0, 0, 0, 0, '#4a3a28'); }); k.solidBox(x + 0.31, z + 0.28, 0.6, 0.55, 1); }
function candle(k, x, y, z, light = 0.7) { k.cyl('metal', x, y, z, 0.07, 0.05, 0.03, '#c8a050', 10); k.cyl('flag', x, y + 0.03, z, 0.025, 0.025, 0.14, '#f0e6d0', 8); k.add('glow', new THREE.SphereGeometry(0.022, 8, 6).scale(1, 1.8, 1), x, y + 0.2, z, 0, 0, 0, '#ffd070', { vary: 0 }); if (light) k.light(x, y + 0.35, z, '#ffb868', light, false); }
function sword(k, x, y, z, ry) { k.at(x, y, z, ry, () => { k.box('metal', 0, 0.2, 0, 0.055, 0.85, 0.02, '#c8ccd4'); k.box('metal', 0, 0.17, 0, 0.24, 0.05, 0.05, '#b08c48'); k.cyl('wood', 0, 0, 0, 0.02, 0.02, 0.17, '#4a2e1c', 8); }); }

/** Vybavenie izby podľa druhu domu. X, Z sú polovičné rozmery vnútra, dvere sú v prednej stene (+z) vpravo. */
const ROOM = {
  kovac(k, X, Z) {
    hearth(k, -X * 0.45, -Z + 0.42, 0, 2.4); k.cyl('wood', -X * 0.1, 0, -Z * 0.2, 0.34, 0.3, 0.55, DARK, 12); k.box('metal', -X * 0.1, 0.55, -Z * 0.2, 0.78, 0.26, 0.3, '#5a5c62'); k.add('metal', new THREE.ConeGeometry(0.13, 0.36, 12).rotateZ(-Math.PI / 2), -X * 0.1 + 0.55, 0.7, -Z * 0.2, 0, 0, 0, '#5a5c62'); k.solid(-X * 0.1, -Z * 0.2, 0.42, 0.9);
    table(k, X - 0.55, -Z * 0.3, 0.8, 2.6); for (let i = 0; i < 4; i++) k.add('metal', new THREE.BoxGeometry(0.06, 0.03, 0.8), X - 0.75 + i * 0.13, 0.86, -Z * 0.3 + 0.3 - i * 0.1, 0, 1.3, 0, '#b8bcc4'); for (let i = 0; i < 6; i++) sword(k, X * 0.05 + i * 0.4, 0.95, -Z + 0.1, 0); k.box('wood', X * 0.05 + 1, 1.1, -Z + 0.05, 2.6, 0.1, 0.08, DARK);
    for (const z of [0.2, 0.9]) k.at(-X + 0.08, 1.5, Z * z - 0.3, Math.PI / 2, () => { const q = z > 0.5; k.add('wood', new THREE.CylinderGeometry(0.36, 0.36, 0.05, 28).rotateX(Math.PI / 2), 0, 0, 0, 0, 0, 0, q ? '#8a2a28' : '#3a5a8a'); k.add('metal', new THREE.TorusGeometry(0.36, 0.03, 8, 32), 0, 0, 0.01, 0, 0, 0, '#a8a49c'); for (const s of [0, Math.PI / 2]) k.add('metal', new THREE.BoxGeometry(0.7, 0.06, 0.02), 0, 0, 0.035, 0, 0, s, '#b08c48'); k.add('metal', new THREE.SphereGeometry(0.1, 14, 8).scale(1, 1, 0.6), 0, 0, 0.04, 0, 0, 0, '#c8c4bc'); }); k.barrel(-X + 0.55, Z - 0.6); k.barrel(-X + 1.35, Z - 0.55); rug(k, X * 0.2, Z * 0.35, 2.2, 1.4, '#5a3428', '#7a4a34');
  },
  krcma(k, X, Z) {
    hearth(k, X - 0.42, -Z * 0.2, -Math.PI / 2, 2); k.box('wood', -X * 0.42, 0, -Z + 1.35, X * 1.0, 1.02, 0.5, '#6e4e32'); k.box('wood', -X * 0.42, 1.02, -Z + 1.35, X * 1.0 + 0.14, 0.08, 0.66, OAK); k.solidBox(-X * 0.42, -Z + 1.35, X * 0.5, 0.33, 1.1); for (let i = 0; i < 5; i++) k.cyl('wood', -X * 0.8 + i * 0.55, 1.1, -Z + 1.3, 0.07, 0.075, 0.17, '#a07a50', 10);
    for (let i = 0; i < 3; i++) { k.at(-X * 0.8 + i * 0.95, 0.52, -Z + 0.42, 0, () => { k.add('wood', new THREE.CylinderGeometry(0.4, 0.4, 0.8, 16).rotateX(Math.PI / 2), 0, 0, 0, 0, 0, 0, '#9a7448'); for (const s of [-0.26, 0.26]) k.add('metal', new THREE.TorusGeometry(0.405, 0.025, 6, 20), 0, 0, s, 0, 0, 0, '#4a4440'); }); } k.solidBox(-X * 0.45, -Z + 0.42, X * 0.5, 0.42, 1);
    for (const [i, [x, z]] of [[-X * 0.55, Z * 0.18], [-X * 0.55, Z * 0.74], [X * 0.3, -Z * 0.42]].entries()) { table(k, x, z, 1.9, 0.75); bench(k, x, z + 0.62, 1.8); bench(k, x, z - 0.62, 1.8); k.cyl('wood', x - 0.4, 0.84, z, 0.07, 0.075, 0.17, '#a07a50', 10); k.cyl('wood', x + 0.6, 0.84, z - 0.12, 0.07, 0.075, 0.17, '#a07a50', 10); pot(k, x + 0.3, 0.84, z + 0.1); candle(k, x, 0.84, z, i ? 0.5 : 0.9); }
    k.box('wood', -X * 0.42, 1.95, -Z + 0.14, X, 0.05, 0.26, OAK); for (let i = 0; i < 9; i++) jar(k, -X * 0.86 + i * X * 0.11, 2.0, -Z + 0.14, i);
  },
  pekaren(k, X, Z) {
    k.at(-X * 0.5, 0, -Z + 0.75, 0, () => { k.box('stone', 0, 0, 0, 2.3, 0.85, 1.4, '#b8aca0'); k.add('stone', new THREE.SphereGeometry(1.1, 24, 14, 0, 6.3, 0, Math.PI / 2).scale(1, 0.95, 0.64), 0, 0.85, 0, 0, 0, 0, '#c8b8a4'); k.add('basalt', new THREE.CylinderGeometry(0.4, 0.4, 0.2, 20, 1, false, 0, 6.3).rotateX(Math.PI / 2), 0, 1.02, 0.64, 0, 0, 0, '#3a2c28'); k.add('glow', new THREE.CircleGeometry(0.3, 20), 0, 1.02, 0.75, 0, 0, 0, '#ff7a24', { vary: 0 }); k.light(0, 1.05, 1.0, '#ff9040', 1.5, false); k.solidBox(0, 0, 1.15, 0.72, 1.4); });
    table(k, X * 0.1, Z * 0.12, 2.2, 0.95); for (let i = 0; i < 9; i++) loaf(k, X * 0.1 - 0.85 + (i % 5) * 0.42, 0.84, Z * 0.12 + (i > 4 ? 0.22 : -0.2)); k.box('flag', X * 0.1 + 0.75, 0.84, Z * 0.12 + 0.2, 0.5, 0.015, 0.35, '#f0ead8'); shelf(k, X - 0.22, -Z * 0.35, -Math.PI / 2, 2.6, loaf); sacks(k, -X + 0.45, Z * 0.35, 5); k.barrel(X * 0.45, -Z + 0.5); candle(k, X * 0.1, 0.84, Z * 0.12);
  },
  bylinky(k, X, Z) {
    shelf(k, -X * 0.35, -Z + 0.22, 0, 3, jar); shelf(k, X * 0.55, -Z + 0.22, 0, 1.8, book); bed(k, -X + 0.62, Z * 0.42, 0, '#4a6a4a'); hearth(k, X - 0.42, -Z * 0.05, -Math.PI / 2, 1.6); table(k, -X * 0.05, -Z * 0.1, 1.5, 0.85); jar(k, -X * 0.05 - 0.4, 0.84, -Z * 0.1, 1); jar(k, -X * 0.05 - 0.2, 0.84, -Z * 0.1 + 0.15, 2); k.cyl('stone', -X * 0.05 + 0.35, 0.84, -Z * 0.1, 0.1, 0.13, 0.15, '#c8c0b4', 14); candle(k, -X * 0.05 + 0.05, 0.84, -Z * 0.1 - 0.2);
    for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) k.add('flag', new THREE.ConeGeometry(0.045, 0.34, 5), -X * 0.8 + i * 0.42 + (j - 2) * 0.03, 2.2, -Z + 0.5, Math.PI, 0, (j - 2) * 0.16, ['#6a8a4a', '#8a6a8a', '#a89a4a'][i % 3]); rug(k, 0, Z * 0.5, 2, 1.2, '#4a5a3a', '#8a8a5a');
  },
  sypka(k, X, Z) {
    for (let i = 0; i < 5; i++) sacks(k, -X + 0.7 + i * 2.7, -Z + 0.6, 6); for (const [x, z, s] of [[-X + 1, Z - 0.9, 1.1], [-X + 2.3, Z - 0.8, 0.9], [-X * 0.45, Z - 0.9, 1], [X - 1, -Z + 1, 1.1]]) k.crate(x, z, s, 0, 0.1); k.crate(-X + 1.05, Z - 0.85, 0.8, 1.1, 0.4);
    for (const x of [-X * 0.5, 0]) { k.box('wood', x, 0, 0, 0.24, H0, 0.24, DARK); k.solidBox(x, 0, 0.14, 0.14, 1.4); } k.add('flag', new THREE.SphereGeometry(1, 20, 12, 0, 6.3, 0, Math.PI / 2).scale(1.4, 0.75, 1), X - 1.6, 0, Z * 0.5, 0, 0, 0, '#c8a850'); k.solid(X - 1.6, Z * 0.5, 1.05, 0.9); for (let i = 0; i < 40; i++) k.add('flag', new THREE.BoxGeometry(0.02, 0.4, 0.02), X - 1.6 + (k.r() - 0.5) * 2.4, 0.3 + k.r() * 0.35, Z * 0.5 + (k.r() - 0.5) * 1.6, k.r() * 3, 0, k.r() * 3, '#e0c468');
    table(k, X * 0.25, -Z * 0.1, 1.3, 0.8); candle(k, X * 0.25, 0.84, -Z * 0.1, 1); for (const x of [-X * 0.7, X * 0.7]) k.light(x, 1.9, 0, '#ffb060', 0.8, false);
  },
  dom(k, X, Z) {
    hearth(k, -X * 0.1, -Z + 0.42, 0, 1.8); bed(k, -X + 0.62, -Z * 0.35, 0, '#34507a'); bed(k, X - 0.62, -Z * 0.42, 0, '#7a3434'); table(k, -X * 0.42, Z * 0.5, 1.5, 0.85); bench(k, -X * 0.42, Z * 0.5 - 0.68, 1.4); pot(k, -X * 0.42 - 0.35, 0.84, Z * 0.5); loaf(k, -X * 0.42 + 0.3, 0.84, Z * 0.5); candle(k, -X * 0.42, 0.84, Z * 0.5 + 0.15); rug(k, X * 0.05, -Z * 0.1, 2.1, 1.5, '#6a2a2a', '#b08a4a');
    k.box('wood', X * 0.45, 0, -Z + 0.4, 1, 0.55, 0.55, '#7a5434'); for (const s of [-0.3, 0.3]) k.box('metal', X * 0.45 + s, 0, -Z + 0.4, 0.07, 0.57, 0.58, '#4a4440'); k.solidBox(X * 0.45, -Z + 0.4, 0.5, 0.3, 0.6);
  },
  kuchyna(k, X, Z) {
    hearth(k, -X * 0.3, -Z + 0.42, 0, 2.1); k.cyl('metal', -X * 0.3, 0.42, -Z + 0.62, 0.2, 0.27, 0.32, '#3a3836', 16); k.cyl('flag', -X * 0.3, 0.7, -Z + 0.62, 0.24, 0.24, 0.02, '#b0602c', 16); k.box('metal', -X * 0.3, 0.98, -Z + 0.62, 0.9, 0.03, 0.03, '#4a4440');
    table(k, X * 0.35, -Z * 0.15, 1.5, 0.85); pot(k, X * 0.35 - 0.45, 0.84, -Z * 0.15 - 0.15); loaf(k, X * 0.35 + 0.35, 0.84, -Z * 0.15); for (let i = 0; i < 5; i++) k.add('flag', new THREE.SphereGeometry(0.055, 9, 7), X * 0.35 - 0.1 + (i % 3) * 0.12, 0.88, -Z * 0.15 + 0.15 + (i > 2 ? 0.1 : 0), 0, 0, 0, i % 2 ? '#a03a24' : '#7a9a3a'); shelf(k, X - 0.22, -Z * 0.55, -Math.PI / 2, 1.8, pot); bed(k, -X + 0.62, Z * 0.35, 0, '#5a6a3a');
    for (let i = 0; i < 7; i++) { k.add('flag', new THREE.SphereGeometry(0.06, 8, 6), X * 0.05 + i * 0.13, 2.05 - (i % 2) * 0.12, -Z + 0.12, 0, 0, 0, i % 2 ? '#d8c48a' : '#a85a3a'); } k.box('wood', X * 0.05 + 0.4, 2.2, -Z + 0.1, 1.1, 0.05, 0.05, DARK); rug(k, -X * 0.05, Z * 0.2, 1.8, 1.2, '#7a4a2a', '#c8a45a'); k.barrel(X - 0.5, Z * 0.35);
  },
  detska(k, X, Z) {
    hearth(k, X * 0.45, -Z + 0.42, 0, 1.6); bed(k, -X + 0.6, -Z * 0.42, 0, '#a85a6a'); bed(k, -X + 1.85, -Z * 0.42, 0, '#5a7aa8'); rug(k, X * 0.1, Z * 0.1, 2.6, 2, '#3a5a7a', '#d8b05a');
    const C = ['#c04a3a', '#d8a83a', '#4a8a4a', '#3a6aa8', '#8a4a9a']; for (const [i, [a, b, y]] of [[-0.5, 0.3, 0], [-0.32, 0.34, 0], [-0.41, 0.32, 0.16], [0.1, -0.35, 0], [0.3, -0.5, 0]].entries()) k.box('flag', X * 0.1 + a, 0.08 + y, Z * 0.1 + b, 0.15, 0.15, 0.15, C[i], i * 0.5);
    k.at(X * 0.1 + 0.75, 0.08, Z * 0.1 - 0.35, 0.7, () => { k.add('wood', new THREE.SphereGeometry(0.13, 12, 9).scale(0.75, 0.8, 1.5), 0, 0.34, 0, 0, 0, 0, '#c89058'); k.add('wood', new THREE.SphereGeometry(0.08, 10, 8).scale(0.7, 0.9, 1.35), 0, 0.55, 0.22, 0.4, 0, 0, '#c89058'); k.box('wood', 0, 0.38, 0.14, 0.05, 0.18, 0.09, '#c89058'); for (const s of [1, -1]) { for (const z of [0.12, -0.12]) k.box('wood', s * 0.06, 0.05, z, 0.04, 0.24, 0.04, '#a87440'); k.add('wood', new THREE.TorusGeometry(0.42, 0.018, 5, 14, 1.2).rotateZ(-Math.PI / 2 - 0.6).rotateY(Math.PI / 2), s * 0.07, 0.44, 0, 0, 0, 0, '#8a3a2a'); } });
    k.add('flag', new THREE.SphereGeometry(0.12, 14, 10), X * 0.1 + 0.35, 0.2, Z * 0.1 + 0.6, 0, 0, 0, '#c0402c'); table(k, X - 0.7, Z * 0.05, 0.8, 1.2, 0.6); candle(k, X - 0.7, 0.68, Z * 0.05 - 0.3); book(k, X - 0.7, 0.68, Z * 0.05 + 0.25); shelf(k, -X * 0.05 + 0.2, -Z + 0.22, 0, 1.2, (q, x, y, z, i) => q.box('flag', x, y, z, 0.1, 0.12, 0.1, C[i % 5], i));
  },
  dielna(k, X, Z) {
    hearth(k, X - 0.42, -Z * 0.25, -Math.PI / 2, 1.6); k.at(-X * 0.35, 0, -Z + 0.95, 0, () => { for (const s of [1, -1]) { k.box('wood', s * 0.95, 0, 0, 0.12, 1.9, 0.12, DARK); k.box('wood', s * 0.95, 0, 0.7, 0.1, 0.8, 0.1, DARK); k.box('wood', s * 0.95, 0.72, 0.35, 0.08, 0.08, 0.8, OAK); } for (const y of [0.6, 1.8]) k.box('wood', 0, y, 0, 1.9, 0.1, 0.1, OAK); k.box('flag', 0, 0.68, 0, 1.6, 0.62, 0.02, '#7a2c34', 0, { vary: 0 }); for (let i = 0; i < 4; i++) k.box('flag', 0, 0.76 + i * 0.13, 0.012, 1.6, 0.035, 0.012, i % 2 ? '#d8b05a' : '#e8dcc0', 0, { vary: 0 }); for (let i = 0; i < 24; i++) k.box('flag', -0.76 + i * 0.066, 1.3, 0, 0.012, 0.5, 0.012, '#e8e0cc', 0, { vary: 0 }); k.solidBox(0, 0.3, 1, 0.45, 1.4); });
    table(k, X * 0.1, Z * 0.35, 1.7, 0.85); for (let i = 0; i < 5; i++) k.add('flag', new THREE.CylinderGeometry(0.07, 0.07, 0.5, 12).rotateZ(Math.PI / 2), X * 0.1 - 0.4 + (i % 2) * 0.6, 0.9 + Math.floor(i / 2) * 0.12, Z * 0.35 - 0.1 + (i % 3) * 0.1, 0, 0.1 * i, 0, ['#3a5a8a', '#a03a34', '#5a7a3a', '#c8a04a', '#6a3a6a'][i]); bed(k, -X + 0.62, Z * 0.4, 0, '#6a5a8a'); sacks(k, X - 1.2, Z * 0.45, 3); candle(k, X * 0.1 + 0.6, 0.84, Z * 0.35);
  },
  ucenec(k, X, Z) {
    shelf(k, -X * 0.4, -Z + 0.22, 0, 2.6, book); shelf(k, X * 0.45, -Z + 0.22, 0, 2, book); hearth(k, X - 0.42, 0, -Math.PI / 2, 1.6); table(k, -X * 0.1, Z * 0.05, 1.8, 0.9); bench(k, -X * 0.1, Z * 0.05 + 0.72, 1.2); candle(k, -X * 0.1 + 0.7, 0.84, Z * 0.05); book(k, -X * 0.1 - 0.6, 0.84, Z * 0.05); for (let i = 0; i < 4; i++) k.box('flag', -X * 0.1 - 0.15 + i * 0.13, 0.845 + i * 0.004, Z * 0.05 + (i % 2) * 0.12, 0.26, 0.006, 0.34, '#efe6cc', i * 0.3); k.at(-X + 0.7, 0, Z * 0.35, 0, () => { k.cyl('wood', 0, 0, 0, 0.24, 0.05, 0.75, DARK, 10); k.add('flag', new THREE.SphereGeometry(0.27, 20, 14), 0, 1.02, 0, 0, 0, 0, '#4a7a8a', { vary: 0 }); k.add('metal', new THREE.TorusGeometry(0.32, 0.018, 6, 28), 0, 1.02, 0, 0, 0, 0.4, '#c8a050'); k.solid(0, 0, 0.3, 1.2); }); rug(k, 0, Z * 0.55, 1.8, 1, '#3a2a4a', '#b08a4a');
  },
  kasaren(k, X, Z) {
    for (let i = 0; i < 4; i++) { const x = -X + 0.62 + i * 1.45; bed(k, x, -Z + 1.08, 0, '#7a1a1c'); } hearth(k, X - 0.42, -Z * 0.1, -Math.PI / 2, 1.8); table(k, -X * 0.3, Z * 0.42, 2.2, 0.85); bench(k, -X * 0.3, Z * 0.42 - 0.68, 2); candle(k, -X * 0.3, 0.84, Z * 0.42); for (const q of [-0.7, 0.5]) k.cyl('wood', -X * 0.3 + q, 0.84, Z * 0.42, 0.07, 0.075, 0.17, '#a07a50', 10); k.box('wood', -X + 0.1, 1.05, Z * 0.3, 0.08, 0.1, 1.7, DARK); for (let i = 0; i < 5; i++) sword(k, -X + 0.18, 0.95, Z * 0.3 - 0.7 + i * 0.35, Math.PI / 2); k.barrel(X - 0.5, Z * 0.5);
  },
  straznica(k, X, Z) {
    for (const s of [1, -1]) bed(k, s * (X - 0.62), -Z * 0.4, 0, '#7a1a1c'); hearth(k, 0, -Z + 0.42, 0, 1.7); table(k, -X * 0.35, Z * 0.4, 1.7, 0.9); bench(k, -X * 0.35, Z * 0.4 - 0.72, 1.6); candle(k, -X * 0.35, 0.84, Z * 0.4); for (let i = 0; i < 5; i++) k.cyl('metal', -X * 0.35 + 0.35 + (i % 3) * 0.09, 0.84, Z * 0.4 + (i % 2) * 0.1, 0.04, 0.04, 0.012 + i * 0.006, '#ffcf50', 10);
    k.box('wood', -X + 0.1, 1.05, Z * 0.35, 0.08, 0.1, 1.5, DARK); for (let i = 0; i < 4; i++) sword(k, -X + 0.18, 0.95, Z * 0.35 - 0.55 + i * 0.36, Math.PI / 2); k.banner(X * 0.62, 2.55, -Z + 0.1, 0); k.barrel(X - 0.5, Z * 0.25);
  },
};

/** Geometria domu sa vyrobí raz pre každú podobu; rovnaké domy v uliciach ju zdieľajú. */
const moulds = new Map(), still = (g) => { g.traverse((o) => { o.updateMatrix(); o.matrixAutoUpdate = false; }); return g; };
function mould(c) {
  const [w, d] = c.size, { kind, floors = 2, tint = '#ffffff', roof = '#ffffff', roofMat = 'roof', inner = '#e8dcc4', floor = '#c0a888', sign } = c, id = [kind, w, d, floors, tint, roof, roofMat, inner, floor, sign].join('|'); if (moulds.has(id)) return moulds.get(id);
  const seed = kind.length * 7 + Math.round(w * 10) + floors, solids = [], rec = { add: (s) => solids.push(s) }, dx = w * 0.18, X = w / 2 - WALL, Z = d / 2 - WALL, open = 0.72, top = H0 + (floors - 1) * 2.5 + 2, STONE = '#e8dccc', beam = '#7a614c', scene = new THREE.Group();
  const k = new Kit(rec, seed); k.box('stone', 0, -0.6, 0, w, 0.61, d, STONE);
  const wall = (a, b, hw, hd, h = H0, y0 = 0) => { k.box('stone', a, y0, b, hw * 2, h, hd * 2, STONE, 0, { ao: y0 ? 0 : 0.35 }); if (!y0) k.solidBox(a, b, hw + (hw < hd ? 0.02 : 0), hd + (hd < hw ? 0.02 : 0), top); };
  wall(0, -d / 2 + WALL / 2, w / 2, WALL / 2); for (const s of [1, -1]) wall(s * (w / 2 - WALL / 2), 0, WALL / 2, d / 2 - WALL); const L = dx - open + w / 2, R = w / 2 - dx - open; wall(-w / 2 + L / 2, d / 2 - WALL / 2, L / 2, WALL / 2); wall(w / 2 - R / 2, d / 2 - WALL / 2, R / 2, WALL / 2); wall(dx, d / 2 - WALL / 2, open, WALL / 2, H0 - 2.15, 2.15);
  k.window(-w * 0.24, 0.95, d / 2 + 0.02, 0, true); for (const s of [1, -1]) k.box('wood', dx + s * (open - 0.03), 0, d / 2 - WALL / 2, 0.1, 2.15, WALL + 0.12, beam); k.box('wood', dx, 2.1, d / 2 - WALL / 2, open * 2 + 0.1, 0.12, WALL + 0.14, beam); k.box('stone', dx, -0.15, d / 2 + 0.45, 1.8, 0.2, 0.8, '#d8ccc0');
  if (sign) { k.box('wood', dx + 1.3, 2.5, d / 2 + 0.6, 0.08, 0.08, 1.2, beam); k.box('wood', dx + 1.3, 1.72, d / 2 + 0.8, 0.07, 0.7, 0.7, sign); }
  // vnútorná omietka, trámy a okná
  const q = new Kit(rec, seed + 5); q.box('wood', 0, 0.01, 0, w - WALL * 2, 0.035, d - WALL * 2, floor); const t = 0.03, p = (a, b, ww, dd, h = H0, y0 = 0) => q.box('plaster', a, y0, b, ww, h, dd, inner, 0, { ao: y0 ? 0 : 0.25 }); p(0, -Z + t / 2, X * 2, t); for (const s of [1, -1]) p(s * (X - t / 2), 0, t, Z * 2); p(-w / 2 + L / 2 + WALL / 2, Z - t / 2, L - WALL, t); p(w / 2 - R / 2 - WALL / 2, Z - t / 2, R - WALL, t); p(dx, Z - t / 2, open * 2, t, H0 - 2.15, 2.15);
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) q.box('wood', a * (X - 0.09), 0, b * (Z - 0.09), 0.18, H0, 0.18, beam); for (const s of [1, -1]) { q.box('wood', 0, H0 - 0.16, s * (Z - 0.05), X * 2, 0.16, 0.1, beam); q.box('wood', s * (X - 0.05), H0 - 0.16, 0, 0.1, 0.16, Z * 2, beam); } q.box('wood', 0, 0, -Z + 0.05, X * 2, 0.14, 0.05, beam);
  q.window(-w * 0.24, 0.95, Z - 0.05, Math.PI, true); for (const s of [1, -1]) q.window(s * (X - 0.05), 1.1, Z * 0.05, -s * Math.PI / 2, kind !== 'krcma' && kind !== 'bylinky' || s < 0); ROOM[kind](q, X, Z);
  const u = new Kit(dummy, 12); u.upper(w, d, { floors, tint, roof, roofMat, lit: 0.6 });
  const D = new Kit(dummy, 3); D.box('wood', open - 0.06, 0, 0, open * 2 - 0.14, 2.08, 0.09, '#6b4a30'); for (const h of [0.35, 1.6]) for (const s of [1, -1]) D.box('metal', open - 0.2, h, s * 0.055, open * 1.5, 0.09, 0.02, '#4a4440'); for (const s of [1, -1]) D.add('metal', new THREE.TorusGeometry(0.07, 0.016, 6, 14), open * 2 - 0.32, 1.02, s * 0.08, 0, 0, 0, '#a8884c');
  const m = { shell: still(k.finish(scene)), room: still(q.finish(scene)), hat: still(u.finish(scene)), door: still(D.finish(scene)), solids, lights: q.lights, hinge: [dx - open + 0.07, d / 2 - WALL + 0.04], top, dx, X, Z, open }; moulds.set(id, m); return m;
}

/** Vonkajšok všetkých domov zliaty do pár meshov. Dom, pri ktorom hrdina stojí, sa v ňom vynechá a nahradí ho skutočný s otvárateľnými dverami. */
export class Street {
  constructor(homes, scene, size = 46) {
    this.scene = scene; this.meshes = []; const by = new Map(), M = new THREE.Matrix4();
    for (const h of homes) { h.slots = []; const add = (g, m) => { for (const o of g.children) { const key = `${o.material.uuid}|${Math.floor(h.x0 / size)}|${Math.floor(h.z0 / size)}`; if (!by.has(key)) by.set(key, { mat: o.material, list: [] }); by.get(key).list.push({ h, g: o.geometry.clone().applyMatrix4(m) }); } }; const m = h.mould; add(m.shell, h.matrix); add(m.hat, h.matrix); add(m.door, M.makeTranslation(m.hinge[0], 0, m.hinge[1]).premultiply(h.matrix)); }
    for (const { mat, list } of by.values()) { const mesh = new THREE.Mesh(mergeGeometries(list.map((x) => x.g)), mat); mesh.castShadow = mat !== material('glow'); mesh.receiveShadow = true; scene.add(mesh); this.meshes.push(mesh); let at = 0; for (const { h, g } of list) { const n = g.index.count, ix = mesh.geometry.index; h.slots.push({ ix, at, keep: ix.array.slice(at, at + n) }); at += n; g.dispose(); } }
  }
  static hide(h, on) { for (const s of h.slots) { if (on) s.ix.array.fill(0, s.at, s.at + s.keep.length); else s.ix.array.set(s.keep, s.at); s.ix.addUpdateRange(s.at, s.keep.length); s.ix.needsUpdate = true; } }
  remove() { for (const m of this.meshes) { this.scene.remove(m); m.geometry.dispose(); } }
}

/** Dom, do ktorého sa dá vojsť: duté prízemie s nábytkom, dvere sa otvoria samy a poschodia sa pri vstupe skryjú. */
export function makeHome(c, map, scene, lights) {
  const [x, z, deg] = c.pos, [w, d] = c.size, yaw = deg * RAD, y = map.heightAt(x, z), m = mould(c), { dx, X, Z, open, top } = m, sn = Math.sin(yaw), cs = Math.cos(yaw), W = (a, b) => [x + cs * a + sn * b, z - sn * a + cs * b];
  const matrix = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z), walls = m.solids.map((s) => { const [wx, wz] = W(s.x, s.z), o = { ...s, x: wx, z: wz }; if (s.r === undefined) o.rot = (s.rot ?? 0) + yaw; map.add(o); return o; }).slice(0, 5);
  const lamps = m.lights.map((l) => { const [a, b] = W(l.pos.x, l.pos.z), o = { ...l, pos: new THREE.Vector3(a, y + l.pos.y, b), off: true }; lights.push(o); return o; });
  let live = null, bar = null, swing = 0, hidden = false; const [ex, ez] = W(dx, d / 2 + 1.7), spot = W(...(c.spot ?? [0, 0]).map((v, i) => v * (i ? Z : X)));
  /** Skutočný dom vznikne, až keď je hrdina blízko; geometriu má spoločnú s ostatnými rovnakými. */
  const build = () => { const g = new THREE.Group(), hat = m.hat.clone(), door = new THREE.Group(); g.add(m.shell.clone(), m.room.clone(), hat, door); door.add(m.door.clone()); door.position.set(m.hinge[0], 0, m.hinge[1]); g.position.set(x, y, z); g.rotation.y = yaw; scene.add(g); return { g, hat, door, skins: hat.children.map((o) => o.material) }; };
  const home = {
    c, x: spot[0], z: spot[1], x0: x, z0: z, mould: m, matrix, slots: [], outside: { x: ex, z: ez }, inside: false, shown: false, locked: !!c.locked, seat: (i) => { const [a, b] = W(dx + (i - 0.5) * 1.5, d / 2 + 1.9 + (i % 2) * 0.4); return { x: a, z: b }; }, porch: () => { const [a, b] = W(dx, Z - 0.8); return { x: a, z: b }; },
    show(on) { if (on === this.shown) return; this.shown = on; if (on) live ??= build(); if (live) live.g.visible = on; Street.hide(this, on); for (const l of lamps) l.off = !on; },
    unlock() { this.locked = false; if (bar) map.removeStatic(bar); bar = null; },
    /** Vráti true, keď sa dvere práve pohli zo zatvorenej polohy. */
    update(dt, h) {
      const [lx, lz] = local(c, h.x, h.z), out = Math.max(Math.abs(lx) - w / 2, Math.abs(lz) - d / 2); this.show(out < (this.shown ? 8 : 6.5)); if (!this.shown) { this.inside = false; return false; }
      this.inside = Math.abs(lx) < X + 0.1 && Math.abs(lz) < Z + 0.05; const want = !this.locked && (this.inside || Math.hypot(lx - dx, lz - d / 2) < 2.5) ? 1 : 0, was = swing; swing += (want - swing) * (1 - Math.exp(-5 * dt)); live.door.rotation.y = swing * 1.72;
      const hide = this.inside || (hidden && out < 3); if (hide !== hidden) { hidden = hide; live.hat.children.forEach((o, i) => { o.material = hide ? GHOST : live.skins[i]; o.receiveShadow = !hide; }); for (const q of walls) q.h = hide ? H0 : top; } return want === 1 && was < 0.02;
    },
    /** Pre kameru je dom, v ktorom hrdina nie je, plný. */
    solid(p) { if (hidden || p.y > y + top + 2) return false; const [lx, lz] = local(c, p.x, p.z); return Math.abs(lx) < w / 2 && Math.abs(lz) < d / 2; },
    remove() { if (live) scene.remove(live.g); },
  };
  if (home.locked) { const [a, b] = W(dx, d / 2 - WALL / 2); bar = map.add({ x: a, z: b, hx: open, hz: WALL / 2 + 0.05, rot: yaw, h: 2.2 }); } return home;
}
