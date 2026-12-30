import * as THREE from 'three';
import { CollisionMap } from './CollisionMap.js';
import { Kit, stromy, teren, trava } from './kit.js';
import { ROZSAH, mimo, podSuseda, vyskaKraja } from './krajina.js';
import { medzikraj, smieRast } from './medzikraje.js';
import { povrch } from './povrch.js';
import { odKraja, doSveta, priechodKraja } from './svet.js';
import { GLAD, PEVNOST, pathDist, points } from './paths.js';
import { mimoDomov, srovnaj } from './pribytky.js';
import { TAU, fbm, rng, smooth } from '../core/math.js';

const S = '#b4b6bc', T = '#8c9098', OCEL = '#aeb6c0', DREVO = '#6a4c32', MODRA = '#24406a', W = Math.PI / 2, { x: PX, z0, z1, y: PY, kruh: [KX, KZ, KR], dvor: [DX, DZ], tron: [TX, TZ] } = PEVNOST;
/** Vojnové zástavy Gladiotie: oceľové kladivo na modrom poli. */
function zastava(k, x, y, z, yaw) { k.banner(x, y, z, yaw, MODRA); k.at(x, y - 1.25, z, yaw, () => { k.box('metal', 0, 0, 0.13, 0.42, 0.24, 0.03, OCEL); k.box('metal', 0, -0.55, 0.13, 0.08, 0.62, 0.03, OCEL); }); }
/** Zbraň postavená rukoväťou k zemi. */
export function zbran(k, i, x, y, z, rx = 0, rz = 0, s = 1) {
  const a = (m, g, yy, c, xx = 0, zz = 0) => { g.translate(xx * s, yy * s, zz * s).rotateX(rx).rotateZ(rz); k.add(m, g, x, y, z, 0, 0, 0, c, { vary: 0.08 }); }, tyc = (h, r = 0.028) => a('wood', new THREE.CylinderGeometry(r * s, r * s, h * s, 7), h / 2, DREVO), box = (w, h, d) => new THREE.BoxGeometry(w * s, h * s, d * s);
  if (i % 6 === 0) { tyc(2.1); a('metal', new THREE.ConeGeometry(0.06 * s, 0.42 * s, 4), 2.3, OCEL); a('metal', new THREE.CylinderGeometry(0.3 * s, 0.3 * s, 0.03 * s, 14, 1, false, -0.7, 1.4).rotateX(W).rotateZ(-W), 1.86, OCEL, -0.08); } // halapartňa
  else if (i % 6 === 1) { a('metal', box(0.1, 1.15, 0.025), 0.95, OCEL); a('metal', box(0.42, 0.06, 0.07), 0.35, '#c09a48'); a('wood', box(0.05, 0.3, 0.05), 0.18, '#3a2a20'); } // dvojručný meč
  else if (i % 6 === 2) { tyc(1.25, 0.034); a('metal', box(0.52, 0.26, 0.26), 1.3, '#7e848e'); a('metal', box(0.05, 0.3, 0.3), 1.3, '#c09a48', 0.2); } // kladivo
  else if (i % 6 === 3) { tyc(1.3, 0.032); for (const q of [1, -1]) a('metal', new THREE.CylinderGeometry(0.36 * s, 0.36 * s, 0.035 * s, 18, 1, false, -0.85, 1.7).rotateX(W).rotateZ(q * W), 1.12, OCEL, -q * 0.02); } // dvojitá sekera
  else if (i % 6 === 4) { tyc(0.95, 0.034); a('metal', new THREE.IcosahedronGeometry(0.17 * s, 1), 1.05, '#7e848e'); for (let j = 0; j < 8; j++) { const q = j * 0.785; a('metal', new THREE.ConeGeometry(0.035 * s, 0.15 * s, 4).rotateZ(-q), 1.05 + Math.cos(q) * 0.2, OCEL, Math.sin(q) * 0.2); } } // palcát
  else { a('metal', new THREE.TorusGeometry(0.62 * s, 0.05 * s, 6, 14, 1.7).rotateZ(-0.3), 0.6, OCEL, -0.45); a('wood', box(0.05, 0.26, 0.05), 0.42, '#3a2a20', 0.17); } // šabľa
}
/** Stojan so šiestimi rôznymi zbraňami. */
function stojan(k, x, z, yaw, od = 0) { k.at(x, 0, z, yaw, () => { for (const q of [0.5, 1.1]) k.box('wood', 0, q, -0.05, 3.3, 0.1, 0.12, DREVO); for (const s of [1, -1]) k.box('wood', s * 1.65, 0, 0, 0.13, 1.5, 0.34, DREVO); for (let i = 0; i < 6; i++) zbran(k, od + i, -1.35 + i * 0.54, 0.06, 0.1, -0.07); k.solidBox(0, 0, 1.7, 0.3, 1.6); }); }
function ohen(k, x, z, h = 1.1) { k.box('stone', x, 0, z, 0.8, h, 0.8, S); k.cyl('metal', x, h, z, 0.2, 0.45, 0.4, '#3a3432', 10); k.light(x, h + 0.65, z, '#ff9a50', 1.4); k.solid(x, z, 0.5, h + 0.4); }
function terc(k, x, z, yaw) { k.at(x, 0, z, yaw, () => { k.box('wood', 0, 0, 0, 0.14, 1.9, 0.14, DREVO); k.box('wood', 0, 1.25, 0, 1.2, 0.12, 0.12, DREVO); k.cyl('flag', 0, 0.7, 0, 0.24, 0.28, 0.8, '#b09a68', 9); k.add('flag', new THREE.SphereGeometry(0.17, 9, 7), 0, 1.75, 0, 0, 0, 0, '#b09a68'); k.solid(0, 0, 0.35, 2); }); }

