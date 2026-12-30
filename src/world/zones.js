import { rad } from './rad.js';
import { svadba, ticho } from './finale.js';
import * as THREE from 'three';
import { komnata } from './komnata.js';
import { hviezdy, kaplnka, vyhna } from './taje.js';
import { pyramida } from './pyramida.js';
import { pust } from './pust.js';
import { gladiotia } from './gladiotia.js';
import { bezmena } from './bezmena.js';
import { tunel } from './tunel.js';
import { jaskyna, ostrov } from './ostrov.js';
import { chodba } from './chodba.js';
import { arena, pristav } from './pristav.js';
import { nadvorie } from './nadvorie.js';
import { Kit, grass, liquid, litter, material, mountains, naraz, stromy, teren, terrain, trava, trees } from './kit.js';
import { prvySneh, volnyPriechod, vPriechode, vozik } from './medzikraj.js';
import { LES, ROZSAH, mimo, podSuseda, vyskaKraja, zaHradbami } from './krajina.js';
import { medzikraj, smieRast } from './medzikraje.js';
import { povrch } from './povrch.js';
import { LM, chodnikLM, priechodKraja } from './svet.js';
import { castleWings, gardenPath } from './castle.js';
import { CollisionMap } from './CollisionMap.js';
import { homeAt } from './home.js';
import { roots, stones } from './teren.js';
import { bare, mlyn, pivnica } from './mlyn.js';
import { mimoDomov, srovnaj, stanDnu } from './pribytky.js';
import { HRBOL, ROVINA, hrbol, hrbolTrava, hrbolVonku } from './hrbol.js';
import { buildFarm } from './farm.js';
import { chambers, ironThrone } from './chambers.js';
import { onFarm, pathDist, points, streetDist } from './paths.js';
import { life } from '../data/index.js';
import { GLADES, LES_PATHS, RIM, WILD_PATHS, WITCH_PATH, rimAt } from './forest.js';

import { baziny, mraz } from './wilds.js';
import { gateOfDoom, priepast } from './priepast.js';
import { TAU, clamp, fbm, lerp, noise, rng, smooth } from '../core/math.js';

/** Kde v danom kraji zastavujú kupci s vozom; miesto musí ostať voľné. */
const stops = (id) => Object.values(life.traders).flatMap((t) => t.spots ?? []).filter((q) => q[0] === id).flatMap(([, x, z]) => [[x, z], [x + 2, z], [x - 2, z], [x, z + 2], [x, z - 2]]);

/** Hradná silueta na skale, viditeľná z mesta a z lesa. */
function farCastle(k, x, y, z, yaw, s = 1) {
  k.at(x, y, z, yaw, () => {
    const g = new THREE.CylinderGeometry(34 * s, 92 * s, 74 * s, 64, 22), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), c = p.getZ(i), t = b / (74 * s) + 0.5, q = 0.72 + fbm(a * 0.05 / s + 60, c * 0.05 / s + b * 0.02 / s + 60, 5) * 0.62; if (t < 0.995) p.setXYZ(i, a * q, b + (noise(a * 0.09 + 40, c * 0.09 + 40) - 0.5) * 7 * s, c * q); }
    g.computeVertexNormals(); k.add('rock', g, 0, -37 * s, 0, 0, 0, 0, '#d8c8c0');
    const t = (a, b, r, h, o) => k.tower(a * s, b * s, r * s, h * s, { solid: false, y: -8 * s, seg: 12, ...o }), w = (a, b, c, d, h) => k.wall(a * s, b * s, c * s, d * s, h * s, 2 * s, { solid: false, crenel: s < 1.2 });
    for (const [a, b] of [[-28, 14], [28, 14], [-30, -14], [30, -14], [-10, 26], [10, 26]]) t(a, b, 3.6, 17); w(-28, 14, -10, 26, 12); w(28, 14, 10, 26, 12); w(-10, 26, 10, 26, 12); w(-28, 14, -30, -14, 12); w(28, 14, 30, -14, 12);
    k.box('stone', 0, -8 * s, -4 * s, 32 * s, 32 * s, 22 * s, '#e0d6d0'); k.at(0, 0, -4 * s, Math.PI / 2, () => k.roofGable(22 * s, 32 * s, 11 * s, 24 * s, 'slate', '#ffffff', 0.8)); for (const [a, b, r, h] of [[-16, 7, 4, 34], [16, 7, 4, 38], [0, -14, 6.2, 54], [-14, -15, 4, 42], [14, -15, 3.6, 32], [7, 9, 2.4, 29]]) t(a, b, r, h, { cone: 1.7 });
    for (let i = 0; i < 26; i++) k.box('glow', (-14 + (i % 9) * 3.5) * s, (5 + Math.floor(i / 9) * 6) * s, 7.1 * s, 0.7 * s, 1.9 * s, 0.2, '#ffa850');
  });
}

