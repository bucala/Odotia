import * as THREE from 'three';
import { CollisionMap } from './CollisionMap.js';
import { Kit, grass, mountains, terrain, trees } from './kit.js';
import { TAU, fbm, rng, smooth } from '../core/math.js';

/** Kto kde v kruhu sedí. Prázdna, machom porastená stolička je hneď vedľa predsedníčky. */
export const MIESTA = ['folokto', 'mach', 'majster_to', 'epolea', 'caltik', 'jagan', 'damagnusa', 'ubrantal', 'fatamorgana'];
export const KRUH = 5.9, SEDAK = 0.5;
/** Poloha stoličky a uhol, ktorým sa pozerá do stredu. `von` je posun od stredu. */
export const stolicka = (i, von = 0) => { const a = Math.PI + (i / MIESTA.length) * TAU; return { x: Math.sin(a) * (KRUH + von), z: Math.cos(a) * (KRUH + von), yaw: a + Math.PI }; };
/** Palica stojí po pravici každej stoličky; Ubrantalova siaha najvyššie. */
export const palica = (i) => { const s = stolicka(i, 0.1), c = Math.cos(s.yaw), n = Math.sin(s.yaw); return { x: s.x - c * 0.86, z: s.z + n * 0.86, h: MIESTA[i] === 'ubrantal' ? 3 : 2.15 }; };
const FARBY = ['#9ab8ff', '#a8f07a', '#ffffff', '#8af0b0', '#ffe08a', '#c8d8f0', '#ff9a4a', '#ffb84a', '#c89aff'], dark = { vary: 0 };

