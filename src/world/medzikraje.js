import * as THREE from 'three';
import { TAU, lerp, rng } from '../core/math.js';
import { LM, chodnikSveta, komuPatri, odKraja, rotKraja, spojeKraja, zaKrajom, doSveta, zoSveta } from './svet.js';
import { bambus, ceresna, lampion, lev, vojak } from './cina.js';

/** Čo stojí medzi krajmi. Všetko je vo svetových súradniciach; každý kraj postaví iba to, čo leží na jeho polovici. */
const A = { x: 0, z: 0 }, B = { x: 0, z: 0 };
/** Smie na tomto mieste kraja rásť strom? Nie na zemi suseda ani na ceste k nemu. */
export const smieRast = (id) => (x, z) => { doSveta(id, x, z, A); return chodnikSveta(A.x, A.z) > 4.6 && zaKrajom(id, A.x, A.z) < -0.5; };

const DREVO = '#7a6248', TMAVE = '#5a4634', KOST = '#e8dcc0', PIESKOVEC = '#d8ac78';
const oblast = (s) => [s.ram[0] + 8, s.ram[1] + 8, s.ram[2] - 8, s.ram[3] - 8];

/** Vŕba: hrubý ohnutý kmeň a prúty až k zemi. */
function vrba(k, r) {
  const n = 0.3 + r() * 0.5, v = 3.4 + r(); k.add('wood', new THREE.CylinderGeometry(0.3, 0.52, v, 9).translate(0, v / 2, 0).rotateZ(n * 0.25), 0, -0.3, 0, 0, 0, 0, TMAVE); const hx = -Math.sin(n * 0.25) * v; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + r(), l = 1.5 + r() * 0.8; k.add('wood', new THREE.CylinderGeometry(0.05, 0.14, l, 6).translate(0, l / 2, 0), hx, v - 0.6, 0, Math.cos(a) * 0.9, 0, -Math.sin(a) * 0.9, TMAVE); }
  // prúty: tenké plátky, ktoré sa od koruny ohnú a visia k zemi
  for (let i = 0; i < 150; i++) { const a = i * 2.4, d = 0.35 + Math.sqrt(i / 150) * 2.5, y = v + 1.5 - d * d * 0.2 + r() * 0.3, h = 1.1 + d * 0.75 + r() * 1.1, g = new THREE.PlaneGeometry(0.17 + r() * 0.12, h, 1, 4).translate(0, -h / 2, 0), p = g.attributes.position; for (let q = 0; q < p.count; q++) { const t = -p.getY(q) / h; p.setZ(q, Math.sin(t * 1.9) * 0.32); p.setX(q, p.getX(q) * (1.15 - t * 0.75)); } g.computeVertexNormals(); k.add('flag', g, hx + Math.cos(a) * d, y, Math.sin(a) * d, 0, a + r(), 0, ['#5e7036', '#6c7e40', '#4e6030', '#788a48'][i % 4]); }
  for (let i = 0; i < 26; i++) { const a = i * 2.4, d = Math.sqrt(i / 26) * 2, g = new THREE.IcosahedronGeometry(0.5 + r() * 0.25, 1), p = g.attributes.position; for (let q = 0; q < p.count; q++) { const w = 0.75 + ((q * 7919) % 13) / 26; p.setXYZ(q, p.getX(q) * w, p.getY(q) * w * 0.6, p.getZ(q) * w); } g.computeVertexNormals(); k.add('flag', g, hx + Math.cos(a) * d, v + 1.35 - d * d * 0.17, Math.sin(a) * d, r(), a, 0, i % 2 ? '#54662f' : '#647638'); } k.solid(0, 0, 0.5, 5);
}
/** Vyblednutá kostra: rebrá, chrbtica a lebka s rohmi, napoly zaviata pieskom. */
function kostra(k, s = 1) {
  for (let i = 0; i < 7; i++) { const R = (0.75 - Math.abs(i - 2.6) * 0.09) * s; for (const q of [1, -1]) k.add('stone', new THREE.TorusGeometry(R, 0.05 * s, 5, 10, 1.9).rotateZ(-0.35).scale(q, 1, 1), 0, 0.12 * s, (i - 3) * 0.42 * s, 0, 0, 0, KOST); k.add('stone', new THREE.SphereGeometry(0.1 * s, 7, 5), 0, R + 0.1 * s, (i - 3) * 0.42 * s, 0, 0, 0, KOST); }
  k.at(0.25 * s, 0.24 * s, 2.35 * s, 0.5, () => { k.add('stone', new THREE.SphereGeometry(0.3 * s, 11, 8).scale(0.85, 0.8, 1), 0, 0, 0, 0, 0, 0, KOST); k.add('stone', new THREE.ConeGeometry(0.2 * s, 0.62 * s, 8).rotateX(Math.PI / 2), 0, -0.07 * s, 0.42 * s, 0, 0, 0, KOST); for (const q of [1, -1]) { k.add('stone', new THREE.TorusGeometry(0.36 * s, 0.045 * s, 5, 9, 1.8), q * 0.42 * s, 0.18 * s, -0.05 * s, 0, 0, q > 0 ? -1 : 2.3, '#cfc0a0'); k.add('metal', new THREE.SphereGeometry(0.07 * s, 6, 5), q * 0.15 * s, 0.05 * s, 0.21 * s, 0, 0, 0, '#1a1410'); } }); k.solidBox(0, 0, 0.5 * s, 1.4 * s, 0.8 * s);
}
/** Starý míľnik so zašlým číslom; na niektorých sedí čajka. */
function milnik(k, n, cajka) {
  k.box('stone', 0, -0.2, 0, 0.62, 0.45, 0.5, '#a8a49a'); k.box('stone', 0, 0.2, 0, 0.44, 0.95, 0.32, '#c4c0b4', 0.04); k.add('stone', new THREE.CylinderGeometry(0.22, 0.22, 0.32, 14, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), 0, 1.15, 0, 0, 0, 0, '#c4c0b4'); for (let i = 0; i < n; i++) k.box('metal', (i - (n - 1) / 2) * 0.1, 0.55, 0.165, 0.035, 0.34, 0.012, '#4a4640'); k.solid(0, 0, 0.36, 1.2);
  if (cajka) k.at(0, 1.37, 0, 0.8, () => { k.add('plaster', new THREE.SphereGeometry(0.15, 12, 9).scale(0.75, 0.75, 1.5), 0, 0.17, 0, -0.2, 0, 0, '#f4f4f0'); k.add('plaster', new THREE.SphereGeometry(0.085, 10, 8), 0, 0.35, 0.17, 0, 0, 0, '#fafaf6'); k.add('plaster', new THREE.ConeGeometry(0.022, 0.1, 6).rotateX(Math.PI / 2), 0, 0.34, 0.29, 0, 0, 0, '#e8a83a'); for (const q of [1, -1]) { k.add('plaster', new THREE.SphereGeometry(0.13, 9, 6).scale(0.3, 0.55, 1.7), q * 0.1, 0.2, -0.06, -0.18, 0, 0, '#a8b0b8'); k.box('wood', q * 0.05, 0, 0, 0.014, 0.1, 0.014, '#e8a83a'); } });
}
/** Trs vresu: drobné fialové hroty nad hnedým kríkom. */
function vres(k, r) { const s = 0.5 + r() * 0.6; k.add('flag', new THREE.SphereGeometry(0.42 * s, 8, 5).scale(1.2, 0.5, 1.1), 0, 0.06, 0, 0, r() * 6, 0, '#5a5236'); for (let i = 0; i < 11; i++) { const a = i * 2.4, d = Math.sqrt(i / 11) * 0.52 * s; k.add('flag', new THREE.ConeGeometry(0.05 * s, 0.42 * s, 4), Math.cos(a) * d, 0.27 * s, Math.sin(a) * d, Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35, ['#a8689c', '#8e5488', '#c288b0'][i % 3]); } }
/** Drevený chodník z dosák cez mäkkú zem. */
function dosky(kde, L, r, od, po) {
  let n = 0; for (let i = 1; i < L.length; i++) { const [ax, az] = L[i - 1], [bx, bz] = L[i], d = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(bx - ax, bz - az); for (let q = 0; q < d; q += 0.58) { n += 0.58; if (n < od || n > po || r() < 0.07) continue; const t = q / d; kde(lerp(ax, bx, t), lerp(az, bz, t), (k) => k.box('wood', (r() - 0.5) * 0.12, 0.02, 0, 2.1 + r() * 0.3, 0.09, 0.46, ['#8a7256', '#7a644a', '#947c5e'][n * 2 % 3 | 0], (r() - 0.5) * 0.06), yaw); } }
}
/** Kamenný strážca pri ceste: obor opretý o meč, napoly zapadnutý v suti. */
function strazca(k, s = 1, c = '#8e9096') {
  k.box('stone', 0, -0.8 * s, 0, 2 * s, 1.5 * s, 1.6 * s, '#7c7e84'); k.cyl('stone', 0, 0.6 * s, 0, 0.72 * s, 0.5 * s, 2.3 * s, c, 9); k.cyl('stone', 0, 2.8 * s, 0, 0.5 * s, 0.82 * s, 1.1 * s, c, 9); k.add('stone', new THREE.SphereGeometry(0.42 * s, 12, 9).scale(0.9, 1.15, 1), 0, 4.35 * s, 0.05 * s, 0, 0, 0, c); k.cyl('stone', 0, 4.4 * s, 0, 0.46 * s, 0.3 * s, 0.42 * s, '#7c7e84', 9); for (const q of [1, -1]) { k.add('stone', new THREE.SphereGeometry(0.42 * s, 10, 8), q * 0.82 * s, 3.7 * s, 0, 0, 0, 0, c); k.add('stone', new THREE.CylinderGeometry(0.2 * s, 0.24 * s, 1.5 * s, 8), q * 0.6 * s, 3 * s, 0.42 * s, -0.7, 0, q * -0.42, c); } k.box('stone', 0, 0, 0.86 * s, 0.34 * s, 2.7 * s, 0.13 * s, '#a4a8b0'); k.box('stone', 0, 2.62 * s, 0.86 * s, 1.15 * s, 0.18 * s, 0.2 * s, '#a4a8b0'); k.solid(0, 0, 1.05 * s, 5 * s);
}
/** Ohnisko strážcov hôr na kamennom stĺpe. */
function vatra(k) { k.cyl('stone', 0, -0.6, 0, 0.55, 0.4, 2, '#8e9096', 8); k.cyl('metal', 0, 1.4, 0, 0.3, 0.55, 0.34, '#3a3836', 10); k.light(0, 1.95, 0, '#ff9444', 1.3); k.solid(0, 0, 0.55, 2); }
const NAPLN = {
  *mraz_gladiotia(kde, r) {
    kde(-228.5, -117, (k) => strazca(k, 1.25, '#9aa2ae'), 0.5); kde(-213.4, -120, (k) => strazca(k, 1.1, '#9aa2ae'), -0.4); kde(-217.4, -129, vatra); yield;
    for (let i = 0; i < 44; i++) { if (i % 10 === 9) yield; const X = -244 + r() * 46, Z = -140 + r() * 36, c = chodnikSveta(X, Z); if (c < 4) continue; kde(X, Z, (k) => k.rock(0, -0.3, 0, 0.5 + r() ** 2 * 2.8, { color: '#a4a8ae', flat: 1.1 }), r() * 6); }
  },
  *hrad_gladiotia(kde, r) {
    kde(-108, -227, (k) => strazca(k, 1.2), 2.2); kde(-117, -239, (k) => strazca(k, 1.2), 0.2); for (const [X, Z] of [[-93, -218.6], [-128, -223], [-104, -236]]) kde(X, Z, vatra); yield;
    for (let i = 0; i < 70; i++) { if (i % 10 === 9) yield; const X = -146 + r() * 62, Z = -252 + r() * 48, c = chodnikSveta(X, Z); if (c < 3.8) continue; kde(X, Z, (k) => k.rock(0, -0.3, 0, 0.4 + r() ** 2 * 2.6, { color: '#9c9a98', flat: 1.15 }), r() * 6); }
  },
  *pust_bezmena(kde, r) {
    for (const [X, Z, y] of [[230, -161, 0.4], [243, -157, -0.4], [368, -141, 0.6], [383, -137, -0.5]]) kde(X, Z, (k) => lev(k, 0, 0, 0, 1.15), y + Math.PI); for (const [X, Z] of [[243.6, -182], [257, -183], [361, -183], [350, -174]]) kde(X, Z, (k) => { k.cyl('stone', 0, -0.6, 0, 0.42, 0.34, 2.1, '#b89c80', 8); lampion(k, 0, 2.7, 0, 1.15); k.solid(0, 0, 0.45, 2); }, r() * 6); yield;
    for (const [X, Z, y] of [[239, -176, 1.7], [262, -198, -1.4], [379, -160, -1.8], [342, -188, 2.4]]) kde(X, Z, (k) => vojak(k, 0, -0.35, 0, 0, 1, '#a05c38', 1.1), y); yield;
    for (let i = 0; i < 90; i++) { if (i % 10 === 9) yield; const X = i % 2 ? 224 + r() * 50 : 326 + r() * 62, Z = -216 + r() * 84, c = chodnikSveta(X, Z); if (c < 3.8) continue; kde(X, Z, (k) => k.rock(0, -0.3, 0, 0.4 + r() ** 2 * 3, { mat: 'sandstone', color: '#c4744a', flat: 1.15 }), r() * 6); }
    for (let i = 0; i < 16; i++) { if (i % 5 === 4) yield; const X = i % 2 ? 236 + r() * 30 : 330 + r() * 44, Z = -212 + r() * 34; if (chodnikSveta(X, Z) < 5) continue; kde(X, Z, (k) => (i % 3 ? bambus(k, 0, 0, 0, 5, 0.8) : ceresna(k, 0, 0, 0, 0.85)), 0); }
  },
  *les_mesto(kde, r) {
    kde(-10.4, 106, (k) => { k.box('stone', 0, -0.1, 0, 0.8, 0.5, 0.8, '#b0a89c'); k.box('stone', 0, 0.4, 0, 0.4, 1.7, 0.4, '#c4bcb0'); k.box('stone', 0, 2.1, 0, 0.75, 0.8, 0.6, '#c4bcb0'); k.box('glow', 0, 2.25, 0.29, 0.34, 0.48, 0.04, '#ffb860'); k.at(0, 0, 0, 0, () => k.roofGable(0.95, 0.8, 0.45, 2.9, 'roof', '#c89a80', 0.08)); k.light(0, 2.4, 0.6, '#ffb860', 0.9, false); k.solid(0, 0, 0.6, 3); }, 1.2);
    for (const s of [1, -1]) for (let i = 0; i < 4; i++) kde(-5.5 + s * 5.6, 101 + i * 3.1, (k) => { for (const q of [-1.4, 1.4]) k.cyl('wood', 0, -0.3, q, 0.09, 0.07, 1.3, DREVO, 7); for (const y of [0.4, 0.8]) k.box('wood', 0, y, 0, 0.07, 0.1, 3, '#8a7050', 0.02); }, (r() - 0.5) * 0.12);
    kde(1.6, 112, (k) => { for (let i = 0; i < 5; i++) k.add('wood', new THREE.CylinderGeometry(0.16, 0.18, 1.5, 9).rotateX(Math.PI / 2), (i % 3) * 0.34 - (i > 2 ? -0.17 : 0), 0.16 + (i > 2 ? 0.29 : 0), 0, 0, 0, 0, '#8a6a48'); k.solidBox(0.34, 0, 0.6, 0.8, 0.7); }, 0.4);
  },
  *les_hrad(kde, r, s) {
    // múrik na strane údolia; pásy serpentíny delí skala, cez ktorú sa nedá skrátiť cesta
    const L = s.chodniky[0]; for (let i = 2; i < L.length - 1; i++) { const [ax, az] = L[i - 1], [bx, bz] = L[i], d = Math.hypot(bx - ax, bz - az), nx = (bz - az) / d, nz = -(bx - ax) / d, q = nz > 0 ? 1 : -1, yaw = Math.atan2(bx - ax, bz - az); if (Math.abs(nz) < 0.5) continue; for (let t = 1.2; t < d - 0.6; t += 2.1) { const X = ax + (bx - ax) * t / d + nx * q * 2.35, Z = az + (bz - az) * t / d + nz * q * 2.35; if (chodnikSveta(X, Z) < 2.25) continue; kde(X, Z, (k) => { k.box('stone', 0, -0.9, 0, 0.42, 1.55, 2.14, ['#b8b0a8', '#a8a098', '#c0b8ae'][t * 3 % 3 | 0], (r() - 0.5) * 0.04); k.box('stone', 0, 0.62, 0, 0.55, 0.12, 2.18, '#ccc4ba'); k.solidBox(0, 0, 0.2, 1.05, 0.9); }, yaw); } }
    // vyhliadka v zákrute: lavička a lampáš, pod nimi celé kráľovstvo
    kde(-8.8, -108.4, (k) => { k.box('wood', 0, 0.42, 0, 1.7, 0.08, 0.45, '#8a6844'); for (const q of [0.65, -0.65]) k.box('stone', q, -0.2, 0, 0.22, 0.62, 0.4, '#b0a89e'); }, 0); kde(33.8, -101.2, (k) => { k.cyl('stone', 0, -0.4, 0, 0.3, 0.24, 1.6, '#b8b0a8', 9); k.box('metal', 0, 1.2, 0, 0.3, 0.42, 0.3, '#3a3430'); k.light(0, 1.5, 0, '#ffb060', 1.1, false); }, 0); kde(-9.6, -110.6, (k) => { k.cyl('stone', 0, -0.4, 0, 0.3, 0.24, 1.6, '#b8b0a8', 9); k.box('metal', 0, 1.2, 0, 0.3, 0.42, 0.3, '#3a3430'); k.light(0, 1.5, 0, '#ffb060', 1.1, false); }, 0);
    for (let i = 0; i < 34; i++) { if (i % 12 === 11) yield; const X = -26 + r() * 74, Z = -99 - r() * 15; if (chodnikSveta(X, Z) < 3.6) continue; kde(X, Z, (k) => k.rock(0, -0.2, 0, 0.7 + r() * 1.3, { color: '#a89e98', flat: 1.2 }), r() * 6); }
  },
  *les_baziny(kde, r, s) { dosky(kde, s.chodniky[0], r, 11, 42); for (const [X, Z] of [[74, 66], [70, 78], [84, 70], [79, 85], [92, 74], [88, 92], [100, 80], [64, 74]]) kde(X, Z, (k) => vrba(k, r), r() * 6); for (let i = 0; i < 60; i++) { if (i % 12 === 11) yield; const X = 66 + r() * 36, Z = 62 + r() * 34, c = chodnikSveta(X, Z); if (c < 1.8 || c > 12) continue; kde(X, Z, (k) => { for (let j = 0; j < 5; j++) { const h = 0.8 + r() * 0.8; k.add('flag', new THREE.ConeGeometry(0.03, h, 4), (r() - 0.5) * 0.6, h / 2 - 0.1, (r() - 0.5) * 0.6, (r() - 0.5) * 0.3, 0, (r() - 0.5) * 0.3, '#8a9048'); } }, 0); } },
  *les_pust(kde, r) {
    for (const [X, Z, s, y] of [[157, -36.5, 1.25, 0.7], [181, -39, 0.8, 2.3], [170, -28.6, 0.7, 4.1]]) kde(X, Z, (k) => kostra(k, s), y); for (let i = 0; i < 46; i++) { if (i % 12 === 11) yield; const X = 146 + r() * 44, Z = -62 + r() * 48, c = chodnikSveta(X, Z); if (c < 3.4) continue; kde(X, Z, (k) => k.rock(0, -0.2, 0, 0.35 + r() ** 2 * 2.2, X > 168 ? { mat: 'sandstone', color: PIESKOVEC } : { color: '#c4bca4' }), r() * 6); }
    for (let i = 0; i < 70; i++) { if (i % 12 === 11) yield; const X = 142 + r() * 50, Z = -64 + r() * 52, c = chodnikSveta(X, Z); if (c < 1.8) continue; kde(X, Z, (k) => { for (let j = 0; j < 10; j++) { const q = j * 2.4, h = 0.45 + r() * 0.6; k.add('flag', new THREE.ConeGeometry(0.018, h, 3), Math.sin(q) * 0.16, h * 0.42, Math.cos(q) * 0.16, Math.cos(q) * 0.5, 0, -Math.sin(q) * 0.5, j % 3 ? '#b89c58' : '#a08a4c'); } }, r() * 6); }
  },
  *baziny_pust(kde, r) {
    kde(211, 46, (k) => kostra(k, 0.95), 2.4); for (const [X, Z] of [[195, 58], [212, 60], [201, 42]]) kde(X, Z, (k) => { k.add('wood', new THREE.CylinderGeometry(0.1, 0.36, 4.6, 7).translate(0, 2.3, 0), 0, -0.3, 0, 0.12, 0, 0.1, '#8a7a66'); for (let i = 0; i < 6; i++) { const a = i * 1.9, l = 0.9 + r(); k.add('wood', new THREE.CylinderGeometry(0.02, 0.07, l, 5).translate(0, l / 2, 0), -0.3, 2 + i * 0.36, 0.4, Math.cos(a) * 1.1, 0, -Math.sin(a) * 1.1, '#8a7a66'); } k.solid(0, 0, 0.36, 4); }, r() * 6);
    for (let i = 0; i < 40; i++) { if (i % 12 === 11) yield; const X = 184 + r() * 54, Z = 8 + r() * 74, c = chodnikSveta(X, Z); if (c < 3 || c > 17) continue; kde(X, Z, (k) => k.rock(0, -0.2, 0, 0.35 + r() ** 2 * 1.9, Z < 48 ? { mat: 'sandstone', color: PIESKOVEC } : { color: '#a8a080' }), r() * 6); }
  },
  *mesto_pristav(kde, r) { [[0.4, 256, 1, 0], [-11.6, 263, 2, 1], [-1, 272, 3, 1]].forEach(([X, Z, n, c]) => kde(X, Z, (k) => milnik(k, n, c), Math.PI + 0.2)); for (let i = 0; i < 190; i++) { if (i % 12 === 11) yield; const X = -46 + r() * 84, Z = 250 + r() * 30, c = chodnikSveta(X, Z); if (c < 2 || c > 24) continue; kde(X, Z, (k) => vres(k, r), 0); } for (let i = 0; i < 12; i++) { if (i % 12 === 11) yield; const X = -30 + r() * 52, Z = 253 + r() * 24; if (chodnikSveta(X, Z) < 4) continue; kde(X, Z, (k) => k.rock(0, -0.15, 0, 0.3 + r() * 0.8, { color: '#b8b4aa' }), r() * 6); } },
};
/** [stromov, trsov trávy] na jednej polovici medzikraja. */
const PORAST = { pust_bezmena: [0, 160], mraz_gladiotia: [12, 160], hrad_gladiotia: [20, 420], les_mesto: [34, 520], les_hrad: [16, 260], les_baziny: [16, 520], les_pust: [7, 460], baziny_pust: [0, 220], mesto_pristav: [5, 520] };