/** Mesto pod pevnosťou: vyhňa, trh so zbraňami, fontána s kladivom a košiar. */
function* mesto(k, at) {
  at(0, 27, () => { k.cyl('stone', 0, -0.2, 0, 3.1, 3, 0.85, S, 8); k.cyl('metal', 0, 0.5, 0, 2.7, 2.7, 0.08, '#1c3c4c', 8); k.cyl('stone', 0, 0.4, 0, 0.9, 0.6, 1.9, S, 8); k.box('wood', 0, 2.2, 0, 0.24, 2.4, 0.24, DREVO); k.box('metal', 0, 4.2, 0, 1.9, 0.95, 0.95, '#8a9098'); for (const s of [1, -1]) k.box('metal', s * 0.8, 4.12, 0, 0.14, 1.1, 1.1, '#c09a48'); k.solid(0, 0, 3.1, 1.2); }); yield;
  // vyhňa pod prístreškom
  at(-21, 13, () => { for (const a of [-3.4, 3.4]) for (const b of [-2.4, 2.4]) { k.box('stone', a, 0, b, 0.55, 3, 0.55, T); k.solidBox(a, b, 0.3, 0.3, 3); } k.at(0, 0, 0, W, () => k.roofGable(5.4, 7.6, 2, 3, 'slate', '#8a94a4', 0.4)); k.box('stone', 0, 0, -2, 3, 1.05, 1.5, T); k.box('glow', 0, 1.02, -1.9, 2.1, 0.12, 0.9, '#ff6a20'); k.box('stone', 0, 1.05, -2.6, 3, 2, 0.4, T); k.cyl('stone', 0, 3, -2.5, 0.7, 0.5, 4, T, 10); k.solidBox(0, -2, 1.5, 0.8, 3); k.light(0, 1.5, -1.7, '#ff7a30', 2.2); k.cyl('wood', 1.9, 0, 0.4, 0.36, 0.32, 0.6, DREVO, 10); k.box('metal', 1.9, 0.6, 0.4, 0.8, 0.28, 0.32, '#5a5c62'); k.solid(1.9, 0.4, 0.42, 1); k.cyl('wood', -2.3, 0, 0.3, 0.42, 0.42, 0.7, '#7a5a3a', 12); k.solid(-2.3, 0.3, 0.45, 0.8); }); yield; stojan(k, -26.5, 14, W, 0); stojan(k, -21, 9.2, 0, 2); yield;
  for (const [x, z, y, c] of [[12, 33, -2.3, '#2c4a7a'], [-11, 36, 2.4, '#7a2e2a'], [12, 18.5, -0.9, '#5a5e66']]) { k.stall(x, z, y, c); at(x, z, () => { for (let i = 0; i < 4; i++) zbran(k, i + (x > 0 ? 1 : 3), -1.05 + i * 0.7, 0.98, 0.35, -1.35, 0, 0.55); }, y); } yield;
  // košiar pre kamzíky
  at(-52, 42, () => { for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; if (i === 3 || i === 4) continue; k.at(Math.sin(a) * 4.6, 0, Math.cos(a) * 4.6, a, () => { k.box('wood', -0.85, -0.2, 0, 0.13, 1.35, 0.13, DREVO); for (const y of [0.35, 0.8]) k.box('wood', 0, y, 0, 1.85, 0.1, 0.08, '#8a6844'); k.solidBox(0, 0, 0.92, 0.14, 1.1); }); } for (let i = 0; i < 5; i++) k.add('flag', new THREE.SphereGeometry(0.55, 9, 6).scale(1.2, 0.5, 1), -1.8 + i * 0.6, 0.12, -1.9 + (i % 2) * 0.5, 0, i, 0, '#b09a58'); k.box('wood', 1.6, 0, -2, 1.6, 0.4, 0.5, '#7a5a3a'); }); yield;
  for (const [x, z] of [[6, 20], [-6, 20], [6.5, 40], [-6.5, 40], [30, 25], [-30, 24], [56, 12], [6, 60], [-5, 60]]) ohen(k, x, z); for (const [x, z] of [[17, 37], [18, 36.2], [-34, 12], [31.5, 38.6], [-15, 41]]) k.barrel(x, z); for (const [x, z] of [[19, 37.4], [-33, 13.2], [31.4, 39.8], [-16, 42]]) k.crate(x, z, 0.95, 0, x); yield;
}
/** Hradby, brána a štyri nárožné veže. */
function* hradby(k) {
  yield* k.vnutri(0, PY, 0, 0, function* () {
    const w = (a, b, c, d) => k.wall(a, b, c, d, 12, 3, { color: S }); w(-PX, z0, PX, z0); w(-PX, z0, -PX, z1); w(PX, z0, PX, z1); yield; w(-PX, z1, -7, z1); w(7, z1, PX, z1); yield;
    for (const s of [1, -1]) { k.tower(s * PX, z1, 5, 22, { color: S }); k.tower(s * PX, z0, 5, 28, { color: S }); k.tower(s * PX, -38, 3.6, 17, { color: S }); yield; k.tower(s * 22, z1 + 0.5, 3.2, 17, { color: S }); for (const x of [11.5, 32]) zastava(k, s * x, 10.5, z1 + 1.75, 0); for (let i = 0; i < 5; i++) { const x = s * (13 + i * 6); k.box('metal', x, 4.4, z1 + 1.6, 0.3, 1.7, 0.1, '#20262e'); } yield; }
    k.gate(0, z1, 0, { color: S, h: 12, t: 4, zastavy: false }); for (let i = 0; i < 9; i++) k.add('metal', new THREE.ConeGeometry(0.12, 0.9, 5), -4 + i, 12.9, z1 + 1.9, 0.5, 0, 0, OCEL); for (const s of [1, -1]) zastava(k, s * 4.7, 9.4, z1 + 2.7, 0); yield;
  });
}
/** Nádvorie: kruh cti, zbrojnica pod oblúkmi, kasárne a Dvor kráľov. */
function* nadvorie(k) {
  yield* k.vnutri(0, PY, 0, 0, function* () {
    k.cyl('dirt', KX, -0.1, KZ, KR, KR, 0.13, '#e8d4b0', 44); for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; if (Math.abs(Math.sin(a)) < 0.3) continue; k.at(KX + Math.sin(a) * (KR + 0.7), 0, KZ + Math.cos(a) * (KR + 0.7), a, () => { k.box('stone', 0, -0.1, 0, 1.9, 0.62, 0.62, S); k.solidBox(0, 0, 0.95, 0.32, 0.6); }); } yield;
    for (const [x, z] of [[-10.5, -14], [10.5, -14], [-10.5, -32], [10.5, -32]]) { ohen(k, x, z, 1.5); } for (const [x, z, y] of [[27, -14, -0.6], [30, -14.5, -0.4], [33, -14, -0.2]]) terc(k, x, z, y); yield;
    // zbrojnica pod oblúkmi na západe
    for (let i = 0; i < 5; i++) { const z = -14 - i * 4.4; k.cyl('stone', -32, 0, z, 0.4, 0.34, 3.6, S, 10); k.solid(-32, z, 0.45, 4); if (i < 4) { k.add('stone', new THREE.TorusGeometry(2.1, 0.25, 7, 16, Math.PI), -32, 3.3, z - 2.2, 0, W, 0, S); stojan(k, -39.2, z - 2.2, W, i); } if (i === 1) yield; } k.box('stone', -36, 5.5, -22.8, 9, 0.45, 19.5, S); k.light(-35, 3.2, -18, '#ffb060', 1.4, false); k.light(-35, 3.2, -27, '#ffb060', 1.4, false); yield;
    // Dvor kráľov: pomník s nápisom, sochy stavia úloha
    k.cyl('stone', DX, -0.1, DZ, 9.2, 9.2, 0.14, '#9ea2aa', 32); k.cyl('stone', DX, 0, DZ, 1.5, 1.3, 0.35, S, 8); k.solid(DX, DZ, 1.3, 1.4); for (let i = 0; i < 4; i++) { const a = i * W; k.add('flag', new THREE.BoxGeometry(0.16, 0.012, 3.2), DX + Math.sin(a) * 3.2, 0.05, DZ + Math.cos(a) * 3.2, 0, a, 0, MODRA); } for (const [x, z] of [[-34.5, -41.5], [-21.5, -41.5], [-34.5, -54.5], [-21.5, -54.5]]) ohen(k, x, z, 0.9); yield;
    for (const [x, z] of [[24, -38], [25, -37], [37, -36], [24, -56]]) k.barrel(x, z); for (const [x, z] of [[24.2, -35.6], [36, -34.5]]) k.crate(x, z, 1, 0, z); yield;
  });
}
/** Kamenná sieň kráľa: hrubé stĺpy, zbrane predkov na stenách a trón vytesaný zo skaly. */
function* sien(k) {
  yield* k.vnutri(0, PY, 0, 0, function* () {
    const h = 14, a = -37, b = -64.5, X = 14; for (const s of [1, -1]) { k.wall(s * X, a, s * X, b, h, 2, { color: S }); k.wall(s * 4, a, s * X, a, h, 2, { color: S }); k.tower(s * X, a, 2.6, 21, { color: S, cone: 1.8 }); k.tower(s * 15, z0 + 1, 4.4, 36, { color: S, cone: 1.7 }); zastava(k, s * 8.5, 10, a + 1.25, 0); yield; } k.box('stone', 0, 6.4, a, 8.4, h - 6.4, 2, S);
    { const c = new THREE.Shape(); c.moveTo(-4, 0); c.lineTo(-4, 3.4); c.lineTo(4, 3.4); c.lineTo(4, 0); c.lineTo(3.2, 0); c.absarc(0, 0, 3.2, 0, Math.PI, false); k.add('stone', new THREE.ExtrudeGeometry(c, { depth: 2, bevelEnabled: false, curveSegments: 14 }), 0, 3.1, a - 1, 0, 0, 0, S); } yield;
    k.box('stone', 0, 0, z0 - 7, 34, 26, 12, S, 0, { ao: 0.3 }); for (let i = 0; i < 8; i++) k.box('stone', -15 + i * 4.3, 26, z0 - 1.6, 2, 1.6, 1.2, S); for (let i = 0; i < 6; i++) k.box('glow', -10 + i * 4, 18, z0 - 0.95, 0.7, 2.6, 0.1, '#ffb060'); yield;
    for (let i = 0; i < 4; i++) { const z = a - 5 - i * 6; for (const s of [1, -1]) { k.box('stone', s * 8.4, 0, z, 2.2, 0.8, 2.2, S); k.cyl('stone', s * 8.4, 0.8, z, 0.95, 0.85, 8.4, '#c8cad0', 8, { ao: 0.25 }); k.box('stone', s * 8.4, 9.2, z, 2.2, 0.8, 2.2, S); k.solid(s * 8.4, z, 1.1, 9); k.torch(s * 7.3, 3.1, z); k.at(s * (X - 1.08), 3.4, z + 3, -s * W, () => { for (const q of [1, -1]) zbran(k, i * 2 + (q > 0 ? 1 : 0), q * 0.7, -0.5, 0.05, 0, q * 0.62, 1.15); k.add('metal', new THREE.CylinderGeometry(0.52, 0.52, 0.1, 22).rotateX(W), 0, 0.4, 0.12, 0, 0, 0, i % 2 ? MODRA : '#8a9098'); k.add('metal', new THREE.SphereGeometry(0.15, 10, 8), 0, 0.4, 0.18, 0, 0, 0, '#c09a48'); }); } k.box('wood', 0, 12.6, z, X * 2, 0.55, 0.55, '#4e3a28'); for (const s of [1, -1]) k.add('wood', new THREE.BoxGeometry(0.4, 4.4, 0.4), s * 7.2, 11, z, 0, 0, s * 0.8, '#4e3a28'); yield; }
    k.add('flag', new THREE.PlaneGeometry(3.2, 24), 0, 0.03, -50, -W, 0, 0, MODRA, { vary: 0 }); for (const s of [1, -1]) k.add('flag', new THREE.PlaneGeometry(0.16, 24), s * 1.45, 0.036, -50, -W, 0, 0, '#c0c6d0');
    // trón: skalný blok, z ktorého vyrastajú čepele
    for (let i = 0; i < 3; i++) k.box('stone', TX, i * 0.17, TZ - 1.6 - i * 0.4, 9 - i * 1.3, 0.17, 5.6 - i * 0.9, S); k.at(TX, 0.5, TZ - 2.6, 0, () => { k.box('rock', 0, 0, 0, 2.5, 1, 1.7, '#7c808a'); k.box('rock', 0, 1, -0.7, 2.5, 3, 0.5, '#7c808a'); for (const s of [1, -1]) { k.box('rock', s * 1.05, 1, 0.1, 0.4, 0.55, 1.4, '#7c808a'); } for (let i = 0; i < 9; i++) zbran(k, i * 2 + 1 - (i % 2), -1.5 + i * 0.375, 3 - Math.abs(i - 4) * 0.28, -0.85, 0, (4 - i) * 0.13, 1.1); k.solidBox(0, -0.1, 1.5, 1, 4); }); k.light(0, 6, TZ + 3, '#ffd0a0', 1.8, false); k.light(0, 6, -46, '#ffd0a0', 1.4, false); yield;
  });
}
export function* gladiotia(def) {
  const H = srovnaj(def, vyskaKraja('gladiotia'), true), smie = smieRast('gladiotia'); yield; const map = new CollisionMap({ bounds: { ...def.bounds, spoj: priechodKraja('gladiotia') }, height: H }), k = new Kit(map, 41), r = rng(17), Q = { x: 0, z: 0 }; yield;
  const dlazba = (x, z) => Math.max(smooth(-3, 1.5, Math.min(PX - Math.abs(x), z1 - z + 4, z - z0)), smooth(15, 11, Math.hypot(x, z - 27)), smooth(3.4, 2, pathDist(x, z, GLAD) + (fbm(x * 0.4, z * 0.4, 2) - 0.5) * 1.6));
  const ground = yield* teren({ size: ROZSAH.gladiotia, seg: 150, von: mimo('gladiotia'), height: podSuseda('gladiotia', H), layers: ['grass', 'cobble', 'rock', 'snow'], ...povrch('gladiotia', { trava: 0, cesta: 1, skala: 2 }, (x, z, ny, y) => { const c = dlazba(x, z), R = Math.hypot(x, z), s = Math.max(smooth(0.86, 0.7, ny), smooth(0.52, 0.68, fbm(x * 0.07 + 8, z * 0.07 + 8, 3)) * 0.8, smooth(70, 92, R) * 0.7) * (1 - c), n = smooth(0.5, 0.62, fbm(x * 0.05 + 70, z * 0.05 + 70, 3) + smooth(6, 26, y) * 0.3) * smooth(0.72, 0.9, ny) * (1 - c); return [(1 - c) * (1 - s) * (1 - n), c, s * (1 - n), n]; }, (c, x, z) => c.set('#ccd0c8')) }); yield;
  const at = (x, z, fn, yaw = 0) => k.at(x, H(x, z), z, yaw, fn); yield* mesto(k, at); yield* hradby(k); yield* nadvorie(k); yield* sien(k);
  // skaly okolo kotliny
  const zakaz = points(def); for (let i = 0; i < 130; i++) { if (i % 14 === 13) yield; const a = r() * TAU, d = 54 + r() * 40, x = Math.sin(a) * d, z = Math.cos(a) * d; doSveta('gladiotia', x, z, Q); if (pathDist(x, z, GLAD) < 4.5 || (Math.abs(x) < PX + 8 && z < 4) || !smie(x, z) || zakaz.some((p) => Math.hypot(p[0] - x, p[1] - z) < 4) || (def.homes ?? []).some((h) => Math.hypot(h.pos[0] - x, h.pos[1] - z) < 8) || Math.hypot(x + 52, z - 42) < 8) continue; const s = 0.4 + r() ** 2 * 2.6; at(x, z, () => k.rock(0, -0.2 * s, 0, s, { color: '#9a9ca2', flat: 1.05 }), r() * 6); }
  const L = [], G = []; for (let i = 0; i < 1600 && L.length < 120; i++) { const a = r() * TAU, d = 50 + r() * 62, x = Math.sin(a) * d, z = Math.cos(a) * d; doSveta('gladiotia', x, z, Q); if ((Math.abs(x) < PX + 9 && z < 5) || pathDist(x, z, GLAD) < 6 || !smie(x, z) || odKraja('gladiotia', Q.x, Q.z) > 26 || zakaz.some((p) => Math.hypot(p[0] - x, p[1] - z) < 4.5) || (def.homes ?? []).some((h) => Math.hypot(h.pos[0] - x, h.pos[1] - z) < 9) || Math.hypot(x + 52, z - 42) < 8 || L.some((t) => Math.hypot(t[0] - x, t[2] - z) < 3.6)) continue; L.push([x, H(x, z), z, 0.7 + r() * 0.8, r()]); if (d < 82) map.add({ x, z, r: 0.42, h: 6 }); } yield;
  for (let i = 0; i < 9000 && G.length < 2600; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 84, x = Math.sin(a) * d, z = Math.cos(a) * d; if (z < 5 && Math.abs(x) < PX + 4 || dlazba(x, z) > 0.2 || !smie(x, z)) continue; G.push([x, H(x, z), z, 0.45 + r() * 0.5, 0]); if (i % 1500 === 1499) yield; } yield;
  const M = yield* medzikraj(k, 'gladiotia', H); yield;
  return { map, kit: k, meshes: [ground, yield* stromy([...L, ...M.stromy], { snowy: '#dfe8f0' }), yield* trava(mimoDomov(def, [...G, ...M.trava]))] };
}