function* mesto(def) {
  const map = new CollisionMap({ bounds: { x: 60, z: 64, spoj: priechodKraja('mesto') }, height: vyskaKraja('mesto') }), k = new Kit(map, 11), r = rng(77), W = Math.PI / 2; yield;
  const H = vyskaKraja('mesto'), smie = smieRast('mesto'); yield;
  const ground = yield* teren({ size: ROZSAH.mesto, seg: 100, von: mimo('mesto'), layers: ['grass', 'cobble', 'dirt', 'rock'], height: podSuseda('mesto', H), ...povrch('mesto', { trava: 0, cesta: 2, skala: 3 }, (x, z) => { const inTown = Math.abs(x) < 62 && Math.abs(z) < 66, d = streetDist(x, z) + (fbm(x * 0.4 + 50, z * 0.4 + 50, 2) - 0.5) * 1.6; const c = inTown ? smooth(0.6, -0.5, d) : Math.abs(x) < 4 ? 0.8 : 0, dirt = inTown ? smooth(5, 0, d) * 0.7 + fbm(x * 0.12 + 9, z * 0.12 + 9, 3) * 0.35 + (onFarm(x, z) ? 0.3 : 0) : 0.1; return [Math.max(0, 1 - c - dirt), c, Math.min(dirt, 1 - c), 0]; }) }); yield;
  // hlavná ulica
  const tints = ['#ffffff', '#f4e4c8', '#e8d4c0', '#f8ecd8', '#dcd4c8'], roofs = ['#ffffff', '#e8c8b8', '#d8b8a8', '#ffe0cc'], pick = (a) => a[Math.floor(r() * a.length)]; yield;
  const house = (x, z, yaw, w = 7.6, d = 7.4, o = {}) => !homeAt(def, x, z) && k.at(x, 0, z, yaw + (r() - 0.5) * 0.06, () => k.house(w, d, { tint: pick(tints), roof: pick(roofs), floors: r() < 0.3 ? 3 : 2, ...o })); yield;
  for (const z of [26, 35.2, 44.4]) { house(-9.4, z, W, 8.2); house(9.4, z, -W, 8.2); } for (const z of [-19.5, -28.8]) { house(-9.6, z, W, 8.2); house(9.6, z, -W, 8.2); }
  for (const [x, z, y] of [[-20, 13, Math.PI], [20.5, 13, Math.PI], [-20, -5.5, 0], [20.5, -5.5, 0], [-32, -6, 0], [-31, 14.5, Math.PI]]) house(x, z, y); yield;
  for (const [x, z, y] of [[-35, 24, W], [-35, 33.5, W], [36, 24, -W], [36, 33.5, -W], [36, -20, -W], [36, -30, -W], [-14, 55, Math.PI], [14, 55, Math.PI], [-36, 52, Math.PI], [36, 53, Math.PI], [51, 26, -W], [51, 34.5, -W], [-52, 27, W], [-52, 36, W], [52, -22, -W], [52, -31, -W], [-16, -56, 0], [16, -56, 0], [32, -54, 0], [-34, -55, 0]]) house(x, z, y); yield;
  // kováčňa, sýpka, kostol
  k.box('stone', -41.5, 0, 0.6, 1.8, 1.1, 1.5, '#a09488'); k.box('glow', -41.5, 1.05, 0.6, 1.3, 0.12, 1.0, '#ff6a20'); k.light(-41.5, 1.25, 0.6, '#ff7a30', 1.4); k.solidBox(-41.5, 0.6, 0.95, 0.8, 1.2); k.cyl('wood', -39.2, 0, 3.4, 0.35, 0.32, 0.6, '#7a5a3a', 10); k.box('metal', -39.2, 0.6, 3.4, 0.75, 0.28, 0.3, '#5a5c62'); k.solid(-39.2, 3.4, 0.4, 1); yield;
  for (const [x, z] of [[50, -6], [50.8, -5], [50, 15], [49.2, 15.8], [38, 14]]) k.crate(x, z, 0.9 + r() * 0.3, 0, r()); yield;
  // kostol stojí medzi domami, do ktorých sa dá vojsť (zones.json)
  // námestie
  k.cyl('stone', 0, 0, 4, 1.5, 1.45, 0.9, '#e0d8d0', 18); k.cyl('metal', 0, 0.8, 4, 1.15, 1.15, 0.12, '#1a2a34', 18); for (const s of [1, -1]) k.box('wood', s * 1.25, 0.8, 4, 0.18, 2.1, 0.18, '#6a4c32'); k.at(0, 0, 4, W, () => k.roofGable(2.2, 3.0, 0.9, 2.9, 'roof', '#ffffff', 0.2)); k.solid(0, 4, 1.6, 3); yield;
  k.at(9.6, 0, 11.6, -2.5, () => { k.box('wood', 0, 0.8, 0, 2.6, 0.09, 1, '#8a6844'); for (const a of [1, -1]) for (const b of [1, -1]) k.box('wood', a * 1.15, 0, b * 0.38, 0.1, 0.8, 0.1, '#7a5a3a'); for (let i = 0; i < 14; i++) k.add('flag', new THREE.SphereGeometry(0.14, 10, 7).scale(1.35, 0.72, 0.9), -1 + (i % 7) * 0.33, 0.97 + (i > 9 ? 0.1 : 0), i < 7 ? -0.2 : 0.18, 0, r() * 0.6, 0, pick(['#c8853a', '#dca050', '#b06a2a'])); k.solidBox(0, 0, 1.3, 0.5, 1); }); yield;
  k.at(-7.5, 0, -11.2, 0.5, () => { k.box('wood', 0, 0, 0, 0.16, 2.4, 0.16, '#6a4c30'); k.box('wood', 0, 2.4, 0, 1.3, 0.9, 0.9, '#9a7a50'); k.roofGable(1.1, 1.5, 0.5, 3.3, 'roof', '#ffffff', 0.12); for (const x of [-0.35, 0, 0.35]) k.cyl('metal', x, 2.75, 0.42, 0.1, 0.1, 0.06, '#1a1614', 10); k.solid(0, 0, 0.3, 3); }); yield;
  k.stall(-11.5, 8.5, 1.2, '#8a2a22'); k.stall(13, 6.5, -1.5, '#2a4a7a'); k.stall(-12, -1, 1.8, '#4a6a2a'); k.stall(11.5, -4.5, -1.0, '#8a5a1c'); yield;
  for (const [x, z] of [[-14, 11], [-14.6, 10.2], [15, 10], [14, -7.6], [-4.4, 21], [4.6, 40.5], [-22, 20.6], [27.4, 38], [-15, -3.4], [32, 7.8], [-34, 7.8], [-27.5, 27]]) k.barrel(x, z); for (const [x, z] of [[14.8, 11], [-5, 30], [28, 18], [-28, -14], [22, -24], [5, -34]]) k.crate(x, z, 0.8, 0, r()); yield;
  k.at(6, 0, 17.5, 0.6, () => { k.box('wood', 0, 0.62, 0, 1.4, 0.1, 2.6, '#8a6844'); for (const s of [1, -1]) { k.box('wood', s * 0.72, 0.7, 0, 0.07, 0.45, 2.6, '#7a5a3a'); k.add('wood', new THREE.TorusGeometry(0.5, 0.06, 6, 18), s * 0.85, 0.52, 0.2, 0, W, 0, '#6a4c30'); for (let i = 0; i < 4; i++) k.add('wood', new THREE.BoxGeometry(0.05, 0.96, 0.05), s * 0.85, 0.52, 0.2, i * 0.785, 0, 0, '#6a4c30'); } for (let i = 0; i < 9; i++) k.add('flag', new THREE.SphereGeometry(0.3, 8, 6), (r() - 0.5) * 0.8, 0.9 + r() * 0.2, (r() - 0.5) * 2, 0, 0, 0, '#a08a5a'); k.solidBox(0, 0, 0.9, 1.3, 1.2); }); yield;
  for (const [x, z] of [[-4.9, 18], [4.9, 30.5], [-4.9, 40], [4.9, -14], [-4.9, -24], [15, 3], [-15, 4.6], [30, 0.2], [-27, 8], [36, 9], [-22, -14], [27.8, -14]]) { k.box('wood', x, 0, z, 0.14, 2.9, 0.14, '#5a4230'); k.torch(x, 3.0, z); k.solid(x, z, 0.15, 3); }
  buildFarm(k); yield;
  // drevo a vypínacie rámy na kožky pri domčeku poľovníka
  for (let i = 0; i < 12; i++) k.add('wood', new THREE.CylinderGeometry(0.14, 0.15, 1.3, 9).rotateX(Math.PI / 2), 51 + (i % 5) * 0.31 + (i > 4 ? 0.15 : 0) + (i > 8 ? 0.15 : 0), 0.15 + (i > 8 ? 2 : i > 4 ? 1 : 0) * 0.27, 56.9, 0, 0, 0, i % 2 ? '#8a6844' : '#7a5a3a'); k.solidBox(51.7, 56.9, 0.85, 0.7, 0.9); yield;
  for (const z of [45.6]) k.at(53.4, 0, z, 0.2, () => { for (const s of [1, -1]) k.box('wood', s * 0.8, 0, 0, 0.09, 1.9, 0.09, '#6a4c30'); for (const y of [0.35, 1.75]) k.box('wood', 0, y, 0, 1.75, 0.08, 0.08, '#6a4c30'); k.add('flag', new THREE.CircleGeometry(0.58, 9).scale(1.05, 1.12, 1), 0, 1.05, 0.02, 0, 0, 0.3, '#a8743c'); k.add('flag', new THREE.CircleGeometry(0.58, 9).scale(1.05, 1.12, 1).rotateY(Math.PI), 0, 1.05, -0.02, 0, 0, 0.3, '#d8c09a'); k.solidBox(0, 0, 0.9, 0.12, 1.8); }); yield;
  // hradby
  for (const s of [1, -1]) { k.wall(s * 62, -66, s * 62, 66, 8); k.wall(s * 7, 66, s * 62, 66, 8); k.wall(s * 7, -66, s * 62, -66, 8); for (const t of [1, -1]) k.tower(s * 62, t * 66, 3.6, 12); k.tower(s * 62, 0, 3, 11); } k.gate(0, 66, Math.PI, { zastavy: false }); k.gate(0, -66, 0, { zastavy: false }); for (const s of [1, -1]) k.banner(s * 24, 7.4, -65, 0); yield;
  const list = []; for (let i = 0; i < 260; i++) { const a = r() * TAU, d = 84 + r() * 90, x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.abs(x) < 6 || (Math.abs(x) < 68 && Math.abs(z) < 72) || !smie(x, z)) continue; list.push([x, H(x, z), z, 0.8 + r() * 0.9, r()]); } for (const [x, z] of [[-41.4, 43], [-40.9, 56], [58.4, 43.4], [44, 57], [56, -46], [-55, -47], [-54, -55], [45, -47]]) { list.push([x, 0, z, 0.75 + r() * 0.3, r()]); k.solid(x, z, 0.4, 4); }
  const gr = []; let kolo = 0; yield; while (gr.length < 2600) { if (++kolo % 500 === 0) yield; const x = (r() - 0.5) * 122, z = (r() - 0.5) * 130; if (streetDist(x, z) > 1.4 && !homeAt(def, x, z, 0.3) && !(def.veza && Math.hypot(x - def.veza.pos[0], z - def.veza.pos[1]) < 4.2) && !(onFarm(x, z) && (x > -50.6 || z > 51.6))) gr.push([x, 0, z, 0.6 + r() * 0.6]); }
  { const M = yield* medzikraj(k, 'mesto', H); list.push(...M.stromy); gr.push(...M.trava); }
  return { map, kit: k, meshes: [ground, yield* stromy(list), yield* trava(gr)] };
}

