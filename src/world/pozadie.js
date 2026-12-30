import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mountains, terrain } from './kit.js';
import { LM, chodnikLM, prvySneh, zoSveta } from './svet.js';
import { poistiLes, vyskaLesa } from './medzikraj.js';
import { LES_PATHS, rimAt } from './forest.js';
import { pathDist } from './paths.js';
import { fbm, rng, smooth } from '../core/math.js';

const MX = -214, MZ = -26, B = { x: 0, z: 0 };
/** Hory okolo oboch krajov a jednoduché obrysy krajov, ktoré práve nestoja celé. Všetko je vo svetových súradniciach, preto sa pri prechode hranicou nič neposunie. */
export function pozadie() {
  poistiLes(); const group = new THREE.Group(), hory = [mountains({ seed: 8, r0: 205, height: 230, snow: 0.36, y: 6, dole: (x, z) => smooth(215, 180, Math.hypot(x - MX, z - MZ)) }), mountains({ seed: 21, r0: 145, height: 250, snow: 0.95, y: 4, dole: (x, z) => smooth(268, 236, Math.hypot(x + MX, z + MZ)) })];
  hory[1].position.set(MX, 0, MZ); const obrysy = { les: obrys('les'), mraz: obrys('mraz') }; group.add(...hory, obrysy.les, obrysy.mraz);
  return { group, obrysy, dispose() { group.traverse((o) => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); }); } };
}
/** Hrubý terén a smreky z dvoch kužeľov. Zblízka by to nestačilo, ale celý kraj stojí skôr, než k nemu hrdina príde. */
function obrys(id) {
  const les = id === 'les', g = new THREE.Group(), c = new THREE.Color(), sneh = new THREE.Color('#d8e2ee'), S = les ? 1 : -1, H = LM.hranica, mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
  const plat = (x0, x1, z0, z1, D, nizsie) => {
    const nx = Math.ceil((x1 - x0) / D), nz = Math.ceil((z1 - z0) / D), pos = [], col = [], ix = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 + (x1 - x0) * i / nx, z = z0 + (z1 - z0) * j / nz, n = fbm(x * 0.07 + 90, z * 0.07 + 90, 3); pos.push(x, vyskaLesa(x, z) - nizsie, z); if (les) c.set(chodnikLM(x, z) < 3 ? '#5a4a36' : '#3c4a28').lerp(sneh, smooth(-92, -112, x)); else c.set('#d6e2f2'); c.multiplyScalar(0.8 + n * 0.4); col.push(c.r, c.g, c.b); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); G.setIndex(ix); G.computeVertexNormals(); g.add(new THREE.Mesh(G, mat));
  };
  // pri priechode je zem z tých istých povrchov ako kraje a zachádza pod suseda, aby medzi nimi nebola škára; ďalej stačí hrubá
  const x0 = les ? H + 24 : -364, x1 = les ? 236 : H - 24, z0 = les ? -236 : -176, z1 = les ? 236 : 124, CX = H, CZ = -38, dnu = (x) => (x - H) * S; plat(x0, x1, z0, z1, les ? 7 : 5, 0.45); plat(Math.min(H - S, H + S * 25), Math.max(H - S, H + S * 25), z0, z1, 4, 0.45);
  const zem = terrain({ size: 104, seg: 54, von: (x, z) => dnu(x + CX) < -1.8 || dnu(x + CX) > 28, height: (x, z) => vyskaLesa(x + CX, z + CZ) - 0.05 - smooth(22, 28, dnu(x + CX)) * 0.6, weights: (x, z, ny) => { const X = x + CX, Z = z + CZ, sn = les ? prvySneh(X, fbm(X * 0.1, Z * 0.1, 2)) : 1, rk = smooth(0.84, 0.68, ny), p = smooth(2.2, 0.8, chodnikLM(X, Z)) * (les ? 1 - sn * 0.7 : 0.35) * (1 - rk); return [(1 - sn) * (1 - rk) * (1 - p), p, rk, sn * (1 - rk) * (1 - p)]; }, layers: les ? ['grass', 'trail', 'rock', 'snow'] : ['grass', 'dirt', 'rock', 'snow'], tint: les ? undefined : (q) => q.set('#e6eefa') });
  zem.position.set(CX, 0, CZ); zem.traverse((o) => { delete o.userData.tile; }); g.add(zem); // vždy podrobná, je malá
  const r = rng(les ? 401 : 402), L = [], stred = les ? [0, 0] : [MX, MZ]; for (let i = 0; i < 4000 && L.length < (les ? 520 : 380); i++) { const x = x0 + r() * (x1 - x0), z = (les ? -236 : -176) + r() * (les ? 472 : 300), d = Math.hypot(x - stred[0], z - stred[1]); if (d > (les ? rimAt(x, z) + 34 : 122) || chodnikLM(x, z) < 6 || (les && (Math.hypot(x - 52, z) < 27 || Math.hypot(x + 46, z + 42) < 20 || pathDist(x, z, LES_PATHS) < 4)) || Math.abs(x - H) < 22) continue; if (!les) { zoSveta('mraz', x, z, B); if (Math.hypot(B.x - 24, B.z - 4) < 22 || Math.hypot(B.x + 12, B.z + 50) < 20) continue; } L.push([x, z, 0.8 + r() * 0.55]); }
  const kuzel = (R, h, y) => new THREE.ConeGeometry(R, h, 6, 1, true).translate(0, y, 0), T = mergeGeometries([kuzel(2.1, 4.4, 3.4), kuzel(1.35, 3.8, 6.4)]), m = new THREE.InstancedMesh(T, new THREE.MeshStandardMaterial({ roughness: 1 }), L.length), M = new THREE.Matrix4(); L.forEach(([x, z, s], i) => { m.setMatrixAt(i, M.makeScale(s, s, s).setPosition(x, vyskaLesa(x, z) - 0.4, z)); c.set(les ? '#22341c' : '#74898c').multiplyScalar(0.8 + r() * 0.4); m.setColorAt(i, c); }); m.computeBoundingSphere(); g.add(m); return g;
}
