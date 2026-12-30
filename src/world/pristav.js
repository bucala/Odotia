import * as THREE from 'three';
import { Kit, grass, liquid, mountains, stromy, teren, terrain, trava, trees } from './kit.js';
import { mimoDomov, srovnaj } from './pribytky.js';
import { HLADINA, MAJAK, ROZSAH, mimo, podSuseda, vyskaKraja } from './krajina.js';
import { medzikraj, smieRast } from './medzikraje.js';
import { povrch } from './povrch.js';
import { priechodKraja } from './svet.js';
import zony from '../data/zones.json' with { type: 'json' };
import { CollisionMap } from './CollisionMap.js';
import { TAU, fbm, lerp, rng, smooth } from '../core/math.js';

export { HLADINA, MAJAK };
/** Móla: [x, od z, do z, polovica šírky]. Po nich sa chodí nad hlbokou vodou. */
export const MOLA = [[-14, 3, -34, 1.9], [8, 3, -34, 1.9]], PALUBA = 0.42;
const DREVO = '#8a7256', TMAVE = '#5c4632';
/** Výška brehu bez mól. */
export const breh = srovnaj(zony.pristav, vyskaKraja('pristav'));
export function vyska(x, z) { const h = breh(x, z); for (const [a, b, c, w] of MOLA) if (Math.abs(x - a) < w + 0.1 && z < b && z > c - 0.2) return Math.max(h, PALUBA * smooth(b, b - 2.4, z) + 0.2 * (1 - smooth(b, b - 2.4, z))); return h; }

/** Trup lode: polovica valca zúžená k prove a zdvihnutá na koncoch. */
function trup(L, W, H, vnutro) {
  const g = new THREE.CylinderGeometry(1, 1, 1, 14, 16, true, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const t = p.getZ(i) * 2, q = t > 0 ? Math.pow(1 - Math.pow(t, 2.6), 0.75) : 1 - Math.pow(-t, 4) * 0.42, k = vnutro ? 0.9 : 1; p.setXYZ(i, p.getX(i) * W * q * k, p.getY(i) * H * (0.55 + q * 0.45) * k + Math.pow(Math.abs(t), 2.4) * H * (t > 0 ? 0.42 : 0.24), t * L / 2 * k); }
  if (vnutro) g.index.array.reverse(); g.computeVertexNormals(); return g;
}
const plachta = (w, h, b) => { const g = new THREE.PlaneGeometry(w, h, 8, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / w * 2, v = p.getY(i) / h + 0.5; p.setZ(i, (1 - u * u) * Math.sin(Math.min(1, v * 1.15) * Math.PI) * b); p.setX(i, p.getX(i) * (1 - v * 0.16)); } g.computeVertexNormals(); return g; };
function clnok(k, x, z, yaw, farba, { L = 4.6, plach, y = HLADINA } = {}) {
  k.at(x, y + 0.6, z, yaw, () => { k.add('wood', trup(L, 0.95, 0.72), 0, 0, 0, 0, 0, 0, farba); k.add('wood', trup(L, 0.95, 0.72, true), 0, 0.02, 0, 0, 0, 0, '#9a8060'); for (const a of [-0.9, 0.5]) k.box('wood', 0, -0.12, a, 1.6, 0.06, 0.3, DREVO); k.add('wood', new THREE.CylinderGeometry(0.03, 0.03, 3, 6), 0.35, 0.05, 0, 1.45, 0.3, 0, DREVO); if (plach) { k.cyl('wood', 0, -0.3, 0.7, 0.07, 0.05, 4.4, TMAVE, 7); k.add('flag', plachta(2, 2.7, 0.35), 0.1, 2.5, 0.75, 0, 0.5, 0, plach); } });
}
/** Pašerácka loď s čiernymi plachtami. */
function lod(k, x, z, yaw) {
  k.at(x, HLADINA + 1.7, z, yaw, () => {
    const L = 22, W = 3.1, H = 2.6; k.add('wood', trup(L, W, H), 0, 0, 0, 0, 0, 0, '#4a3628'); k.add('wood', trup(L, W, H, true), 0, 0.06, 0, 0, 0, 0, '#6a5038'); k.box('wood', 0, -0.75, -0.6, W * 1.75, 0.12, L * 0.8, '#7a6044'); k.box('wood', 0, -0.6, -L * 0.36, W * 1.55, 1.9, 4.2, '#54402e'); k.box('wood', 0, 1.3, -L * 0.36, W * 1.7, 0.14, 4.6, '#6a5038');
    for (const s of [1, -1]) k.box('glow', s * 0.8, 0.1, -L * 0.36 - 2.12, 0.6, 0.7, 0.05, '#ff9c3c', 0, { vary: 0.1 }); for (const [mz, h] of [[-2.4, 14], [4.6, 12]]) { k.cyl('wood', 0, -0.8, mz, 0.24, 0.12, h, TMAVE, 9); for (const [y, w] of [[h * 0.8, 5], [h * 0.36, 6.4]]) k.add('wood', new THREE.CylinderGeometry(0.07, 0.07, w, 6), 0, y, mz + 0.2, 0, 0, Math.PI / 2, TMAVE); k.add('flag', plachta(5.8, h * 0.4, 1.1), 0, h * 0.58, mz + 0.35, 0, 0, 0, '#17151c', { vary: 0.05 }); for (const s of [1, -1]) k.add('wood', new THREE.CylinderGeometry(0.02, 0.02, h * 0.85, 4), s * 1.3, h * 0.36, mz, 0, 0, s * 0.33, '#8a7a5c'); }
    k.add('wood', new THREE.CylinderGeometry(0.1, 0.05, 5, 7), 0, 1.6, L / 2 + 1, 1.2, 0, 0, TMAVE); k.light(0, 2.2, -L * 0.36 - 2, '#ff9a4a', 1.2, false);
  });
}
/** Sušiak na siete s plavákmi. */
function sietky(k, x, z, yaw) { k.at(x, breh(x, z), z, yaw, () => { for (const s of [1, -1]) k.box('wood', s * 1.7, 0, 0, 0.1, 2.1, 0.1, DREVO); k.box('wood', 0, 2, 0, 3.7, 0.08, 0.08, DREVO); for (let i = 0; i < 15; i++) k.box('flag', -1.6 + i * 0.228, 0.5 + Math.abs(Math.sin(i * 0.9)) * 0.35, 0.02, 0.018, 1.5 - Math.abs(Math.sin(i * 0.9)) * 0.35, 0.012, '#b0a888'); for (let j = 0; j < 7; j++) k.box('flag', 0, 0.85 + j * 0.18, 0.02, 3.3, 0.014, 0.012, '#a89e7c'); for (let i = 0; i < 5; i++) k.add('glow', new THREE.SphereGeometry(0.08, 10, 8), -1.4 + i * 0.7, 0.62, 0.08, 0, 0, 0, '#4aa0a8', { vary: 0.2 }); k.solidBox(0, 0, 1.8, 0.15, 2); }); }