/** Krivý dom bosorky Fatamorgany: špicatá strecha ako klobúk, kotol, elixíry a prilby vojakov, čo nedošli. */
function witchHouse(k, W, H) {
  const [hx, hz, yaw] = W.house, Y = yaw * Math.PI / 180, at = (x, z, fn, r = 0) => k.at(x, H(x, z), z, r, fn), TAU2 = Math.PI * 2;
  k.at(hx, H(hx, hz), hz, Y, () => {
    // vežička s ohnutou špicou
    k.cyl('stone', -4, -0.4, -0.7, 1.35, 1.25, 6.2, '#b8a8a4', 14); k.solid(-4, -0.7, 1.4, 6); for (let i = 0; i < 7; i++) k.add('roof', new THREE.CylinderGeometry(Math.max(0.03, 1.45 - i * 0.235), 1.72 - i * 0.235, 0.78, 14), -4 - i * i * 0.028, 6.1 + i * 0.68, -0.7 + i * i * 0.012, 0, 0, i * 0.055, '#6a5494'); k.add('glow', new THREE.OctahedronGeometry(0.2), -5.45, 11, -0.2, 0, 0, 0, '#a0ff70');
    k.window(-4, 2.2, 0.58, 0, true, 0.75); k.window(-4, 4.4, 0.58, 0, true, 0.6); k.light(1.26, 2.5, 3.9, '#d8ff9a', 0.35, false); k.light(-4, 5, 1, '#c08aff', 1.2, false);
    // sušené bylinky a fľaše pri dverách
    for (let i = 0; i < 7; i++) { const x = -2.4 + i * 0.5; if (Math.abs(x - 1.26) < 0.95) continue; k.box('wood', x, 1.95, 3.42, 0.03, 0.22, 0.03, '#5a4a30'); k.add('flag', new THREE.ConeGeometry(0.11, 0.4, 7), x, 1.8, 3.42, Math.PI, 0, 0, ['#6a8a3a', '#8a5a9a', '#b08a3a'][i % 3]); }
    k.box('wood', 3, 0, 3.8, 0.9, 0.75, 0.42, '#7a5636'); for (let i = 0; i < 4; i++) { const c = ['#7dff5a', '#ff5a9a', '#5ac8ff', '#ffc84a'][i], x = 2.69 + i * 0.21; k.cyl('glow', x, 0.75, 3.8, 0.07, 0.07, 0.16, c, 9); k.cyl('metal', x, 0.91, 3.8, 0.025, 0.03, 0.09, '#8a9a90', 7); k.cyl('wood', x, 1.0, 3.8, 0.03, 0.026, 0.05, '#8a6a48', 7); }
    k.add('wood', new THREE.CylinderGeometry(0.03, 0.03, 1.9, 7), -0.45, 0.95, 3.48, 0.16, 0, 0.1, '#7a5634'); k.add('flag', new THREE.ConeGeometry(0.2, 0.6, 9), -0.55, 0.28, 3.65, 0.16, 0, 0.1, '#b08a48');
  });
  // bublajúci kotol
  at(25.6, 76.6, () => { for (let i = 0; i < 8; i++) k.rock(Math.sin(i * 0.785) * 0.95, 0.05, Math.cos(i * 0.785) * 0.95, 0.2, { solid: false, color: '#9a928c' }); k.cyl('metal', 0, 0.22, 0, 0.42, 0.72, 0.42, '#34302e', 18); k.cyl('metal', 0, 0.62, 0, 0.72, 0.62, 0.36, '#34302e', 18); k.add('metal', new THREE.TorusGeometry(0.64, 0.06, 8, 26), 0, 0.99, 0, Math.PI / 2, 0, 0, '#4a4542'); k.add('glow', new THREE.CircleGeometry(0.58, 22), 0, 0.95, 0, -Math.PI / 2, 0, 0, '#8aff4a', { vary: 0 }); for (let i = 0; i < 5; i++) k.add('glow', new THREE.SphereGeometry(0.06 + (i % 3) * 0.035, 9, 7), Math.sin(i * 2.4) * 0.3, 0.98, Math.cos(i * 2.4) * 0.3, 0, 0, 0, '#c8ff8a'); k.light(0, 1.3, 0, '#8aff4a', 1.1, false); k.solid(0, 0, 0.8, 1.2); });
  // prilby vojakov na koloch a varovné tabule
  for (const [x, z, s] of [[9.4, 78.6, 1], [13.2, 87.2, 0], [28.5, 84.2, 1], [35.2, 78.8, 0], [33.4, 61.6, 1], [16.2, 62.2, 0], [10.4, 70.8, 1]]) at(x, z, () => { k.add('wood', new THREE.CylinderGeometry(0.05, 0.07, 2, 7), 0, 0.9, 0, 0.06, 0, 0.08, '#6a4c34'); k.solid(0, 0, 0.12, 2); if (s) { k.add('metal', new THREE.SphereGeometry(0.2, 14, 9, 0, TAU2, 0, 1.75), 0.08, 1.95, 0.06, 0.2, 0, 0.18, '#9aa2ae'); k.box('metal', 0.08, 1.82, 0.25, 0.05, 0.2, 0.03, '#7a828e'); } else { k.box('wood', 0.06, 1.3, 0.1, 1.05, 0.55, 0.06, '#9a7448', 0.1); for (const q of [0.7, -0.7]) k.add('flag', new THREE.BoxGeometry(0.62, 0.09, 0.02), 0.07, 1.57, 0.145, 0, 0.1, q, '#b02a2a'); } }, x);
  // záhon obrovských húb
  for (const [x, z, s, c] of [[33.6, 74.4, 1.5, '#c0304a'], [34.8, 73, 0.9, '#c0304a'], [24.2, 64.4, 1.2, '#8a4ac0'], [32.6, 64.2, 1.7, '#c0304a'], [34, 66.2, 0.8, '#8a4ac0']]) at(x, z, () => { k.cyl('plaster', 0, -0.1, 0, 0.17 * s, 0.12 * s, 1.0 * s, '#e8dcc8', 10); k.add('flag', new THREE.SphereGeometry(0.55 * s, 18, 9, 0, TAU2, 0, 1.6).scale(1, 0.75, 1), 0, 0.82 * s, 0, 0, 0, 0, c); for (let i = 0; i < 7; i++) { const a = i * 2.4, q = 0.16 + (i % 3) * 0.13; k.add('plaster', new THREE.SphereGeometry(0.06 * s, 7, 5), Math.sin(a) * q * s, (0.82 + Math.sqrt(Math.max(0, 0.302 - q * q)) * 0.75) * s, Math.cos(a) * q * s, 0, 0, 0, '#fff4e0'); } k.solid(0, 0, 0.25 * s, 1.2 * s); });
}
function* les(def) {
  const W = def.witch, [AX, AZ] = W.arena, pw = (x, z) => pathDist(x, z, WITCH_PATH), clear = (x, z, r = 13.5) => Math.hypot(x - AX - 2, z - AZ + 2) < r || pw(x, z) < 3.4 || W.traps.some((t) => Math.hypot(x - t[1], z - t[2]) < (t[0] === 'klada' ? 4.6 : 2.6));
  const [LX, LZ] = LES.jazero, [MX, MZ] = LES.hora, r = rng(5), HR = LM.hranica;
  const pd = (x, z) => pathDist(x, z, LES_PATHS), wd = (x, z) => pathDist(x, z, WILD_PATHS), glade = (x, z, e = 0) => Object.values(GLADES).some(([a, b, q]) => Math.hypot(x - a, z - b) < q + e);
  const H = srovnaj(def, vyskaKraja('les')), smie = smieRast('les');
  const map = new CollisionMap({ bounds: { r: RIM, rim: rimAt, spoj: priechodKraja('les') }, height: H }), k = new Kit(map, 5); map.add({ x: LX, z: LZ, r: 24.6, h: 0.1, voda: true }); map.hladina = (x, z) => (Math.hypot(x - LX, z - LZ) < 27 ? -0.95 : -99);
  const snow = (x, z) => { const n = fbm(x * 0.15 + 5, z * 0.15 + 5, 3), h = smooth(62, 48, Math.hypot(x - MX, z - MZ)); return Math.max(h ? smooth(4.5, 10, H(x, z) + (n - 0.5) * 6) * h : 0, x < -78 ? prvySneh(x, n, z) : 0); };
  const ground = yield* teren({ size: ROZSAH.les, seg: 298, von: mimo('les'), layers: ['grass', 'trail', 'rock', 'snow'], height: podSuseda('les', H), ...povrch('les', { trava: 0, cesta: 1, skala: 2 }, (x, z, ny) => { const s = snow(x, z), p = smooth(2.6, 1.0, Math.min(pd(x, z), x < -80 ? chodnikLM(x, z) : 99) + (fbm(x * 0.5 + 50, z * 0.5 + 50, 2) - 0.5) * 1.8) * (1 - s * 0.8), c = smooth(12, 7, Math.hypot(x + 22, z - 56)) * 0.7, sh = Math.max(smooth(29, 25, Math.hypot(x - LX, z - LZ)), smooth(2.4, 0.9, Math.min(pw(x, z), wd(x, z)) + (fbm(x * 0.5 + 50, z * 0.5 + 50, 2) - 0.5) * 1.6), smooth(9, 5, Math.hypot(x - AX, z - AZ)) * 0.75), rk = smooth(0.9, 0.76, ny), d = Math.max(p, c, sh) * (1 - rk); return [Math.max(0, 1 - s - d - rk), d * (1 - s * 0.6), rk * (1 - s * 0.6), s]; }) });
  const { mlyn: _, ...groups } = def.groups, avoid = [...points({ ...def, groups, npcs: def.npcs.filter((n) => !n.wild), props: def.props.filter((p) => !p.wild) }), ...stops('les')], list = [], cols = [];
  for (let i = 0; i < 2600 && list.length < 520; i++) { if (i % 60 === 59) yield; const a = r() * TAU, d = Math.sqrt(r()) * 138, x = Math.cos(a) * d, z = Math.sin(a) * d; if (pd(x, z) < 3.6 || Math.hypot(x + 22, z - 56) < 15 || Math.hypot(x - LX, z - LZ) < 28.5 || Math.hypot(x - MX, z - MZ) < 21 || avoid.some((p) => Math.hypot(p[0] - x, p[1] - z) < 4.5) || list.some((t) => Math.hypot(t[0] - x, t[2] - z) < 3.1)) continue; const s = snow(x, z); list.push([x, H(x, z), z, 0.85 + r() * 0.95, r(), s]); if (d < 101) cols.push([x, z]); } yield;
  const open = (l, i) => l.filter((t) => !clear(t[0], t[i]) && !bare(t[0], t[i])); cols.splice(0, cols.length, ...open(cols, 1)); list.splice(0, list.length, ...open(list, 2)); cols.forEach(([x, z]) => map.add({ x, z, r: 0.42, h: 6 }));
  // výbežky: vlastný generátor, aby sa starý les nepohol. Stromy pri nových chodníkoch a na čistinkách zmiznú, ostatné dostanú kmeň, do ktorého sa dá naraziť.
  const r2 = rng(23), far = [], wild = (x, z) => !smie(x, z) || wd(x, z) < 3.4 || glade(x, z) || bare(x, z) || (x < -80 && (x < HR + 1.2 || !volnyPriechod(x, z))); { const keep = list.filter((t) => !wild(t[0], t[2])); list.splice(0, list.length, ...keep); for (const [x, , z] of keep) { const d = Math.hypot(x, z); if (d >= 101 && (d < rimAt(x, z) + 2 || vPriechode(x, z))) map.add({ x, z, r: 0.42, h: 6 }); } }
  for (let i = 0; i < 9000 && far.length < 430; i++) { if (i % 60 === 59) yield; const a = r2() * TAU, d = Math.sqrt(r2()) * 210, x = Math.cos(a) * d, z = Math.sin(a) * d, e = rimAt(x, z), inn = d < e + 2, s = r2(), t = r2(); if (d < 104 || e < RIM + 6 || d > e + 38 || wild(x, z) || list.some((q) => Math.hypot(q[0] - x, q[2] - z) < 4.2) || far.some((q) => Math.hypot(q[0] - x, q[2] - z) < (inn ? 4.6 : 6)) || avoid.some((p) => Math.hypot(p[0] - x, p[1] - z) < 4.5)) continue; far.push([x, H(x, z), z, 0.85 + s * 1.0, t, snow(x, z)]); if (inn || vPriechode(x, z)) map.add({ x, z, r: 0.42, h: 6 }); } yield;
  litter(k, list.filter((t) => Math.hypot(t[0], t[2]) < 108), H, (x, z) => pd(x, z) > 3 && !avoid.some((p) => Math.hypot(p[0] - x, p[1] - z) < 4)); yield;
  const place = (x, z, fn) => k.at(x, H(x, z), z, 0, fn), put = (x, z, s, o) => place(x, z, () => k.rock(0, s * 0.1, 0, s, o));
  for (let i = 0; i < 70; i++) { const a = r() * TAU, d = 20 + r() * 78, x = Math.cos(a) * d, z = Math.sin(a) * d; if (pd(x, z) < 4 || Math.hypot(x - LX, z - LZ) < 25 || Math.hypot(x + 22, z - 56) < 14 || Math.hypot(x - MX, z - MZ) < 20 || avoid.some((p) => Math.hypot(p[0] - x, p[1] - z) < 4)) continue; const big = 0.5 + r() * 1.3; if (!clear(x, z) && !bare(x, z) && (x > -85 || volnyPriechod(x, z, 4))) put(x, z, big, { color: snow(x, z) > 0.4 ? '#f0f4ff' : '#c8d0b8' }); if (i % 6 === 5) yield; }
  for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU; if (Math.abs(a - 0.75) < 0.38) continue; put(MX + Math.cos(a) * 21.5, MZ + Math.sin(a) * 21.5, 2 + r() * 1.7, { color: '#dfe8f4', flat: 1.3 }); }
  for (let i = 0; i < 9; i++) { const a = i * 0.7 + 2.4, R = 16.5; place(MX + Math.cos(a) * R, MZ + Math.sin(a) * R, () => { const h = 3 + r() * 3; k.add('snow', new THREE.ConeGeometry(0.7, h, 6), 0, h / 2 - 0.3, 0, 0.12, r() * 6, 0.1, '#8ec8ec'); k.add('snow', new THREE.ConeGeometry(0.4, h * 0.6, 6), 0.6, h * 0.3 - 0.2, 0.3, 0, 0, -0.35, '#a8dcf8'); k.solid(0, 0, 0.7, h); }); }
  yield; // obria sieň: trojkamene
  for (const a of [3.4, 4.2, 5.0]) place(MX + Math.cos(a) * 13, MZ + Math.sin(a) * 13, () => k.at(0, 0, 0, -a, () => { for (const s of [1, -1]) { k.box('rock', 0, -0.5, s * 1.7, 1.2, 5.5, 1.1, '#c8d0dc'); k.solidBox(0, s * 1.7, 0.7, 0.65, 5); } k.box('rock', 0, 5, 0, 1.5, 1, 5.2, '#dce4f0'); }));
  yield; // osada
  let ti = 0; const tent = (x, z, yaw, c) => place(x, z, () => k.at(0, 0, 0, yaw, () => { stanDnu(k, 2.3, 3.2, c, ti++); for (let i = 0; i < 5; i++) k.add('wood', new THREE.CylinderGeometry(0.035, 0.035, 1.1, 5), Math.sin(i * 1.26) * 0.18, 3.35, Math.cos(i * 1.26) * 0.18, Math.cos(i * 1.26) * 0.35, 0, -Math.sin(i * 1.26) * 0.35, '#6a4c30'); }));
  tent(-32, 48, 0.9, '#a8906a'); tent(-34, 63, 1.6, '#8a7a5a'); tent(-25, 68, 2.8, '#9a8460'); tent(-13, 50, -1.2, '#94845e'); tent(-11, 66, -2.4, '#a08a64'); tent(-20, 43.5, 0.1, '#8c7a58');
  place(-22, 56, () => { for (let i = 0; i < 9; i++) k.add('rock', new THREE.IcosahedronGeometry(0.28, 1), Math.sin(i * 0.7) * 0.95, 0.08, Math.cos(i * 0.7) * 0.95, i, i, 0, '#a09890'); for (let i = 0; i < 5; i++) k.add('wood', new THREE.CylinderGeometry(0.08, 0.1, 1.3, 7), 0, 0.28, 0, 1.15, i * 1.25, 0, '#5a3a24'); k.light(0, 0.55, 0, '#ff8a3a', 2.4); k.solid(0, 0, 0.9, 0.6); for (const a of [0.7, 2.6, 4.4]) k.at(Math.sin(a) * 3, 0, Math.cos(a) * 3, a, () => { k.add('wood', new THREE.CylinderGeometry(0.24, 0.24, 2.2, 9), 0, 0.22, 0, 0, 0, Math.PI / 2, '#8a6a48'); }); });
  for (let i = 0; i < 40; i++) { const a = 1.0 + (i / 40) * 4.4, x = -22 + Math.sin(a + 1.3) * 16.5, z = 56 + Math.cos(a + 1.3) * 16.5; if (pd(x, z) < 3.2) continue; place(x, z, () => { k.cyl('wood', 0, -0.5, 0, 0.2, 0.17, 2.9 + r() * 0.4, '#7a5c40', 7); k.add('wood', new THREE.ConeGeometry(0.17, 0.5, 7), 0, 2.95, 0, 0, 0, 0, '#a08058'); k.solid(0, 0, 0.35, 3); }); }
  for (const [x, z] of [[-28, 60], [-16, 52.5]]) place(x, z, () => { k.box('wood', 0, 0, 0, 0.12, 4.4, 0.12, '#6a4c30'); k.banner(0, 4.2, 0.12, 0, '#3a5a2a'); k.solid(0, 0, 0.2, 4); }); place(-17, 62, () => { k.crate(0, 0, 0.8); k.crate(0.95, 0.2, 0.7); k.barrel(-0.9, 0.1); });
  yield; // svietiace huby
  const caps = ['#50e0c0', '#60b0ff', '#a080ff']; for (let i = 0; i < 90; i++) { const a = r() * TAU, d = r() * 92, x = Math.cos(a) * d, z = Math.sin(a) * d, q = pd(x, z); if (q < 2 || q > 9 || snow(x, z) > 0.1 || Math.hypot(x - LX, z - LZ) < 26) continue; place(x, z, () => { for (let j = 0; j < 3; j++) { const s = 0.5 + r() * 0.8, ox = (r() - 0.5) * 0.6, oz = (r() - 0.5) * 0.6; k.cyl('flag', ox, -0.05, oz, 0.03 * s, 0.022 * s, 0.24 * s, '#d8d0c0', 6); k.add('glow', new THREE.SphereGeometry(0.1 * s, 9, 5, 0, TAU, 0, 1.7), ox, 0.18 * s, oz, 0, 0, 0, caps[i % 3]); } }); if (i % 15 === 14) yield; }
  witchHouse(k, W, H); yield; mlyn(k, H); yield; hrbolVonku(k, H); yield; vozik(k, H); yield;
  for (let i = 0; i < 46; i++) { const a = r2() * TAU, d = 104 + r2() * 62, x = Math.cos(a) * d, z = Math.sin(a) * d, b = 0.5 + r2() * 1.2; if (d > rimAt(x, z) - 3 || wild(x, z) || wd(x, z) < 4.5 || glade(x, z, 2) || avoid.some((p) => Math.hypot(p[0] - x, p[1] - z) < 4)) continue; put(x, z, b, { color: '#c8d0b8' }); if (i % 6 === 5) yield; }
  // Mustangova pláň: napájadlo, vysoká tráva a padnuté kmene; poľovníkova čistinka má posed a ohnisko
  { const [mx, mz] = GLADES.mustang, [hx, hz] = GLADES.polovnik, [jx, jz] = GLADES.jelene, log = (x, z, yaw, l = 3.4) => place(x, z, () => k.at(0, 0, 0, yaw, () => { k.add('wood', new THREE.CylinderGeometry(0.3, 0.36, l, 11).rotateZ(Math.PI / 2), 0, 0.24, 0, 0, 0, 0, '#7a6248'); for (const s of [1, -1]) k.add('wood', new THREE.CircleGeometry(0.3, 14).rotateY(s * Math.PI / 2), s * (l / 2 + 0.005), 0.24, 0, 0, 0, 0, '#c8a878'); k.solidBox(0, 0, l / 2, 0.3, 0.6); }));
    log(mx - 13, mz + 11, 0.5, 4); log(mx + 9, mz - 14, 2.2); log(jx + 6, jz + 7, 1); log(hx - 4.4, hz + 3.2, 0.6, 2.6);
    place(mx + 12, mz + 8, () => { for (const [x, z, s] of [[-1.9, 0.4, 0.5], [1.8, -0.5, 0.6], [0.3, 1.7, 0.45], [-0.6, -1.7, 0.55], [1.4, 1.3, 0.4], [-1.5, -1.2, 0.4]]) k.rock(x, 0.05, z, s, { solid: false, color: '#b8b8a8' }); k.add('metal', new THREE.CylinderGeometry(1.75, 1.75, 0.05, 26), 0, 0.09, 0, 0, 0, 0, '#2a5a6a'); k.solid(0, 0, 1.6, 0.2); });
    place(hx + 6.5, hz - 5, () => k.at(0, 0, 0, -0.9, () => { for (const a of [1, -1]) for (const b of [1, -1]) k.add('wood', new THREE.CylinderGeometry(0.09, 0.11, 3.9, 8), a * 0.85, 1.8, b * 0.85, b * -0.05, 0, a * 0.05, '#6a4c30'); k.box('wood', 0, 3.4, 0, 2, 0.12, 2, '#8a6844'); for (const [x, z, w, d] of [[0, -0.95, 2, 0.08], [0.95, 0, 0.08, 2], [-0.95, 0, 0.08, 2]]) k.box('wood', x, 3.5, z, w, 0.8, d, '#7a5a3a'); for (const a of [1, -1]) for (const b of [1, -1]) k.box('wood', a * 0.92, 3.5, b * 0.92, 0.1, 2, 0.1, '#6a4c30'); k.at(0, 5.4, 0, 0, () => k.roofGable(2.3, 2.3, 0.9, 0, 'roof', '#c8b090', 0.2)); for (const s of [1, -1]) k.box('wood', s * 0.3, 0, 1.25, 0.08, 3.5, 0.08, '#8a6844'); for (let i = 0; i < 8; i++) k.box('wood', 0, 0.35 + i * 0.4, 1.25, 0.64, 0.06, 0.07, '#8a6844'); k.solidBox(0, 0, 1, 1.2, 3); }));
    place(hx, hz, () => { for (let i = 0; i < 8; i++) k.add('rock', new THREE.IcosahedronGeometry(0.2, 1), Math.sin(i * 0.785) * 0.65, 0.06, Math.cos(i * 0.785) * 0.65, i, i, 0, '#a09890'); for (let i = 0; i < 4; i++) k.add('wood', new THREE.CylinderGeometry(0.06, 0.07, 0.9, 7), 0, 0.2, 0, 1.15, i * 1.57, 0, '#5a3a24'); k.light(0, 0.45, 0, '#ff8a3a', 1.3); k.solid(0, 0, 0.6, 0.5); }); }
  yield; // brány zóny
  place(12, -95, () => k.gate(0, 0, 0, { w: 4.6, h: 7 })); for (const s of [1, -1]) for (let i = 0; i < 6; i++) put(12 + s * (9 + i * 3.6), -95 + i * i * 0.55 + (s > 0 ? 4 : 0), 3 + r(), { flat: 1.5 });
  yield; const lake = liquid(new THREE.CircleGeometry(27.5, 64).rotateX(-Math.PI / 2), 'water'); lake.position.set(LX, -0.95, LZ); lake.receiveShadow = true; k.lights.push({ pos: new THREE.Vector3(LX - 12, 1.2, LZ + 6), color: '#50d0e8', power: 2, flame: false });
  for (let i = 0; i < 24; i++) { const a = r() * TAU, d = 8 + r() * 15; k.add('flag', new THREE.CircleGeometry(0.5 + r() * 0.5, 9, 0.3, 5.7), LX + Math.cos(a) * d, -0.92, LZ + Math.sin(a) * d, -Math.PI / 2, 0, r() * 6, '#4a6a3a'); }
  k.at(LX - 7, -1.2, LZ + 2, 0.5, () => { k.rock(0, 0, 0, 3, { solid: false, flat: 0.5 }); map.add({ x: LX - 7, z: LZ + 2, r: 2.5, h: 6 }); for (let i = 0; i < 5; i++) { const a = i * 1.26; k.cyl('stone', Math.cos(a) * 1.9, 0.6, Math.sin(a) * 1.9, 0.24, 0.2, 1.5 + (i % 3), '#d8e0e4', 10); } });
  const gr = []; for (let i = 0; i < 14000 && gr.length < 5200; i++) { if (i % 150 === 149) yield; const a = r() * TAU, d = Math.sqrt(r()) * 96, x = Math.cos(a) * d, z = Math.sin(a) * d; if (pd(x, z) < 1.9 || snow(x, z) > 0.25 || Math.hypot(x - LX, z - LZ) < 26.5 || Math.hypot(x + 22, z - 56) < 9) continue; const s = 0.7 + r() * 0.8; if (Math.hypot(x - AX, z - AZ) > 8 && pw(x, z) > 1.7 && !W.traps.some((t) => Math.hypot(x - t[1], z - t[2]) < (t[0] === 'sliz' ? 2.2 : 0.9)) && Math.hypot(x - HRBOL[0], z - HRBOL[1]) > 4.6 && (x > -84 || chodnikLM(x, z) > 1.9)) gr.push([x, H(x, z), z, s, 0]); } gr.push(...hrbolTrava(H));
  const gw = []; for (let i = 0; i < 16000 && gw.length < 3000; i++) { if (i % 150 === 149) yield; const a = r2() * TAU, d = 90 + Math.sqrt(r2()) * 80, x = Math.cos(a) * d, z = Math.sin(a) * d, s = r2(); if (d < 96 || (d > rimAt(x, z) - 1 && !(x < -84 && vPriechode(x, z))) || (x < -84 && chodnikLM(x, z) < 1.9) || wd(x, z) < 1.7 || snow(x, z) > 0.25 || pd(x, z) < 1.9) continue; const lush = Math.hypot(x - GLADES.mustang[0], z - GLADES.mustang[1]) < GLADES.mustang[2]; gw.push([x, H(x, z), z, (lush ? 0.95 : 0.7) + s * 0.8, 0]); }
  const medzi = yield* medzikraj(k, 'les', H); gw.push(...medzi.trava); yield;
  const shore = Array.from({ length: 150 }, (_, i) => [LX + Math.cos(i * 2.4) * (24.4 + ((i * 7) % 11) * 0.34), LZ + Math.sin(i * 2.4) * (24.4 + ((i * 7) % 11) * 0.34), 0.9 + ((i * 5) % 7) * 0.16]);
  const meshes = [ground, yield* stromy(list), yield* stromy([...far, ...medzi.stromy])]; meshes.push(roots([...list, ...far.filter(([x, , z]) => Math.hypot(x, z) < rimAt(x, z) + 6)], H)); yield; meshes.push(stones([...LES_PATHS, ...WILD_PATHS, ...WITCH_PATH, ...LM.chodniky.slice(0, 2)], H, { extra: shore, free: (x, z) => snow(x, z) < 0.5 && x > HR })); yield; meshes.push(yield* trava(mimoDomov(def, gr)), yield* trava(gw), lake);
  return { map, kit: k, meshes, fireflies: '#a8ffb0' };
}