/** Postaví polovicu všetkých medzikrajov daného kraja. Vráti stromy a trávu, ktoré si kraj pridá k svojim. */
export function* medzikraj(k, id, H) {
  const stromy = [], trava = [], rot = rotKraja(id), kde = (X, Z, fn, yaw = 0) => { if (komuPatri(X, Z) !== id) return; zoSveta(id, X, Z, B); k.at(B.x, H(B.x, B.z), B.z, yaw - rot, () => fn(k)); };
  for (const s of spojeKraja(id)) {
    if (s === LM) continue; yield* NAPLN[s.id](kde, rng(s.id.length * 71 + 5), s); yield; const r = rng(s.id.length * 131 + id.length * 17), [x0, z0, x1, z1] = oblast(s), [nt, ng] = PORAST[s.id];
    for (let i = 0; i < nt * 14 && stromy.length < 400; i++) { if (i % 100 === 99) yield; const X = x0 + r() * (x1 - x0), Z = z0 + r() * (z1 - z0), c = chodnikSveta(X, Z), f = odKraja(id, X, Z), v = 0.75 + r() * 0.9, q = r(); if (i % 14 && c > 16) continue; if (f < 1.5 || c < 5 || c > 26 || komuPatri(X, Z) !== id || zaKrajom(id, X, Z) > -0.4) continue; zoSveta(id, X, Z, B); if (stromy.some((t) => Math.hypot(t[0] - B.x, t[2] - B.z) < 4)) continue; stromy.push([B.x, H(B.x, B.z), B.z, v, q]); if (c < s.sirka + 2.5) k.at(B.x, H(B.x, B.z), B.z, 0, () => k.solid(0, 0, 0.42, 6)); }
    yield; for (let i = 0; i < ng * 5 && trava.length < ng * 3; i++) { if (i % 300 === 299) yield; const X = x0 + r() * (x1 - x0), Z = z0 + r() * (z1 - z0), c = chodnikSveta(X, Z), v = r(); if (c < 1.9 || c > 19 || odKraja(id, X, Z) < 0.5 || komuPatri(X, Z) !== id) continue; zoSveta(id, X, Z, B); trava.push([B.x, H(B.x, B.z), B.z, 0.6 + v * 0.7, 0]); }
  }
  return { stromy, trava };
}