export function* pristav(def) {
  const map = new CollisionMap({ bounds: { ...def.bounds, spoj: priechodKraja('pristav') }, height: vyska }), k = new Kit(map, 71), r = rng(808), at = (x, z, fn, yaw = 0) => k.at(x, breh(x, z), z, yaw, fn), cesta = (x, z) => Math.min(Math.abs(x) + (z < 2 ? 40 : 0), Math.abs(z - 10) + Math.max(0, Math.abs(x) - 34), ...MOLA.map(([a]) => Math.abs(x - a) + (z > 11 || z < 1 ? 40 : 0))); yield;
  const smie = smieRast('pristav'), ground = yield* teren({ size: ROZSAH.pristav, seg: 165, von: mimo('pristav'), layers: ['grass', 'cobble', 'rock', 'dirt'], height: podSuseda('pristav', breh), ...povrch('pristav', { trava: 0, cesta: 3, skala: 2 }, (x, z, ny) => { const h = breh(x, z), p = smooth(3.4, 2.2, cesta(x, z) + (fbm(x * 0.4, z * 0.4, 2) - 0.5) * 1.4), sk = Math.max(smooth(0.86, 0.7, ny), smooth(11, 8, Math.hypot(x - MAJAK[0], z - MAJAK[1])) * 0.8), pl = smooth(3, -1, z) * (1 - sk) * (1 - p) + smooth(0.1, -0.4, h) * (1 - sk) * 0; return [Math.max(0, 1 - p - sk - pl), p * (1 - sk), sk, Math.min(1, pl)]; }, (c, x, z) => { const s = smooth(5, -1, z); c.set('#ffffff').lerp(new THREE.Color('#f4dcae'), s * smooth(10, 14, Math.hypot(x - MAJAK[0], z - MAJAK[1]))); }) }); yield;
  // more nesmie pustiť do hĺbky nikoho okrem mól
  for (const [x0, x1, z0, z1] of [[-60, -16, -50, -13], [-12, 6, -50, -13], [10, 28, -50, -13], [28, 60, -50, -24.5], [48.5, 60, -26, -8], [-16.2, -11.8, -50, -34.4], [5.8, 10.2, -50, -34.4]]) map.add({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2, rot: 0, h: 60 }); yield;
  for (const [x, z0, z1, w] of MOLA) { const n = Math.floor((z0 - z1) / 0.46); for (let i = 0; i < n; i++) { const z = z0 - 0.3 - i * 0.46; k.box('wood', x + (r() - 0.5) * 0.08, vyska(x, z) - 0.1, z, w * 2 + r() * 0.2, 0.1, 0.42, ['#94806a', '#867058', '#a08c72'][i % 3], (r() - 0.5) * 0.02); } for (const s of [1, -1]) for (let z = z0 - 2; z > z1 - 1; z -= 5) { k.cyl('wood', x + s * (w + 0.08), -5, z, 0.17, 0.15, 6.1 + r() * 0.3, TMAVE, 9); k.add('wood', new THREE.TorusGeometry(0.19, 0.035, 6, 12), x + s * (w + 0.08), 0.85, z, Math.PI / 2, 0, 0, '#b8a478'); } k.at(x, PALUBA, z1 + 1, 0, () => { k.cyl('wood', -1.4, 0, 0, 0.07, 0.06, 2.6, TMAVE, 7); k.box('metal', -1.4, 2.5, 0, 0.3, 0.4, 0.3, '#3a3430'); k.light(-1.4, 2.7, 0, '#ffc060', 1.4, false); }); }
  clnok(k, -18.2, -16, 0.15, '#3a6a80'); clnok(k, -18.4, -23, -0.1, '#8a3a34', { plach: '#e4d8bc' }); clnok(k, -10, -19, 0.2, '#6a8a4a'); clnok(k, -9.8, -27, 0.05, '#c89a4a', { plach: '#d8c0a0' }); clnok(k, 4, -22, 0.1, '#5a5a7a'); clnok(k, -26, 0.4, 1.2, '#7a6248', { y: 0.1 }); clnok(k, 22, 2, 2.2, '#4a7a78', { y: 0.05 }); lod(k, 15.6, -24, 0); yield;
  // osada: lodenica; domčeky rybárov sú v zones.json (homes)
  at(-38, -1, () => { for (const s of [1, -1]) for (let i = 0; i < 4; i++) { k.box('wood', s * 3.2, 0, -4 + i * 2.7, 0.25, 4, 0.25, TMAVE); k.solid(s * 3.2, -4 + i * 2.7, 0.25, 4); } k.at(0, 0, 0, 0, () => k.roofGable(6.6, 9.4, 2.4, 4, 'roof', '#b0a498')); k.at(0, 0.9, 0, 0, () => { k.add('wood', trup(6.6, 1.3, 1), 0, 0.5, 0, 0, 0, 0, '#c0a070'); for (const a of [-1.8, 1.8]) k.box('wood', 0, -0.9, a, 1.6, 0.5, 0.25, TMAVE); }); k.solidBox(0, 0, 1.3, 3.2, 1.4); }); yield;
  // pníkový stôl pána Gelerta: doska na pni, dva nízke pníky a výhľad na more
  at(...STOL, () => { k.cyl('wood', 0, -0.1, 0, 0.42, 0.34, 0.82, '#6a4c32', 14); k.cyl('wood', 0, 0.68, 0, 0.62, 0.62, 0.08, '#a07c50', 28); k.box('wood', 0, 0.76, 0, 0.62, 0.035, 0.62, '#4a3448'); for (let i = 0; i < 36; i++) if ((Math.floor(i / 6) + i) % 2) k.box('wood', (i % 6 - 2.5) * 0.094, 0.793, (Math.floor(i / 6) - 2.5) * 0.094, 0.09, 0.006, 0.09, '#8a5aa8'); for (const [x, z, c] of [[1, 0, 0], [3, 0, 0], [2, 1, 0], [0, 1, 0], [2, 5, 1], [4, 5, 1], [1, 4, 1], [5, 4, 1]]) k.cyl('wood', (x - 2.5) * 0.094, 0.8, (z - 2.5) * 0.094, 0.036, 0.036, 0.024, c ? '#a878d0' : '#b8bcc8', 12); for (const z of [1.45, -1.45]) { k.cyl('wood', 0, -0.1, z, 0.34, 0.3, 0.56, '#7a5a3c', 14); k.cyl('wood', 0, 0.46, z, 0.31, 0.31, 0.02, '#b8925e', 20); k.solid(0, z, 0.3, 0.5); } k.cyl('stone', 0.46, 0.76, 0.3, 0.045, 0.035, 0.08, '#e8e0d0', 12); k.solid(0, 0, 0.6, 0.9); }); yield;
  for (const [x, z, y] of [[-24, 6.4, 0.1], [-4, 4.6, -0.1], [27, 6, 0.2]]) sietky(k, x, z, y); for (const [x, z, y, c] of [[-6, 15.5, Math.PI, '#2a6a7a'], [6.5, 15.8, Math.PI, '#a8443a']]) k.at(0, breh(x, z), 0, 0, () => k.stall(x, z, y, c)); yield;
  for (const [x, z, n] of [[-20.5, 11.5, 4], [11.5, 6, 3], [36, 16, 3], [-34, 6, 3]]) at(x, z, () => { for (let i = 0; i < n; i++) (i % 2 ? k.crate(Math.cos(i * 2) * 0.9, Math.sin(i * 2) * 0.9, 0.7, 0, i) : k.barrel(Math.cos(i * 2) * 0.9, Math.sin(i * 2) * 0.9)); }); yield;
  for (const [x, z] of [[-6.5, 6.8], [15, 8], [-28, 12.4], [31, 12.6], [3.6, 28]]) at(x, z, () => { k.cyl('wood', 0, 0, 0, 0.08, 0.06, 2.8, TMAVE, 7); k.box('wood', 0.3, 2.7, 0, 0.7, 0.07, 0.07, TMAVE); k.box('metal', 0.6, 2.25, 0, 0.26, 0.36, 0.26, '#3a3430'); k.light(0.6, 2.42, 0, '#ffc060', 1.3, false); k.solid(0, 0, 0.14, 2.6); }); yield;
  // pamätník rybára: rovnaká postava ako v Utopenej kaplnke, tu sa však díva domov
  at(0, 1.2, () => { k.cyl('stone', 0, -0.4, 0, 1.3, 1.15, 0.9, '#b8b4ac', 10); k.cyl('stone', 0, 0.5, 0, 0.3, 0.24, 1.25, '#8fa09c', 10); k.add('stone', new THREE.SphereGeometry(0.2, 14, 12), 0, 1.98, 0, 0, 0, 0, '#8fa09c'); k.cyl('stone', 0, 2.06, 0, 0.36, 0.12, 0.2, '#7f908c', 14); k.add('stone', new THREE.CylinderGeometry(0.07, 0.08, 0.7, 8), 0.32, 1.45, 0.15, 0.9, 0, 0.3, '#8fa09c'); k.add('glow', new THREE.OctahedronGeometry(0.12), 0.42, 1.3, 0.48, 0, 0, 0, '#ffd890'); k.solid(0, 0, 1.2, 2.2); }); yield;
  // maják
  at(MAJAK[0], MAJAK[1] - 2, () => { for (let i = 0; i < 6; i++) k.cyl(i % 2 ? 'plaster' : 'stone', 0, -1 + i * 2.7, 0, 2.7 - i * 0.17, 2.7 - (i + 1) * 0.17, 2.71, i % 2 ? '#a8483c' : '#e8e4dc', 24, { ao: i ? 0.1 : 0.35 }); k.solid(0, 0, 2.7, 17); k.cyl('stone', 0, 15, 0, 2.3, 2.5, 0.5, '#c8c0b4', 24); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; k.box('metal', Math.sin(a) * 2.35, 15.5, Math.cos(a) * 2.35, 0.06, 0.9, 0.06, '#4a4440'); } k.add('metal', new THREE.TorusGeometry(2.35, 0.05, 6, 40), 0, 16.4, 0, Math.PI / 2, 0, 0, '#4a4440'); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; k.box('metal', Math.sin(a) * 1.35, 15.5, Math.cos(a) * 1.35, 0.1, 2.1, 0.1, '#3a3632', a); } k.cyl('roof', 0, 17.6, 0, 1.8, 0.05, 1.7, '#7a4038', 20); k.box('wood', 0, 0, 2.66, 1.2, 2.2, 0.16, '#5a3a28'); k.window(0, 5, 2.4, 0, true, 0.7); k.window(0, 9.6, 2.1, 0, true, 0.6); }); yield;
  for (let i = 0; i < 26; i++) { const a = r() * TAU, d = 8.4 + r() * 3.4, x = MAJAK[0] + Math.sin(a) * d, z = MAJAK[1] + Math.cos(a) * d; if (z > -6 && Math.abs(x - 36) < 6) continue; k.rock(x, breh(x, z), z, 0.7 + r() * 1.1, { color: '#b8b4b0', solid: z > -20 }); } yield; for (let i = 0; i < 30; i++) { const x = -52 + r() * 80, z = -7 + r() * 8; if (MOLA.some(([a]) => Math.abs(a - x) < 3.4) || Math.abs(x) < 3 || Math.abs(x + 38) < 6) continue; k.rock(x, breh(x, z), z, 0.18 + r() * 0.3, { color: '#c8c0b4', solid: false }); }
  yield; const L = []; for (let i = 0; i < 260; i++) { const x = (r() - 0.5) * 170, z = 12 + r() * 76; if ((Math.abs(x) < 47 && z < 44) || (Math.abs(x) < 4.5 && z < 56) || !smie(x, z)) continue; L.push([x, breh(x, z), z, 0.6 + r() * 0.7, r()]); }
  const G = []; yield; for (let i = 0; i < 2600; i++) { if (i % 400 === 399) yield; const x = (r() - 0.5) * 104, z = 3 + r() * 46; if (cesta(x, z) < 3 || map.near(x, z).some((c) => c.r ? Math.hypot(x - c.x, z - c.z) < c.r : Math.abs(x - c.x) < c.hx && Math.abs(z - c.z) < c.hz)) continue; G.push([x, breh(x, z), z, 0.4 + r() * 0.6]); }
  { const M = yield* medzikraj(k, 'pristav', breh); L.push(...M.stromy); G.push(...M.trava); }
  const more = liquid(new THREE.PlaneGeometry(2600, 1420, 1, 1).rotateX(-Math.PI / 2), 'water'); more.position.set(0, HLADINA, -690); more.material.color.set('#12505e'); more.material.emissiveIntensity = 0.32; more.material.opacity = 0.93; more.receiveShadow = true; yield;
  const luc = new THREE.Mesh(new THREE.ConeGeometry(5.5, 60, 24, 1, true).translate(0, -30, 0).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying float vD; void main(){ vD=length(position)/60.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float vD; void main(){ gl_FragColor=vec4(vec3(1.,.86,.55)*.34*pow(1.-clamp(vD,0.,1.),1.6),1.); }' })); luc.position.set(MAJAK[0], breh(MAJAK[0], MAJAK[1] - 2) + 16.6, MAJAK[1] - 2); luc.visible = false; luc.frustumCulled = false; yield;
  const plamen = new THREE.Mesh(new THREE.SphereGeometry(0.6, 18, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.8, 0.9) })); plamen.position.copy(luc.position); plamen.visible = false; yield;
  return { map, kit: k, meshes: [ground, more, yield* stromy(mimoDomov(def, L, 1)), yield* trava(mimoDomov(def, G)), luc, plamen], majak: [luc, plamen] };
}