function* hrad(def) {
  const out = zaHradbami, H = vyskaKraja('hrad'), smie = smieRast('hrad'); yield;
  const map = new CollisionMap({ bounds: { x: 86.6, z: 82.5, spoj: priechodKraja('hrad') }, height: H }), k = new Kit(map, 23), r = rng(9), W = Math.PI / 2, S = '#dcd2cc'; yield;
  const ground = yield* teren({ size: ROZSAH.hrad, seg: 144, von: mimo('hrad'), layers: ['cobble', 'stone', 'rock', 'grass'], height: podSuseda('hrad', H), ...povrch('hrad', { trava: 3, cesta: 0, skala: 2 }, (x, z) => { const o = out(x, z) > 0.5 ? 1 : 0, hall = (Math.abs(x) < 17 && z < -31 && z > -79) || (Math.abs(Math.abs(x) - 66) < 12 && z < -45 && z > -80) ? 1 : 0, park = x < -45 && z < -6 && z > -46 ? smooth(-0.3, 0.5, gardenPath(x, z) + (fbm(x * 0.5 + 60, z * 0.5 + 60, 2) - 0.5)) : 0, d = o ? 0 : Math.max(park, smooth(0.56, 0.74, fbm(x * 0.09 + 20, z * 0.09 + 20, 3)) * 0.6 * (1 - hall)); return [(1 - hall) * (1 - o) * (1 - d), hall * (1 - o), o, d]; }) }); yield;
  for (const s of [1, -1]) { for (const z of (s > 0 ? [84, 60, 33, 2, -36, -84] : [84, 60, 30, 2, -36, -84])) k.tower(s * 44, z, 3.4, 15, { color: S }); k.wall(s * 7, 60, s * 44, 60, 9, 1.8, { color: S }); k.wall(s * 7, 2, s * 44, 2, 11, 2, { color: S });  k.wall(s * 6, 84, s * 44, 84, 9, 2, { color: S }); } k.wall(-44, -84, 44, -84, 14, 2, { color: S }); const garden = yield* castleWings(k, r, S, def); yield;
  k.gate(0, 84, Math.PI, { color: S }); k.gate(0, 60, 0, { color: S }); k.gate(0, 2, 0, { color: S, h: 11 }); yield;
  // dolné nádvorie
  const slate = { roofMat: 'slate', lit: 0.7, tint: '#e8dcd0' }; for (const [x, z, y] of [[37, 50, -W], [-37, 50, W], [38, 11, -W], [-20, 54.5, Math.PI], [21, 54.5, Math.PI]]) if (!homeAt(def, x, z)) k.at(x, 0, z, y, () => k.house(8.5, 7, slate)); yield;
  k.at(13, 0, 13, 0, () => { k.cyl('stone', 0, 0, 0, 1.4, 1.35, 0.9, S, 16); k.cyl('metal', 0, 0.8, 0, 1.1, 1.1, 0.12, '#182430', 16); k.solid(0, 0, 1.5, 1); }); yield;
  for (const [x, z] of [[-20, 38], [-23, 41], [-17, 42]]) { k.box('wood', x, 0, z, 0.14, 1.9, 0.14, '#7a5a3a'); k.box('wood', x, 1.25, z, 1.2, 0.12, 0.12, '#7a5a3a'); k.cyl('flag', x, 0.7, z, 0.24, 0.28, 0.8, '#b09a68', 9); k.add('flag', new THREE.SphereGeometry(0.17, 9, 7), x, 1.75, z, 0, 0, 0, '#b09a68'); k.solid(x, z, 0.35, 2); }
  for (const [x, z] of [[24, 44], [25, 43.2], [-33, 46], [-12, 50], [33, 26], [-38, 22]]) k.barrel(x, z); for (const [x, z] of [[25.2, 45], [-34, 47.2], [34.4, 27], [-38, 23.4], [15, 46], [-13.2, 50.6]]) k.crate(x, z, 0.95, 0, r()); yield;
  for (const s of [1, -1]) for (const z of [48, 36, 20, 10]) { k.box('stone', s * 9, 0, z, 0.7, 1.1, 0.7, S); k.cyl('metal', s * 9, 1.1, z, 0.2, 0.42, 0.4, '#3a3432', 10); k.light(s * 9, 1.7, z, '#ff8a40', 1.4); k.solid(s * 9, z, 0.5, 1.5); }
  // stolička, na ktorej od rána do večera drieme Pišta
  k.at(9.2, 0, 63.15, 0, () => { k.box('wood', 0, 0.44, 0, 0.72, 0.07, 0.62, '#8a6844'); for (const a of [1, -1]) { for (const b of [1, -1]) k.box('wood', a * 0.3, 0, b * 0.25, 0.08, 0.45, 0.08, '#5e4430'); k.box('wood', a * 0.31, 0.5, -0.29, 0.07, 0.75, 0.06, '#5e4430'); } for (const y of [0.75, 1.0, 1.18]) k.box('wood', 0, y, -0.3, 0.68, 0.1, 0.04, '#8a6844'); k.cyl('wood', 0.75, 0, 0.1, 0.09, 0.08, 0.2, '#a07a50', 10); }); yield;
  yield* nadvorie(k, S, slate);
  // horné nádvorie (o 3 m vyššie)
  k.at(0, 3, 0, 0, () => { for (const [x, z, y] of [[38, -14, -W], [-38, -10, W]]) if (!homeAt(def, x, z)) k.at(x, 0, z, y, () => k.house(8.5, 7, slate)); chambers(k, r, S); for (const s of [1, -1]) { for (const z of [-10, -20]) { k.box('stone', s * 8, 0, z, 0.8, 1.2, 0.8, S); k.cyl('metal', s * 8, 1.2, z, 0.2, 0.45, 0.4, '#3a3432', 10); k.light(s * 8, 1.85, z, '#ff8a40', 1.5); k.solid(s * 8, z, 0.5, 1.5); } k.at(s * 17, 0, -14, 0, () => { k.box('stone', 0, 0, 0, 2.4, 1.6, 2.4, S); k.solidBox(0, 0, 1.2, 1.2, 4); k.cyl('stone', 0, 1.6, 0, 0.5, 0.42, 2.0, '#b8b4b8', 10); k.add('stone', new THREE.SphereGeometry(0.34, 12, 9), 0, 4.0, 0, 0, 0, 0, '#b8b4b8'); k.box('stone', 0.45, 2.3, 0.4, 0.2, 0.2, 1.1, '#b8b4b8'); k.box('stone', 0.45, 1.6, 0.95, 0.12, 2.6, 0.12, '#a8a8b0'); }); }
    // trónna sieň
    const h = 13; for (const s of [1, -1]) { k.wall(s * 17, -32, s * 17, -80, h, 1.8, { color: S }); k.wall(s * 4.4, -32, s * 17, -32, h, 1.8, { color: S }); k.tower(s * 17.5, -32, 3, 21, { color: S, cone: 1.8 }); k.tower(s * 5.2, -32, 1.2, h + 3, { color: S, cone: 2, lit: false }); k.banner(s * 10.5, 9.5, -30.9, 0); }
    k.box('stone', 0, 6.4, -32, 9.5, h - 6.4, 1.8, S); { const c = new THREE.Shape(); c.moveTo(-4.4, 0); c.lineTo(-4.4, 3.4); c.lineTo(4.4, 3.4); c.lineTo(4.4, 0); c.lineTo(3.4, 0); c.absarc(0, 0, 3.4, 0, Math.PI, false); k.add('stone', new THREE.ExtrudeGeometry(c, { depth: 1.8, bevelEnabled: false, curveSegments: 16 }), 0, 3.1, -32.9, 0, 0, 0, S); }
    for (let i = 0; i < 6; i++) { const z = -38 - i * 7; for (const s of [1, -1]) { k.box('stone', s * 10.5, 0, z, 1.9, 0.7, 1.9, S); k.cyl('stone', s * 10.5, 0.7, z, 0.68, 0.6, 8.3, '#f0e6de', 14, { ao: 0.25 }); k.box('stone', s * 10.5, 9, z, 1.8, 0.7, 1.8, S); k.solid(s * 10.5, z, 0.95, 9); k.banner(s * 10.5, 8.2, z + 0.85, 0, i % 2 ? '#7a161a' : '#5a1014'); k.torch(s * 9.55, 3.1, z); for (const q of [1.75, 5.25]) if (i < 5 || q < 2) k.box('glow', s * 16.0, 4.5, z - q, 0.1, 5, 0.9, '#c86a3a'); }
      const a = new THREE.TorusGeometry(10.5, 0.42, 7, 26, Math.PI); k.add('stone', a, 0, 9.5, z, 0, 0, 0, '#e0d4cc'); for (const s of [1, -1]) k.box('wood', s * 5.5, 17.8, z + 3.5, 0.4, 0.4, 7, '#5a4434'); k.box('wood', 0, 19.6, z + 3.5, 0.4, 0.4, 7, '#5a4434'); }
    k.add('flag', new THREE.PlaneGeometry(3.4, 34), 0, 0.03, -50, -W, 0, 0, '#7c1418', { vary: 0 }); for (const s of [1, -1]) k.add('flag', new THREE.PlaneGeometry(0.18, 34), s * 1.55, 0.036, -50, -W, 0, 0, '#c8a050');
    // železný trón: stovky mečov porazených, zvarených dračím ohňom
    for (let i = 0; i < 3; i++) k.box('stone', 0, i * 0.18, -71 - i * 0.6, 10 - i * 1.4, 0.18, 7 - i * 1.0, S); ironThrone(k, 0, 0.54, -72, r); k.solidBox(0, -72.2, 1.5, 0.9, 4);
    k.wall(-17, -80, 17, -80, h + 4, 1.8, { color: S }); k.add('glow', new THREE.CircleGeometry(3.1, 24), 0, 11, -78.9, 0, 0, 0, '#ff7a40'); for (let i = 0; i < 6; i++) k.add('stone', new THREE.BoxGeometry(0.22, 6.3, 0.2), 0, 11, -78.8, 0, 0, i * Math.PI / 6, S); k.add('stone', new THREE.TorusGeometry(3.2, 0.35, 8, 30), 0, 11, -78.8, 0, 0, 0, S);
  }); yield;
  const below = []; for (let i = 0; i < 420; i++) { const a = r() * TAU, d = 96 + r() * 60, x = Math.cos(a) * d, z = Math.sin(a) * d * 1.1; if (out(x, z) > 9 && smie(x, z)) below.push([x, H(x, z) - 1, z, 1 + r() * 0.8, r()]); }
  const M = yield* medzikraj(k, 'hrad', H); yield;
  return { map, kit: k, meshes: [ground, yield* stromy([...below, ...garden.list, ...M.stromy]), yield* trava([...garden.blades, ...M.trava])] };
}

