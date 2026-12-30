import * as THREE from 'three';
import { clamp } from '../core/math.js';
import { Kit } from './kit.js';
import { PRIEHLAD, prederav } from './priehlad.js';
import { DIM, Spiral, wedge } from './veza.js';

const TAU = Math.PI * 2, dummy = { add() {} }, { RO, RI, RC, RB, TURNS, FLAT, DOOR, GAP, HOLE, WELL } = DIM, SPAN = TAU * TURNS, STEP = TAU / 24, HORE = 3.3;
const valec = (k, mat, r0, r1, h, y, c, a = 0, l = TAU, dnu = false) => { const g = new THREE.CylinderGeometry(r1, r0, h, 40, 1, true, a, l), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * l * r0, u.getY(i) * h); if (dnu) { const ix = [...g.index.array]; for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; g.setIndex(ix); g.computeVertexNormals(); } k.add(mat, g, 0, y + h / 2, 0, 0, 0, 0, c, { uv: false }); };

/** Maják zvonka patrí ku kraju, aby ho bolo vidno aj z diaľky a od susedov. */
export function majakZvonka(def) {
  const sp = new Spiral(def), T = sp.top, gd = sp.a0 + DOOR, half = GAP / RO, k = new Kit(dummy, 351), B = T / 6, R = (y) => RO - 0.16 * y / T;
  valec(k, 'stone', RO + 0.12, RO + 0.05, 1.7, -1.7, '#c8c0b4'); valec(k, 'plaster', R(0), R(2.3), 2.3, 0, '#e8e4dc', gd + half, TAU - half * 2); valec(k, 'plaster', R(2.3), R(B * 2), B * 2 - 2.3, 2.3, '#a8483c'); for (let i = 2; i < 6; i++) valec(k, 'plaster', R(i * B), R((i + 1) * B), B, i * B, i % 2 ? '#a8483c' : '#e8e4dc');
  k.at(Math.sin(gd) * RO, 0, Math.cos(gd) * RO, gd, () => { for (const s of [1, -1]) k.box('stone', s * (GAP + 0.1), -0.3, -0.08, 0.3, 2.5, 0.5, '#c8c0b4'); k.box('stone', 0, 2.15, -0.08, GAP * 2 + 0.7, 0.32, 0.55, '#c8c0b4'); k.box('stone', 0, -0.3, 0.5, 2.1, 0.32, 1.1, '#b8b0a4'); k.box('metal', 0, 2.62, 0.16, 0.5, 0.5, 0.06, '#d8b050'); });
  for (const [i, y] of [3.4, 6, 8.6, 11].entries()) { const a = gd + i * 1.9 + 0.5; k.at(Math.sin(a) * R(y), 0, Math.cos(a) * R(y), a, () => k.window(0, y, 0.02, 0, true, 0.62)); }
  k.cyl('stone', 0, T - 0.75, 0, RO - 0.1, RB + 0.4, 0.55, '#c8c0b4', 40);
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; k.box('metal', Math.sin(a) * (RB + 0.26), T, Math.cos(a) * (RB + 0.26), 0.05, 1, 0.05, '#4a4440'); } for (const y of [0.5, 1]) k.add('metal', new THREE.TorusGeometry(RB + 0.26, 0.04, 6, 48), 0, T + y, 0, Math.PI / 2, 0, 0, '#4a4440');
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU; k.box('metal', Math.sin(a) * (RB + 0.1), T, Math.cos(a) * (RB + 0.1), 0.1, HORE, 0.1, '#3a3632', a); }
  k.add('roof', new THREE.ConeGeometry(RB + 0.75, 2.5, 24, 1, true), 0, T + HORE + 1.25, 0, 0, 0, 0, '#7a4038'); k.add('wood', new THREE.CylinderGeometry(RB + 0.5, RB + 0.5, 0.08, 24), 0, T + HORE + 0.03, 0, 0, 0, 0, '#5a4030'); k.add('metal', new THREE.SphereGeometry(0.22, 14, 10), 0, T + HORE + 2.6, 0, 0, 0, 0, '#c89a48');
  const g = k.finish(dummy); g.position.set(sp.x, sp.y0, sp.z); return g;
}
/** Vnútro majáka: točité schody ako v kostolnej veži a hore ochodza okolo lampy. `zona.vez` je plášť, ktorý sa pri výstupe prestane kresliť. */
export function buildMajak(scene, def, lights, zona) {
  const sp = new Spiral(def), { x, z, y0, top: T, a0 } = sp, all = [], piece = (fn, seed) => { const k = new Kit(dummy, seed); fn(k); const g = k.finish(scene); g.position.set(x, y0, z); all.push(g); return [g, k]; }, gd = a0 + DOOR, half = GAP / RO;
  const [inner, ik] = piece((k) => {
    k.add('stone', new THREE.CylinderGeometry(RO, RO, 0.3, 32), 0, -0.13, 0, 0, 0, 0, '#c8c0b4'); valec(k, 'plaster', RI, RI, 2.3, 0, '#dcd8cc', gd + half, TAU - half * 2, true); valec(k, 'plaster', RI, RI, T - 2.5, 2.3, '#dcd8cc', 0, TAU, true); k.cyl('stone', 0, 0, 0, RC, RC, T - 0.2, '#d4ccc0', 16); k.add('stone', wedge(RC, RI, a0 - 0.05, a0, 0, 3), 0, 0, 0, 0, 0, 0, '#c8bcac');
    for (let i = 0; i < 5; i++) { const t = FLAT + 1.4 + i * SPAN / 6.2, a = t + a0; k.at(Math.sin(a) * (RI - 0.14), sp.rise(t) + 1.9, Math.cos(a) * (RI - 0.14), a, () => { k.box('metal', 0, -0.2, 0, 0.2, 0.34, 0.2, '#3a3430'); k.light(0, 0, 0, '#ffc070', 1, true); }); }
    for (let i = 0; i < 7; i++) { const t = FLAT + 2.4 + i * SPAN / 8.5, a = t + a0; k.at(Math.sin(a) * (RI - 0.05), sp.rise(t) + 1.5, Math.cos(a) * (RI - 0.05), a, () => { if (i % 2) { k.add('metal', new THREE.TorusGeometry(0.3, 0.04, 8, 28), 0, 0, 0, 0, 0, 0, '#c89a48'); k.add('glow', new THREE.CircleGeometry(0.28, 24), 0, 0, -0.01, 0, Math.PI, 0, '#a8d0e8'); } else { k.box('wood', 0, -0.3, 0, 0.85, 0.6, 0.05, '#6a4c34'); k.box('plaster', 0, -0.25, -0.03, 0.75, 0.5, 0.02, '#e8d8b0'); } }); }
  }, 352);
  const [stairs] = piece((k) => { const flat = Math.ceil(FLAT / STEP); for (let i = 0; i < flat; i++) k.add('wood', wedge(RC, RI, a0 + i * FLAT / flat, a0 + (i + 1) * FLAT / flat, -0.1, 0.03), 0, 0, 0, 0, 0, 0, '#8a7256'); for (let i = 0; i < TURNS * 24; i++) { const h = (i + 1) * T / (TURNS * 24); k.add('wood', wedge(RC, RI, a0 + FLAT + i * STEP, a0 + FLAT + (i + 1) * STEP + 0.012, h - 0.2, h - 0.02), 0, 0, 0, 0, 0, 0, i % 2 ? '#9a8262' : '#8a7256'); } }, 353);
  const [loft] = piece((k) => {
    for (const [r0, r1, a, b, c] of [[WELL, RB + 0.35, 0, TAU / 2, '#b8a888'], [WELL, RB + 0.35, TAU / 2, TAU, '#b8a888'], [0.05, WELL, a0 + FLAT, a0 + FLAT + TAU - HOLE, '#a89878']]) k.add('wood', wedge(r0, r1, a, b, T - 0.18, T, 18), 0, 0, 0, 0, 0, 0, c);
    const from = a0 + FLAT - HOLE + 0.05, to = a0 + FLAT - 0.62; for (let i = 0; i <= 9; i++) { const a = from + (to - from) * i / 9; k.cyl('metal', Math.sin(a) * (WELL + 0.06), T, Math.cos(a) * (WELL + 0.06), 0.028, 0.022, 0.95, '#4a4642', 7); } for (const y of [0.5, 0.95]) k.add('metal', new THREE.TorusGeometry(WELL + 0.06, 0.026, 6, 36, to - from).rotateX(Math.PI / 2).rotateY(from - Math.PI / 2 + (to - from)), 0, T + y, 0, 0, 0, 0, '#4a4642');
    // lampa: železný stojan a prstence šošoviek
    k.cyl('metal', 0, T, 0, 0.46, 0.34, 0.9, '#4a4440', 12); k.cyl('metal', 0, T + 0.88, 0, 0.62, 0.62, 0.08, '#c89a48', 24); for (let i = 0; i < 7; i++) { const u = (i - 3) / 3; k.add('metal', new THREE.TorusGeometry(0.74 - u * u * 0.26, 0.03, 6, 32).rotateX(Math.PI / 2), 0, T + 1.75 + u * 0.68, 0, 0, 0, 0, i % 2 ? '#a8d8e8' : '#c89a48'); } for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; k.cyl('metal', Math.sin(a) * 0.7, T + 0.9, Math.cos(a) * 0.7, 0.025, 0.025, 1.7, '#c89a48', 6); }
  }, 354);
  const lamps = ik.lights.map((l) => { const o = { ...l, pos: l.pos.clone().add(new THREE.Vector3(x, y0, z)), off: true }; lights.push(o); return o; }), plast = zona?.vez, mesh = stairs.children[0], total = mesh.geometry.index?.count ?? 0; prederav(inner, ['stone', 'plaster']); prederav(stairs); prederav(loft);
  return {
    sp, bell: new THREE.Vector3(x, y0 + T + 1.75, z), sills: [],
    /** Pri výstupe sa plášť nekreslí a horné oblúky schodov sa schovajú, aby kamera videla na hrdinu. */
    show(y, p) { PRIEHLAD.sila.value = p ? 1 : 0; if (p) PRIEHLAD.hrud.value.set(p.x, p.y + 1.05, p.z); const cut = y !== null && y < T - 0.75; if (cut !== this.cut) { this.cut = cut; if (plast) plast.visible = !cut; for (const l of lamps) l.off = !cut; } if (cut) { const n = clamp((y / T * TURNS * 24 + 26) / (TURNS * 24 + 5), 0, 1); mesh.geometry.setDrawRange(0, Math.floor(total * n / 3) * 3); } else mesh.geometry.setDrawRange(0, Infinity); },
    dispose() { PRIEHLAD.sila.value = 0; if (plast) plast.visible = true; for (const g of all) { scene.remove(g); g.traverse((o) => o.geometry?.dispose()); } },
  };
}