/** Sieň Najvyššieho rádu: deväť kamenných stoličiek v kruhu medzi prastarými stromami, strop tvorí nočná obloha. */
export function rad(def) {
  const map = new CollisionMap({ bounds: def.bounds }), k = new Kit(map, 501), r = rng(909), S = '#a4a8b0', H = (x, z) => { const d = Math.hypot(x, z); return smooth(9.6, 15, d) * 0.5 + (fbm(x * 0.09 + 20, z * 0.09 + 20) - 0.5) * 3.2 * smooth(11, 26, d); };
  const ground = terrain({ size: 200, seg: 110, layers: ['grass', 'cobble', 'dirt', 'rock'], height: (x, z) => H(x, z) - smooth(8.2, 7.6, Math.hypot(x, z)) * 0.06, weights: (x, z) => { const d = Math.hypot(x, z) + (fbm(x * 0.5 + 9, z * 0.5 + 9) - 0.5) * 1.4, c = smooth(8.6, 7.8, d), t = smooth(11.5, 9, d) * (1 - c) * 0.7; return [1 - c - t, c, t, 0]; } });
  // podlaha: sústredné kruhy a lúč ku každej stoličke
  k.add('stone', new THREE.CylinderGeometry(7.7, 7.9, 0.14, 72), 0, -0.05, 0, 0, 0, 0, '#8d929c'); for (const [a, w, c] of [[7.2, 0.07, '#7a9ad8'], [4.6, 0.05, '#7a9ad8'], [2.1, 0.06, '#c8b070']]) k.add('glow', new THREE.RingGeometry(a, a + w, 80), 0, 0.028, 0, -Math.PI / 2, 0, 0, c, dark);
  for (let i = 0; i < 9; i++) { const { yaw } = stolicka(i); k.at(0, 0.026, 0, yaw + Math.PI, () => { k.add('glow', new THREE.PlaneGeometry(0.035, 2.3), 0, 0, 3.4, -Math.PI / 2, 0, 0, '#6a86c0', dark); k.add('glow', new THREE.RingGeometry(0.2, 0.24, 6), 0, 0.002, 1.75, -Math.PI / 2, 0, 0, '#c8b070', dark); }); }
  // stoličky: hrubo tesaný kameň, každá s iným znakom na operadle
  MIESTA.forEach((id, i) => {
    const s = stolicka(i), mach = id === 'mach', C = mach ? '#7f8a72' : S; k.at(s.x, 0, s.z, s.yaw, () => {
      k.box('stone', 0, 0, -0.08, 1.02, 0.12, 0.98, '#8a8f98'); k.box('stone', 0, 0.12, -0.02, 0.84, SEDAK - 0.12, 0.72, C, 0, { ao: 0.35 }); for (const q of [1, -1]) { k.box('stone', q * 0.47, 0.12, -0.04, 0.17, 0.72, 0.76, C, 0, { ao: 0.3 }); k.add('stone', new THREE.SphereGeometry(0.115, 14, 10), q * 0.47, 0.88, 0.3, 0, 0, 0, C); }
      const h = id === 'folokto' ? 2.25 : mach ? 1.12 : 1.85, sh = new THREE.Shape(); sh.moveTo(-0.53, 0); sh.lineTo(0.53, 0); sh.lineTo(0.5, h * 0.72); sh.quadraticCurveTo(0.4, h * 0.95, 0, h); sh.quadraticCurveTo(-0.4, h * 0.95, -0.5, h * 0.72); k.add('stone', new THREE.ExtrudeGeometry(sh, { depth: 0.17, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 2 }), 0, 0.12, -0.52, 0, 0, 0, C, { ao: 0.3 });
      if (!mach) { k.add('metal', new THREE.TorusGeometry(0.15, 0.014, 8, 28), 0, h - 0.24, -0.31, 0, 0, 0, '#c8b070'); k.add('glow', new THREE.CircleGeometry(0.075, 3 + i), 0, h - 0.24, -0.318, 0, 0, i, FARBY[i], dark); }
      else for (let j = 0; j < 300; j++) { const f = r(), x = (r() - 0.5) * 1.05, [y, z] = f < 0.4 ? [SEDAK + 0.01, (r() - 0.5) * 0.66] : f < 0.75 ? [0.6 + r() * 0.62, -0.315] : [0.86, -0.36 + r() * 0.66], xx = f >= 0.75 ? Math.sign(x) * (0.42 + r() * 0.1) : x * (y > 1.5 ? 0.7 : 0.9); k.add('flag', new THREE.IcosahedronGeometry(0.03 + r() * 0.04, 1).scale(1.3, 0.42, 1.3), xx, y, z, r(), r() * 3, r(), ['#4a6a2c', '#5f8238', '#3c5626'][j % 3], { vary: 0.35 }); }
      k.solidBox(0, -0.1, 0.55, 0.5, 1.9);
    });
    if (mach) return; const p = palica(i); k.cyl('stone', p.x, 0, p.z, 0.17, 0.13, 0.2, '#8a8f98', 10); k.cyl('wood', p.x, 0.1, p.z, 0.032, 0.026, p.h - 0.25, ['#5f4630', '#6a4a2c', '#4a3628'][i % 3], 8); for (const q of [0, 2.1, 4.2]) k.add('wood', new THREE.TorusGeometry(0.085, 0.014, 6, 12, 2.2), p.x, p.h - 0.09, p.z, 0, q, 1.9, '#5f4630');
  });
  // prastaré stromy: hrubé kmene, konáre sa nad sieňou takmer dotýkajú, obloha ostáva otvorená
  for (let i = 0; i < 11; i++) {
    const a = (i + 0.5) / 11 * TAU + (r() - 0.5) * 0.12, d = 11.4 + r() * 2.2, x = Math.sin(a) * d, z = Math.cos(a) * d, y = H(x, z) - 0.4, R = 0.95 + r() * 0.5, h = 11 + r() * 4, lean = 1.4 + r(), B = ['#6a5644', '#5c4c3e', '#75614c'][i % 3];
    k.at(x, y, z, a + Math.PI, () => {
      const P = [[0, 0, 0], [0.15, h * 0.3, 0.1], [-0.2, h * 0.65, lean * 0.4], [0.1, h, lean]], g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map((q) => new THREE.Vector3(...q))), 22, R, 14), p = g.attributes.position; for (let j = 0; j < p.count; j++) { const ring = Math.floor(j / 15), t = ring / 22, c = Math.cos((j % 15) / 14 * TAU * 4 + i) * 0.09 * (1 - t), q = (1 - t * 0.68) * (1 + Math.exp(-t * 16) * 0.75) + c, C = new THREE.CatmullRomCurve3(P.map((v) => new THREE.Vector3(...v))).getPointAt(t); p.setXYZ(j, C.x + (p.getX(j) - C.x) * q, C.y + (p.getY(j) - C.y) * q, C.z + (p.getZ(j) - C.z) * q); } g.computeVertexNormals(); k.add('bark', g, 0, 0, 0, 0, 0, 0, B, { ao: 0.3 });
      for (let j = 0; j < 6; j++) { const b = j / 6 * TAU + r(), l = R * (2 + r() * 0.8); k.add('bark', new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(Math.sin(b) * R * 0.7, 0.9, Math.cos(b) * R * 0.7), new THREE.Vector3(Math.sin(b) * R * 1.5, 0.42, Math.cos(b) * R * 1.5), new THREE.Vector3(Math.sin(b + 0.2) * l, 0.1, Math.cos(b + 0.2) * l)]), 8, 0.2 + r() * 0.1, 7), 0, 0, 0, 0, 0, 0, B); }
      for (let j = 0; j < 7; j++) { const b = (r() - 0.5) * 3.6, l = 3.4 + r() * 2.6, y0 = h * (0.58 + j * 0.06), e = [Math.sin(b) * l, y0 + 1.4 + r() * 2.2, lean * 0.5 + Math.cos(b) * l]; k.add('bark', new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, y0, lean * 0.4), new THREE.Vector3(e[0] * 0.5, y0 + 0.5, e[2] * 0.5), new THREE.Vector3(...e)]), 9, 0.17, 7), 0, 0, 0, 0, 0, 0, B); for (let m = 0; m < 26; m++) { const q = r() * TAU, v = Math.sqrt(r()) * 1.9, X = e[0] + Math.cos(q) * v, Z = e[2] + Math.sin(q) * v; k.add('flag', new THREE.OctahedronGeometry(0.42 + r() * 0.3).scale(0.75, 0.16, 1.1), X, e[1] + (r() - 0.45) * 1.5, Z, (r() - 0.5) * 1.6, r() * 6, (r() - 0.5) * 1.2, ['#3f5f3a', '#4d7044', '#33502f'][m % 3], { vary: 0.35 }); } }
      if (i % 2) { k.add('metal', new THREE.TorusGeometry(0.16, 0.012, 6, 18), 0.2, 3.6, R + 0.55, 0, 0, 0, '#a89050'); k.add('glow', new THREE.SphereGeometry(0.13, 12, 10), 0.2, 3.35, R + 0.55, 0, 0, 0, '#ffd890', dark); k.light(0.2, 3.3, R + 0.8, '#ffc878', 1.5, false); }
    }); k.solid(x, z, R * 1.35, 9);
  }
  k.light(0, 4.6, 0, '#b8ccff', 3.4, false); for (let i = 0; i < 26; i++) { const a = r() * TAU, d = 8.4 + r() * 3; k.rock(Math.sin(a) * d, H(Math.sin(a) * d, Math.cos(a) * d) - 0.1, Math.cos(a) * d, 0.18 + r() * 0.3, { solid: false, color: '#7a8272' }); }
  // drobné modré kvety a huby medzi koreňmi svietia do tmy
  for (let i = 0; i < 90; i++) { const a = r() * TAU, d = 8.9 + r() * 6, x = Math.sin(a) * d, z = Math.cos(a) * d; k.add('glow', new THREE.SphereGeometry(0.035 + r() * 0.03, 7, 5), x, H(x, z) + 0.12 + r() * 0.1, z, 0, 0, 0, i % 3 ? '#6aa8ff' : '#a8ffd0', dark); }
  const list = [], gr = []; for (let i = 0; i < 170; i++) { const a = r() * TAU, d = 19 + r() * 62, x = Math.cos(a) * d, z = Math.sin(a) * d; list.push([x, H(x, z), z, 0.85 + r() * 0.9, r()]); } for (let i = 0; i < 1500; i++) { const a = r() * TAU, d = 8.6 + r() * 13, x = Math.cos(a) * d, z = Math.sin(a) * d; gr.push([x, H(x, z), z, 0.4 + r() * 0.55]); }
  // hlavice palíc sú zvlášť, aby sa dali rozsvietiť
  const hlavy = MIESTA.map((id, i) => { if (id === 'mach') return null; const p = palica(i), m = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0).scale(0.85, 1.35, 0.85), new THREE.MeshBasicMaterial({ color: FARBY[i] })); m.material.color.multiplyScalar(0.35); m.position.set(p.x, p.h, p.z); m.userData.farba = FARBY[i]; return m; });
  const out = { map, kit: k, meshes: [ground, trees(list), grass(gr), mountains({ seed: 33, r0: 170, height: 95, snow: 0.35, y: -30 }), ...hlavy.filter(Boolean)], fireflies: '#a8d8ff' }; out.palice = hlavy; return out;
}