function podsvetie(def) {
  const map = new CollisionMap({ bounds: { walk: def.bounds.walk } }), k = new Kit(map, 41), r = rng(66), G = '#c8b8c8';
  for (const a of def.bounds.walk) {
    if (a.c) { const g = new THREE.CylinderGeometry(a.r + 1.1, a.r * 0.62, 9, 72, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), R = Math.hypot(x, z); if (R > a.r * 0.5 && y < 4.4) { const q = 0.86 + fbm(x * 0.35 + 50, z * 0.35 + y * 0.35 + 50, 4) * 0.34; p.setX(i, x * q); p.setZ(i, z * q); } } g.computeVertexNormals(); k.add('basalt', g, a.c[0], -4.5, a.c[1], 0, 0, 0, G, { vary: 0 }); }
    else if (!a.side) { const [x0, z0, x1, z1] = a.rect, w = x1 - x0, d = z1 - z0; k.box('basalt', (x0 + x1) / 2, -1.6, (z0 + z1) / 2, w + 0.8, 1.585, d, G, 0, { vary: 0 }); for (const s of [1, -1]) for (let i = 0; i < d / 3; i++) { const z = z0 + 1.5 + i * 3; if (def.bounds.walk.some((q) => q.c && Math.hypot((x1 * s) - q.c[0], z - q.c[1]) < q.r)) continue; k.box('basalt', s * (x1 + 0.15), 0, z, 0.5, 1.1, 0.5, G); k.box('metal', s * (x1 + 0.15), 0.75, z + 1.5, 0.07, 0.07, 3, '#4a3a38'); if (i % 3 === 1) k.light(s * (x1 + 0.15), 1.35, z, '#b060ff', 0.9); } }
  }
  for (const [cx, cz, R, n, c] of [[0, 8, 19.5, 10, '#b060ff'], [0, -52, 21, 12, '#ff6a30']]) for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * TAU, x = cx + Math.sin(a) * R, z = cz + Math.cos(a) * R; if (Math.abs(x) < 5.5 || (x < -15 && Math.abs(z - 8) < 6)) continue; const h = 6 + r() * 6; k.at(x, 0, z, a, () => { k.box('basalt', 0, 0, 0, 1.9, 0.8, 1.9, G); k.cyl('basalt', 0, 0.8, 0, 0.75, 0.62, h, G, 9, { ao: 0.4 }); if (r() < 0.6) k.box('basalt', 0, h + 0.8, 0, 1.7, 0.6, 1.7, G); k.solid(0, 0, 1, 7); k.box('glow', 0, 2.2, -0.72, 0.16, 1.3, 0.06, c); k.box('glow', 0, 2.6, -0.72, 0.5, 0.14, 0.06, c); }); k.light(x * 0.93 + cx * 0.07, 2.4, cz + (z - cz) * 0.93, c, 1.3, false); }
  const ringG = (R, c, cz, w = 0.14) => k.add('glow', new THREE.RingGeometry(R, R + w, 72), 0, 0.03, cz, -Math.PI / 2, 0, 0, c, { vary: 0 }); ringG(7, '#8a3ad0', 8); ringG(9.5, '#8a3ad0', 8, 0.25); ringG(12, '#c04818', -52, 0.25); ringG(5, '#c04818', -52); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; k.add('glow', new THREE.PlaneGeometry(0.16, i % 2 ? 1.3 : 2), Math.sin(a) * 8.3, 0.03, 8 + Math.cos(a) * 8.3, -Math.PI / 2, 0, a + (i % 3) * 0.4, '#8a3ad0'); k.add('glow', new THREE.PlaneGeometry(0.2, 6.6), Math.sin(a) * 8.5, 0.03, -52 + Math.cos(a) * 8.5, -Math.PI / 2, 0, a, '#7a2c10'); }
  k.at(0, 0, 25, Math.PI, () => {}); k.box('basalt', 0, 0, -73, 5, 1, 3, G); k.box('basalt', 0, 1, -73.6, 2.6, 5, 1, G); k.solidBox(0, -73, 2.5, 1.5, 4); k.light(0, 5.5, -72, '#ff5a20', 2);
  // visiace klietky a reťaze duší
  for (const [x, z, y] of [[-17, 1, 7], [16, -4, 9], [-9, 26, 8], [10, 30, 6.5], [-19, -44, 9], [18, -60, 8]]) k.at(x, y, z, r() * 6, () => { k.cyl('metal', 0, 0, 0, 0.75, 0.75, 0.12, '#4a3a38', 10); k.cyl('metal', 0, 1.9, 0, 0.75, 0.1, 0.5, '#4a3a38', 10); for (let i = 0; i < 9; i++) k.box('metal', Math.sin(i * 0.698) * 0.7, 0, Math.cos(i * 0.698) * 0.7, 0.05, 2, 0.05, '#5a4a48'); k.add('glow', new THREE.IcosahedronGeometry(0.32, 2).scale(0.8, 1.5, 0.8), 0, 0.9, 0, 0, 0, 0, '#5ab0d0'); for (let i = 0; i < 26; i++) k.add('metal', new THREE.TorusGeometry(0.13, 0.035, 5, 10), 0, 2.45 + i * 0.22, 0, 0, i % 2 ? 1.57 : 0, 0, '#4a3a38'); });
  // jaskyňa
  const dome = new THREE.SphereGeometry(1, 80, 44, 0, TAU, 0, 1.75), p = dome.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = 0.72 + fbm(x * 3.2 + 40, z * 3.2 + y * 3 + 40, 5) * 0.6; p.setXYZ(i, x * 74 * q, y * 48 * q - 6, z * 118 * q); } dome.computeVertexNormals(); { const n = dome.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); dome.index.array.reverse(); } k.add('basalt', dome, 0, 0, 0, 0, 0, 0, '#a08a98', { vary: 0 });
  for (let i = 0; i < 130; i++) { const a = r() * TAU, d = 26 + r() * 24, x = Math.cos(a) * d, z = -4 + Math.sin(a) * d * 1.9, up = r() < 0.5, h = 5 + r() * 15; if (def.bounds.walk.some((q) => q.c && Math.hypot(x - q.c[0], z - q.c[1]) < q.r + 4) || Math.abs(x) < 8 || (x < -16 && x > -48 && Math.abs(z - 8) < 9)) continue; const g = new THREE.ConeGeometry(0.8 + r() * 2.2, h, 9, 5), P = g.attributes.position; for (let j = 0; j < P.count; j++) { P.setX(j, P.getX(j) + (noise(P.getY(j) + i * 7, j) - 0.5) * 0.6); } g.computeVertexNormals(); k.add('basalt', g, x, up ? h / 2 - 8 : 27 - h / 2, z, up ? 0 : Math.PI, 0, 0, G); }
  for (let i = 0; i < 44; i++) { const a = r() * TAU, c = r() < 0.5 ? def.bounds.walk[2] : def.bounds.walk[4], x = c.c[0] + Math.cos(a) * (c.r - 0.3), z = c.c[1] + Math.sin(a) * (c.r - 0.3); if (Math.abs(x) < 6 || (x < -15 && Math.abs(z - 8) < 6)) continue; for (let j = 0; j < 3; j++) k.add('glow', new THREE.ConeGeometry(0.16 + r() * 0.14, 0.9 + r() * 1.5, 5), x + (r() - 0.5) * 0.9, 0.4, z + (r() - 0.5) * 0.9, (r() - 0.5) * 0.9, 0, (r() - 0.5) * 0.9, c === def.bounds.walk[2] ? '#7a30c8' : '#c83c18'); }
  const doom = gateOfDoom(k);
  const lava = liquid(new THREE.PlaneGeometry(260, 300, 1, 1).rotateX(-Math.PI / 2), 'lava'); lava.position.y = -7;
  return { map, kit: k, meshes: [lava, ...doom], embers: '#ff7a30' };
}