/** Kde stojí Gelertov stôl. */
export const STOL = [22.5, 10.5];
/** Aréna pamäti: kruh piesku, tribúny a na nich spomienky tých, čo tu bojovali pred nami. */
export function arena(def) {
  const map = new CollisionMap({ bounds: def.bounds }), k = new Kit(map, 72), r = rng(909), R = 18, S = '#d8ccb8';
  k.add('dirt', new THREE.CircleGeometry(R + 1, 64), 0, 0, 0, -Math.PI / 2, 0, 0, '#e8d0a0'); for (const [a, b] of [[R - 1.2, R - 1], [7.9, 8.05]]) k.add('stone', new THREE.RingGeometry(a, b, 72), 0, 0.015, 0, -Math.PI / 2, 0, 0, '#a89478', { vary: 0.1 });
  k.add('dirt', new THREE.RingGeometry(R + 9, 190, 48), 0, -0.6, 0, -Math.PI / 2, 0, 0, '#a89068');
  const N = 40; for (let i = 0; i < N; i++) { const a = (i + 0.5) / N * TAU, brana = Math.cos(a) > 0.975, W = (R + 0.6) * TAU / N + 0.12; k.at(0, 0, 0, a, () => {
    if (!brana) { k.box('stone', 0, 0, R + 0.6, W, 2.7, 1.1, S, 0, { ao: 0.35 }); k.box('stone', 0, 2.7, R + 0.55, W, 0.2, 1.4, '#e8dcc8'); } else k.box('stone', 0, 3.6, R + 0.6, W, 1.6, 1.3, S);
    for (let j = 0; j < 4; j++) k.box('stone', 0, (brana ? 4 : 0) + 0, R + 2.2 + j * 1.9, W * (1 + (1.6 + j * 1.9) / R), (brana ? -0.8 : 3.2) + j * 1.15, 1.9, j % 2 ? '#c8bca8' : '#d4c8b4', 0, { ao: 0.2 });
    if (i % 2 === 0) { k.cyl('stone', 0, 0, R + 10.4, 0.75, 0.65, 12, S, 10, { ao: 0.25 }); k.box('stone', 0, 12, R + 10.4, W * 3.3, 1, 1.6, '#e8dcc8'); k.box('stone', 0, 13, R + 10.4, 1, 1.1, 1, '#d4c8b4'); }
    if (i % 5 === 2) k.banner(0, 7.4, R + 10, Math.PI, i % 10 === 2 ? '#7a161a' : '#24487a'); }); }
  for (let i = 0; i < 4; i++) { const a = (i + 0.5) / 4 * TAU; k.at(Math.sin(a) * 15.6, 0, Math.cos(a) * 15.6, 0, () => { k.cyl('stone', 0, 0, 0, 0.6, 0.45, 1.1, '#a89c8c', 10); k.cyl('metal', 0, 1.1, 0, 0.3, 0.65, 0.4, '#3c3634', 14); k.light(0, 1.75, 0, '#ff9444', 2); k.solid(0, 0, 0.6, 1.6); }); }
  k.at(0, 0, GONG[1], 0, () => { k.cyl('stone', 0, 0, 0, 1.9, 1.7, 0.22, '#b8ac98', 24); for (const s of [1, -1]) k.box('wood', s * 1.25, 0.2, 0, 0.22, 3, 0.22, '#5a3a28'); k.box('wood', 0, 3.1, 0, 3.3, 0.24, 0.3, '#6a4630'); k.add('metal', new THREE.CylinderGeometry(0.95, 0.95, 0.1, 40).rotateX(Math.PI / 2), 0, 1.85, 0, 0, 0, 0, '#d8a040'); k.add('metal', new THREE.TorusGeometry(0.95, 0.07, 8, 40), 0, 1.85, 0, 0, 0, 0, '#b07c2c'); k.add('metal', new THREE.SphereGeometry(0.24, 16, 10).scale(1, 1, 0.5), 0, 1.85, 0.06, 0, 0, 0, '#f0c060'); for (const s of [1, -1]) k.box('flag', s * 0.6, 2.7, 0, 0.03, 0.45, 0.03, '#a89878'); k.solidBox(0, 0, 1.4, 0.25, 3); });
  const D = new THREE.InstancedMesh(new THREE.LatheGeometry([[0, 1.62], [0.09, 1.59], [0.13, 1.48], [0.1, 1.34], [0.06, 1.28], [0.24, 1.2], [0.29, 1.05], [0.24, 0.6], [0.33, 0]].map(([x, y]) => new THREE.Vector2(x, y)), 14), new THREE.MeshBasicMaterial({ color: '#7ab0ff', transparent: true, opacity: 0.17, depthWrite: false, blending: THREE.AdditiveBlending }), 210), M = new THREE.Matrix4(); for (let i = 0; i < 210; i++) { const j = i % 4, a = 0.24 + r() * (TAU - 0.48), d = R + 2.1 + j * 1.9, s = 0.85 + r() * 0.3; M.makeScale(s, s, s).setPosition(Math.sin(a) * d, 3.2 + j * 1.15, Math.cos(a) * d); D.setMatrixAt(i, M); } D.computeBoundingSphere();
  return { map, kit: k, meshes: [D, mountains({ seed: 12, r0: 260, height: 130, snow: 0.4, y: -20 })], divaci: D };
}
export const GONG = [0, -13];