/** Kamenná terasa z obálky hry: pozadie hlavného menu. */
function menu() {
  const map = new CollisionMap({ bounds: { r: 50 } }), k = new Kit(map, 2), r = rng(12), H = (x, z) => -smooth(6, 60, Math.hypot(x, z + 1)) * 34 + (fbm(x * 0.05 + 50, z * 0.05 + 50) - 0.5) * 9 * smooth(8, 40, Math.hypot(x, z));
  const ground = terrain({ size: 380, seg: 170, layers: ['grass', 'cobble', 'rock', 'dirt'], height: H, weights: (x, z, ny) => { const c = smooth(7.5, 5.5, Math.hypot(x, z)), q = smooth(0.93, 0.8, ny) * (1 - c); return [1 - c - q, c, q, 0]; } });
  for (let i = 0; i < 34; i++) { const a = (i / 34) * TAU; if (Math.cos(a) > 0.55) continue; k.rock(Math.sin(a) * 6.6, 0.05, Math.cos(a) * 6.6, 0.42 + r() * 0.4, { color: '#e0d8cc', flat: 0.8 }); if (r() < 0.55) k.rock(Math.sin(a) * 6.5, 0.55, Math.cos(a) * 6.5, 0.3 + r() * 0.2, { color: '#d8d0c4' }); }
  farCastle(k, 58, 30, -150, -0.35, 1.0); k.at(26, -13, -46, 0.4, () => { for (let i = 0; i < 9; i++) k.at((i % 5) * 11 - 20, -Math.floor(i / 5) * 1.5, Math.floor(i / 5) * 12, r() * 0.6 - 0.3, () => k.house(8, 7, { floors: 2 + (i % 2), lit: 0.8 })); k.at(-14, 0, -14, 0.2, () => { k.box('stone', 0, -4, 0, 8, 13, 15, '#e8e0d4'); k.roofGable(8, 15, 6, 9, 'slate', '#ffffff'); k.tower(0, 9, 2.6, 19, { cone: 2.2, seg: 8 }); }); k.wall(-34, 20, 34, 20, 5); });
  // kamenný viadukt s oblúkmi, ktorý vedie k hradnej skale
  k.at(-20, 0, -112, 1.28, () => { const top = -1, n = 9, w = 12; for (let i = 0; i < n; i++) { const z = (i - (n - 1) / 2) * w; const sh = new THREE.Shape(); sh.moveTo(-w / 2, -46); sh.lineTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(w / 2, -46); sh.lineTo(4.4, -46); sh.lineTo(4.4, -7); sh.absarc(0, -7, 4.4, 0, Math.PI, false); sh.lineTo(-4.4, -46); k.add('stone', new THREE.ExtrudeGeometry(sh, { depth: 4.2, bevelEnabled: false, curveSegments: 9 }), -2.1, top, z, 0, Math.PI / 2, 0, '#d8ccc0', { ao: 0.35 }); } for (const s of [1, -1]) k.box('stone', s * 2.3, top - 0.4, 0, 0.5, 1.6, n * w, '#e4d8cc'); k.box('stone', 0, top - 0.5, 0, 4.6, 0.6, n * w, '#c8bcb0'); });
  const list = []; for (let i = 0; i < 230; i++) { const a = r() * TAU, d = 13 + r() * 75, x = Math.cos(a) * d, z = Math.sin(a) * d; if (z > 6 && Math.abs(x) < 13 || (x > -2 && x < 58 && z < -26 && z > -72) || (Math.abs(x) < 5 && z < 0 && d < 40)) continue; list.push([x, H(x, z), z, 0.55 + r() * 0.75, r()]); }
  const gr = []; for (let i = 0; i < 1500; i++) { const a = r() * TAU, d = 6.3 + r() * 11; gr.push([Math.cos(a) * d, H(Math.cos(a) * d, Math.sin(a) * d), Math.sin(a) * d, 0.6 + r() * 0.6]); }
  return { map, kit: k, meshes: [ground, trees(list), grass(gr), mountains({ seed: 21, r0: 260, height: 150, snow: 0.4, y: -50 })] };
}

const BUILD = { menu, mesto, les, hrad, podsvetie, komnata, pivnica, priepast, baziny, mraz, ticho, svadba, hviezdy, kaplnka, vyhna, arena, pristav, hrbol, rad, pust, pyramida, gladiotia, chodba, bezmena, tunel, ostrov, jaskyna };
/** Postaví kraj naraz. */
export const buildZone = (id, def, scene) => naraz(postav(id, def, scene));
/** Tá istá stavba po častiach: každé `yield` je miesto, kde sa dá prestať do ďalšej snímky. `scene` môže byť aj skupina susedného kraja. */
export function* postav(id, def, scene) { let z = BUILD[id](def); if (z.next) z = yield* z; yield* z.kit.dokonci(scene, 9000); for (const m of z.meshes) scene.add(m); z.lights = z.kit.lights; z.map.znacka(); z.svetla = [...z.lights]; z.dispose = () => { scene.remove(z.kit.group); z.kit.group.traverse((o) => o.geometry?.dispose()); for (const m of z.meshes) { scene.remove(m); m.traverse((o) => { if (o.isInstancedMesh) o.dispose(); else for (const q of o.userData.tile ?? [o.geometry]) q?.dispose(); }); } }; return z; }
export { material };
