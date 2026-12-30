import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import ZONY from '../data/zones.json' with { type: 'json' };
import { Kit, liquid, terrain } from './kit.js';
import { KRAJE, KU_MORU, LM, SVET, chodnikLM, chodnikSveta, doSveta, komuPatri, odKraja, prvySneh, vSvete, zaKrajom, zima, zoSveta } from './svet.js';
import { HLADINA, MAJAK, ROZSAH, odMora, podiely, vyskaSveta } from './krajina.js';
import { povrch } from './povrch.js';
import { palma } from './zahar.js';
import { vyska as vyskaOstrova } from './ostrov.js';
import { odVenca, veniec } from './veniec.js';
import { LES_PATHS } from './forest.js';
import { strechaC, pagoda } from './cina.js';
import { PALAC, PEVNOST, RISA, pathDist } from './paths.js';
import { TAU, fbm, rng, smooth } from '../core/math.js';

const A = { x: 0, z: 0 }, C = new THREE.Color(), D = new THREE.Color(), SNEH = new THREE.Color('#d6e2f2'), CESTA = new THREE.Color('#5a4a36'), SKALA = new THREE.Color('#5e5852'), PIESOK = new THREE.Color('#c8a874');
const ZEM = { les: '#3c4a28', mraz: '#d6e2f2', mesto: '#4c5630', hrad: '#48463c', baziny: '#434a26', pust: '#cfa866', pristav: '#5e5a3e', gladiotia: '#6a6a66', bezmena: '#b88a5e' }, FARBY = KRAJE.map((id) => new THREE.Color(ZEM[id]));
/** Farba hrubej zeme: zmieša sa z krajov, skala je na svahu, piesok pri mori. */
function farba(X, Z, h, sklon) { const P = podiely(X, Z); C.setRGB(0, 0, 0); for (let i = 0; i < P.length; i++) { C.r += FARBY[i].r * P[i]; C.g += FARBY[i].g * P[i]; C.b += FARBY[i].b * P[i]; } C.lerp(SKALA, smooth(0.35, 0.8, sklon) * (1 - P[5])); if (X < -80) C.lerp(SNEH, smooth(-92, -112, X) * zima(X, Z)); const m = odMora(X, Z); if (m < 22) C.lerp(PIESOK, smooth(20, 4, m)); if (chodnikSveta(X, Z) < 3) C.lerp(CESTA, 0.7); return C.multiplyScalar(0.8 + fbm(X * 0.07 + 90, Z * 0.07 + 90, 3) * 0.4); }

/** Sieť po bodoch: `kde` povie svetovú polohu, `smie` či štvorček vôbec stavať. */
function siet(nx, nz, kde, smie, nizsie, mat) {
  const W = nx + 1, pos = new Float32Array(W * (nz + 1) * 3), col = new Float32Array(pos.length), ix = []; for (let j = 0, k = 0; j <= nz; j++) for (let i = 0; i <= nx; i++, k += 3) { kde(i / nx, j / nz, A); pos[k] = A.x; pos[k + 2] = A.z; pos[k + 1] = vyskaSveta(A.x, A.z) - nizsie; }
  for (let j = 0, k = 0; j <= nz; j++) for (let i = 0; i <= nx; i++, k += 3) { const a = (j * W + Math.min(nx, i + 1)) * 3, b = (Math.min(nz, j + 1) * W + i) * 3, s = Math.max(Math.abs(pos[a + 1] - pos[k + 1]) / (Math.hypot(pos[a] - pos[k], pos[a + 2] - pos[k + 2]) || 1), Math.abs(pos[b + 1] - pos[k + 1]) / (Math.hypot(pos[b] - pos[k], pos[b + 2] - pos[k + 2]) || 1)); farba(pos[k], pos[k + 2], pos[k + 1], s); col[k] = C.r; col[k + 1] = C.g; col[k + 2] = C.b; }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { kde((i + 0.5) / nx, (j + 0.5) / nz, A); if (!smie(A.x, A.z)) continue; const a = j * W + i, b = a + W; ix.push(a, b, a + 1, a + 1, b, b + 1); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(pos, 3)); G.setAttribute('color', new THREE.BufferAttribute(col, 3)); G.setIndex(ix); G.computeVertexNormals(); const m = new THREE.Mesh(G, mat); m.receiveShadow = false; return m;
}
/** Leží bod v štvorci, ktorý si kraj stavia sám? `o` je zmenšenie štvorca. */
function vStvorci(id, X, Z, o = 0) { zoSveta(id, X, Z, A); return Math.max(Math.abs(A.x), Math.abs(A.z)) < ROZSAH[id] / 2 - o; }
const T = { g: null };
/** Vzdialená zem a stromy v opare celkom nezmiznú, inak by boli bledšie než skaly za nimi. */
const opar = (m) => { m.customProgramCacheKey = () => 'odotia-pozadie'; m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <fog_fragment>', '#ifdef USE_FOG\n float fogFactor=min(.74,1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth)); gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,fogFactor);\n#endif'); }; return m; };
/** Poschodie smreka: hviezdicovito rozstrapatené vetvy, ktoré na koncoch ovísajú. */
const poschodie = (R, h, y, o) => { const p = [], n = 10; for (let i = 0; i < n; i++) for (const [a, r, v] of [[0, 0, h], [i + 1, 1, 0], [i, 1, 0]]) { const u = (a + o) / n * 6.283, q = r * R * (a % 2 ? 0.62 : 1); p.push(Math.sin(u) * q, y + v - (r && a % 2 ? -h * 0.16 : 0), Math.cos(u) * q); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p.flatMap((_, i) => (i % 9 ? [] : [p[i], p[i + 1], p[i + 2], p[i + 6], p[i + 7], p[i + 8], p[i + 3], p[i + 4], p[i + 5]])), 3)); g.computeVertexNormals(); return g; };
const smrek = () => (T.g ??= mergeGeometries([[2.25, 2.7, 0.9, 0], [1.9, 2.5, 2.5, 0.5], [1.5, 2.3, 4, 0.2], [1.05, 2.1, 5.4, 0.7], [0.6, 1.9, 6.7, 0.4]].map((q) => poschodie(...q))));
function stromy(L, tonovat) { const m = new THREE.InstancedMesh(smrek().clone(), opar(new THREE.MeshStandardMaterial({ roughness: 1 })), L.length), M = new THREE.Matrix4(); L.forEach(([x, z, s, c], i) => { m.setMatrixAt(i, M.makeScale(s, s, s).setPosition(x, vyskaSveta(x, z) - 0.4, z)); m.setColorAt(i, D.set(tonovat(x, z)).multiplyScalar(c)); }); m.computeBoundingSphere(); return m; }

// ---- znaky krajov: podľa nich hrdina už z diaľky vidí, kam ide ------------------------------
const hluche = { add: (c) => c, heightAt: () => 0 };
const ZNAKY = {
  /** Hradby, strechy a kostolná veža. */
  mesto(k) {
    const S = '#d8d0c8'; for (const s of [1, -1]) { k.wall(s * 62, -66, s * 62, 66, 8, 2, { color: S, crenel: false }); k.wall(-62, s * 66, -7, s * 66, 8, 2, { color: S, crenel: false }); k.wall(7, s * 66, 62, s * 66, 8, 2, { color: S, crenel: false }); for (const q of [1, -1]) k.tower(s * 62, q * 66, 3.4, 13, { color: S, lit: false, seg: 10 }); } k.gate(0, 66, Math.PI); k.gate(0, -66, 0);
    for (const h of ZONY.mesto.homes) { if (h.kind === 'kostol') continue; const [w, d] = h.size; k.at(h.pos[0], 0, h.pos[1], h.pos[2] * Math.PI / 180, () => { k.box('plaster', 0, 0, 0, w, 5.2, d, '#e0d4c0'); k.roofGable(d, w, 3.6, 5.2, 'roof', '#c89078', 0.5); k.box('glow', w * 0.24, 3.6, d / 2 + 0.03, 0.8, 1, 0.05, '#ffb860'); }); }
    k.at(-42.5, 0, -24, Math.PI / 2, () => { k.box('stone', 0, 0, 0, 9, 8, 17, '#d8d4cc'); k.roofGable(9, 17, 5.5, 8, 'slate', '#ffffff', 0.4); k.box('stone', 0, 0, -10.5, 5, 21, 5, '#d8d4cc'); k.cyl('slate', 0, 21, -10.5, 3.7, 0.05, 9, '#ffffff', 4); });
  },
  /** Hradby na skale, veža nad bránou a trónna sieň. */
  hrad(k) {
    const S = '#c8bcb4', w = (a, b, c, d, h = 10) => k.wall(a, b, c, d, h, 2, { color: S, crenel: false }), t = (x, z, r, h, o) => k.tower(x, z, r, h, { color: S, seg: 12, lit: false, ...o }); for (const s of [1, -1]) { w(s * 7, 84, s * 44, 84); w(s * 44, -84, s * 44, 84); w(s * 88, -80, s * 88, 56); w(s * 44, 56, s * 88, 56); w(s * 44, -80, s * 88, -80); for (const [x, z] of [[44, 84], [88, 56], [88, 5], [88, -80], [44, -84]]) t(s * x, z, 3.2, 15); t(s * 17.5, -29, 3, 24, { cone: 1.8 }); t(s * 17, -80, 3.6, 30, { cone: 1.8 }); } w(-44, -84, 44, -84); k.gate(0, 84, 0, { color: S }); t(0, 78, 4.6, 26, { cone: 1.7, lit: true });
    k.at(0, 3, -56, 0, () => { k.box('stone', 0, 0, 0, 34, 14, 48, S); k.roofGable(34, 48, 9, 14, 'slate', '#ffffff', 0.8); for (let i = 0; i < 9; i++) k.box('glow', -14 + i * 3.5, 6, 24.1, 0.8, 2.6, 0.1, '#ffa850'); }); for (const [x, z] of [[66, -62], [-66, -62], [66, 30], [-66, 30]]) { k.box('stone', x, 0, z, 26, 9, 24, S); k.at(x, 0, z, 0, () => k.roofGable(24, 26, 6, 9, 'slate', '#ffffff', 0.5)); }
  },
  /** Pevnosť na skalnej terase, za ňou obrie veže a pod ňou bridlicové strechy. */
  gladiotia(k) {
    const S = '#a8aab0', { x: X, z0, z1, y } = PEVNOST; k.at(0, y, 0, 0, () => { for (const [a, b, c, d] of [[-X, z0, X, z0], [-X, z0, -X, z1], [X, z0, X, z1], [-X, z1, -6, z1], [6, z1, X, z1]]) k.wall(a, b, c, d, 12, 3, { color: S, crenel: false }); for (const s of [1, -1]) { k.tower(s * X, z1, 5, 22, { color: S, seg: 12, lit: false }); k.tower(s * X, z0, 5, 28, { color: S, seg: 12, lit: false }); k.tower(s * 15, z0 + 1, 4.4, 36, { color: S, seg: 12, lit: false, cone: 1.7 }); } k.gate(0, z1, 0, { color: S, h: 12, zastavy: false }); k.box('stone', 0, 0, -51, 28, 17, 28, S); k.roofGable(28, 28, 9, 17, 'slate', '#8a94a4', 0.6); });
    for (const h of ZONY.gladiotia.homes) k.at(h.pos[0], 0, h.pos[1], h.pos[2] * Math.PI / 180, () => { k.box('stone', 0, 0, 0, h.size[0], 5, h.size[1], '#b0aeac'); k.roofGable(h.size[1], h.size[0], 3.4, 5, 'slate', '#8a94a4', 0.5); });
  },
  /** Biele hradby, červený palác na terase a dve vysoké pagody. */
  bezmena(k) {
    const W = '#efe6d4', C = '#b0382c', { x: X, z0, z1, y } = PALAC, m = (a, b, c, d, h, f) => { const L = Math.hypot(c - a, d - b); k.box('plaster', (a + c) / 2, -2, (b + d) / 2, 1.6, h + 2, L, f, Math.atan2(c - a, d - b)); }; for (const s of [1, -1]) { m(s * 6, 42, s * 52, 42, 6, W); m(s * 52, 42, s * 58, 6, 6, W); m(s * 58, 6, s * 55, -16, 6, W); m(s * 55, -16, s * X, -18, 6, W); k.at(s * 52, 0, 42, 0, () => { k.box('plaster', 0, 0, 0, 4, 8.5, 4, W); strechaC(k, 4.8, 4.8, 2, 8.5, undefined, { hreben: 0, konce: false }); }); } k.at(0, 0, 42, 0, () => { k.box('plaster', 0, 5, 0, 12, 2, 3, W); strechaC(k, 12, 4, 2, 7, undefined, { konce: false }); });
    k.at(0, y, 0, 0, () => { m(-X, z0, X, z0, 7, C); for (const s of [1, -1]) { m(s * X, z0, s * X, z1, 7, C); m(s * 6, z1, s * X, z1, 7, C); pagoda(k, s * 25, 0, -52, 5, 3.8, { solid: false }); } k.at(0, 0, z1, 0, () => { k.box('plaster', 0, 5, 0, 15, 5, 3.6, C); strechaC(k, 15, 4, 2.4, 10, '#c89a3a', { konce: false }); }); k.box('plaster', 0, 0, -53, 27, 13, 24, C); k.at(0, 0, -53, 0, () => { strechaC(k, 28, 25, 2.4, 9.6, '#c89a3a', { tupa: 0.74, konce: false }); strechaC(k, 20, 17, 4.4, 13.5, '#c89a3a', { konce: false }); }); });
    for (const h of ZONY.bezmena.homes) k.at(h.pos[0], 0, h.pos[1], h.pos[2] * Math.PI / 180, () => { k.box('plaster', 0, 0, 0, h.size[0], 3 + (h.floors - 1) * 2.4, h.size[1], W); strechaC(k, h.size[0], h.size[1], 2.6, 3 + (h.floors - 1) * 2.4, undefined, { konce: false }); });
  },
  /** Bažova pevnosť z bahna. */
  baziny(k) { const v = (x, z, h, R) => { k.cyl('dirt', x, -0.8, z, R, 0.3, h, '#6a5a40', 10); for (let i = 0; i < 3; i++) k.box('glow', x, 2 + i * h * 0.25, z + R * (1 - (2 + i * h * 0.25) / h), 0.4, 0.6, 0.3, '#b0f050'); }; v(0, -57.5, 19, 4.2); v(-15.5, -50, 14, 3.1); v(15.5, -50, 14, 3.1); v(-5.2, -15.6, 11, 2.5); v(5.2, -15.6, 11, 2.5); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; if (Math.cos(a) > 0.96) continue; k.cyl('dirt', Math.sin(a) * 21, -0.8, -36 + Math.cos(a) * 21, 2.9, 1.4, 6 + (i % 3), '#5e5038', 8); } },
  /** Ľadové ihly okolo brlohu. */
  mraz(k) { const r = rng(9); for (const [cx, cz, n] of [[-12, -56, 9], [38, -46, 6], [-52, 10, 6], [50, 36, 5]]) for (let i = 0; i < n; i++) { const h = 7 + r() * 14, x = cx + (r() - 0.5) * 22, z = cz + (r() - 0.5) * 14; k.add('stone', new THREE.ConeGeometry(1.2 + r() * 1.6, h, 5), x, h / 2 - 1, z, (r() - 0.5) * 0.4, r() * 3, (r() - 0.5) * 0.4, '#a8d4f0'); } },
  /** Pyramída so zlatým vrcholom, hradby Záharu a obelisky. */
  pust(k, PYR) { const [x, z, R] = PYR, V = 27, N = 9; k.at(x, 0, z, 0, () => { for (let i = 0; i < N - 2; i++) k.box('sandstone', 0, i * V / N, 0, R * 2 * (1 - i / N), V / N, R * 2 * (1 - i / N), i % 2 ? '#f0d4a0' : '#e2c088'); k.add('metal', new THREE.ConeGeometry(R * 2 * 2.2 / N * 0.7071, V * 2.2 / N, 4).rotateY(Math.PI / 4), 0, V * (N - 2) / N + V * 1.1 / N, 0, 0, 0, 0, '#ffc23c'); k.add('glow', new THREE.ConeGeometry(R * 0.12, V * 0.7 / N, 4).rotateY(Math.PI / 4), 0, V + 0.6, 0, 0, 0, 0, '#ffd870'); }); const [X0, Z0, X1, Z1] = RISA.mesto; for (const q of [X0, X1]) k.box('sandstone', q, 0, (Z0 + Z1) / 2, 1.6, 6, Z1 - Z0, '#e8cc98'); for (const q of [Z0, Z1]) k.box('sandstone', (X0 + X1) / 2, 0, q, X1 - X0, 6, 1.6, '#e8cc98'); const r = rng(5); for (let i = 0; i < 26; i++) { const h = 3 + r() * 3.4; k.box('plaster', X0 + 5 + r() * (X1 - X0 - 10), 0, Z0 + 5 + r() * (Z1 - Z0 - 10), 5 + r() * 3, h, 5 + r() * 3, '#f0e0c0'); } },
  /** Maják a strechy prístavu. */
  pristav(k) { k.at(MAJAK[0], 1.5, MAJAK[1] - 2, 0, () => { for (let i = 0; i < 6; i++) k.cyl(i % 2 ? 'plaster' : 'stone', 0, -1 + i * 2.7, 0, 2.7 - i * 0.17, 2.53 - i * 0.17, 2.71, i % 2 ? '#a8483c' : '#e8e4dc', 14); k.box('glow', 0, 15.5, 0, 1.6, 1.8, 1.6, '#ffe0a0'); k.cyl('metal', 0, 17.4, 0, 1.9, 0.1, 1.6, '#4a4440', 10); }); for (const h of ZONY.pristav.homes ?? []) k.at(h.pos[0], 0, h.pos[1], h.pos[2] * Math.PI / 180, () => { k.box('plaster', 0, 0, 0, h.size[0], 4, h.size[1], '#e0dcd0'); k.roofGable(h.size[1], h.size[0], 3, 4, 'roof', '#b08878', 0.4); }); },
};
export const PYR = [44, -78, 17];

/** Obrys kraja, ktorý práve nestojí celý: hrubá zem, smreky, znak kraja a pri každom priechode záplata z tých istých povrchov ako skutočný kraj. */
function obrys(id, mat) {
  const g = new THREE.Group(), R = ROZSAH[id], n = Math.round(R / 6), smie = (x, z) => zaKrajom(id, x, z) < 4.5, r = rng(400 + id.length * 7 + id.charCodeAt(0)); g.add(siet(n, n, (u, v, o) => doSveta(id, (u - 0.5) * R, (v - 0.5) * R, o), smie, 0.45, mat));
  if (ZNAKY[id]) { const k = new Kit(hluche, 5), t = vSvete(id), z = new THREE.Group(); ZNAKY[id](k, PYR); k.finish(z); z.traverse((o) => { if (o.isMesh) o.castShadow = false; }); z.position.set(t.x, t.y, t.z); z.rotation.y = t.rot; z.updateMatrixWorld(true); g.add(z); }
  // smreky; ďalej od priechodu ako 22 metrov, zblízka by sa prezradili
  const L = [], ma = { les: 520, mraz: 380, mesto: 90, hrad: 130, baziny: 170, pristav: 40, pust: 0, gladiotia: 110, bezmena: 0 }[id]; for (let i = 0; i < 6000 && L.length < ma; i++) { doSveta(id, (r() - 0.5) * R, (r() - 0.5) * R, A); const x = A.x, z = A.z, f = odKraja(id, x, z), v = 0.8 + r() * 0.55; if (zaKrajom(id, x, z) > -14 || Math.min(chodnikSveta(x, z), chodnikLM(x, z)) < 8 || odMora(x, z) < 14 || odVenca(x, z) < 6) continue; if (id !== 'les' && id !== 'mraz' && f < 5) { if (id !== 'baziny' || r() < 0.6) continue; }
    if (id === 'les' && (f > 40 || Math.hypot(x - 52, z) < 27 || Math.hypot(x + 46, z + 42) < 20 || pathDist(x, z, LES_PATHS) < 4)) continue; if (id === 'mraz') { zoSveta(id, x, z, A); if (f > 40 || Math.hypot(A.x - 24, A.z - 4) < 22 || Math.hypot(A.x + 12, A.z + 50) < 20) continue; } if (vyskaSveta(x, z) < HLADINA) continue; L.push([x, z, v, 0.8 + r() * 0.4]); }
  if (L.length) g.add(stromy(L, () => (id === 'mraz' ? '#74898c' : id === 'baziny' ? '#3a4420' : '#22341c')));
  for (const s of SVET.spoje) if (s.a === id || s.b === id) g.add(zaplata(id, s)); return g;
}
/** Kde spoj prechádza cez hranicu: najbližší bod chodníka, na ktorom sa mení majiteľ. */
function naHranici(s) { if (s === LM) return [LM.hranica, -38, 104]; const L = s.chodniky[0]; for (let i = 1; i < L.length; i++) for (let t = 0; t <= 1; t += 0.05) { const x = L[i - 1][0] + (L[i][0] - L[i - 1][0]) * t, z = L[i - 1][1] + (L[i][1] - L[i - 1][1]) * t; if (komuPatri(x, z) === s.b) return [x, z, 60]; } return [L[0][0], L[0][1], 60]; }
function zaplata(id, s) {
  const [cx, cz, V] = naHranici(s), mr = id === 'mraz' || s === LM, les = id === 'les', H = (x, z) => vyskaSveta(x + cx, z + cz) - 0.05 - smooth(V * 0.36, V * 0.47, Math.max(Math.abs(x), Math.abs(z))) * 0.6, ny2 = (ny) => smooth(0.84, 0.68, ny);
  const w = (x, z, ny) => { const X = x + cx, Z = z + cz, rk = ny2(ny); if (mr) { const sn = les ? prvySneh(X, fbm(X * 0.1, Z * 0.1, 2), Z) : zima(X, Z), p = smooth(2.2, 0.8, chodnikLM(X, Z)) * (les ? 1 - sn * 0.7 : 0.35) * (1 - rk); return [(1 - sn) * (1 - rk) * (1 - p), p, rk, sn * (1 - rk) * (1 - p)]; } const p = smooth(2.7, 1.2, chodnikSveta(X, Z) + (fbm(X * 0.5 + 50, Z * 0.5 + 50, 2) - 0.5) * 1.8), P = podiely(X, Z), ps = P[KRAJE.indexOf('pust')], hr = P[KRAJE.indexOf('hrad')] * 0.7 * (1 - ps); const k = Math.max(rk, hr); return [(1 - k) * (1 - p) * (1 - ps), p * (1 - ps * 0.5), k * (1 - p), (1 - k) * (1 - p) * ps + p * ps * 0.5]; };
  const B = povrch(id, { trava: 0, cesta: 1, skala: 2 }, w), z = terrain({ size: V, seg: Math.round(V / 1.95), height: H, von: (x, y) => zaKrajom(id, x + cx, y + cz) > 1.8, layers: ['grass', les || !mr ? 'trail' : 'dirt', 'rock', mr ? 'snow' : 'sand'], weights: w, tint: mr ? (les ? undefined : (q) => q.set('#e6eefa')) : (q, x, y) => { q.set('#ffffff'); doSveta(id, 0, 0, A); zoSveta(id, x + cx, y + cz, A); B.tint(q, A.x, A.z); } });
  z.position.set(cx, 0, cz); z.traverse((o) => { delete o.userData.tile; }); return z; // vždy podrobná, je malá
}
/** More na juhu a východe: pás začína kúsok pod brehom, aby doň zem plynule zašla. */
function more() {
  const L = []; for (let x = -1500; x <= 420; x += 30) { let z = 60; while (z < 420 && odMora(x, z) > 20) z += 4; L.push([x, x < -470 ? 170 : z]); } const S = new THREE.Shape(); S.moveTo(L[0][0], -L[0][1]); for (const [x, z] of L.slice(1)) S.lineTo(x, -z); for (let z = 20; z >= -110; z -= 26) { let x = 400; while (x < 560 && odMora(x, z) > 20) x += 4; S.lineTo(x, -z); } S.lineTo(480, 1500); S.lineTo(1500, 1500); S.lineTo(1500, -1500); S.lineTo(-1500, -1500); S.closePath();
  const m = liquid(new THREE.ShapeGeometry(S).rotateX(-Math.PI / 2), 'water'); m.position.y = HLADINA; m.material.color.set('#12505e'); m.material.emissiveIntensity = 0.32; m.material.opacity = 0.93; m.receiveShadow = true;
  // piesočnaté dno pokračuje aj tam, kde sa sieť zeme končí
  const dno = new THREE.Mesh(m.geometry, new THREE.MeshStandardMaterial({ color: PIESOK, roughness: 1 })); dno.position.y = -9; m.add(dno); return m;
}

/** Koruna stromu z diaľky: hrčovitá, nie guľatá. */
const listie = (s, r) => { const g = new THREE.IcosahedronGeometry(s, 2), p = g.attributes.position, o = r() * 40; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / s, y = p.getY(i) / s, z = p.getZ(i) / s, k = 0.62 + fbm(x * 1.7 + o + 9, z * 1.7 + y * 1.9 + 20, 3) * 0.75; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.72, p.getZ(i) * k); } g.computeVertexNormals(); return g; };
/** Opičí ostrov na obzore: tá istá krajina ako na ostrove, iba bez toho, čo z brehu nerozoznať. */
function ostrovcek(mat) {
  const [X, Z] = KU_MORU[0].ostrov, R = 58, n = 34, pos = [], col = [], ix = [], g = new THREE.Group(), r = rng(77); for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = (i / n * 2 - 1) * R, z = (j / n * 2 - 1) * R, h = vyskaOstrova(x, z); pos.push(x, h + Math.max(0, h - 1) * 1.2, z); C.copy(PIESOK).multiplyScalar(1.15).lerp(D.set('#3c5c2a'), smooth(0.5, 1.4, h)).multiplyScalar(0.85 + r() * 0.3); col.push(C.r, C.g, C.b); if (i < n && j < n) { const a = j * (n + 1) + i, b = a + n + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); } }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); G.setIndex(ix); G.computeVertexNormals(); g.add(new THREE.Mesh(G, mat));
  const L = []; for (let i = 0; i < 900 && L.length < 170; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 34, x = Math.sin(a) * d, z = Math.cos(a) * d, h = vyskaOstrova(x, z); if (h < 0.7) continue; const s = 2.6 + r() * 2.8, k = listie(s, r).translate(x, h + 2 + r() * 7, z), n2 = k.attributes.position.count, q = new Float32Array(n2 * 3); C.set(['#2c5224', '#3a6628', '#4c7a30', '#345c22'][i % 4]); for (let j = 0; j < n2; j++) { const v = 0.8 + (k.attributes.position.getY(j) - h) * 0.03; q[j * 3] = C.r * v; q[j * 3 + 1] = C.g * v; q[j * 3 + 2] = C.b * v; } k.setAttribute('color', new THREE.BufferAttribute(q, 3)); L.push(k); }
  g.add(new THREE.Mesh(mergeGeometries(L), mat)); const k = new Kit(hluche, 5); for (let i = 0; i < 30; i++) { const a = i / 30 * TAU + r() * 0.15, d = 33 + r() * 6, x = Math.sin(a) * d, z = Math.cos(a) * d; if (vyskaOstrova(x, z) > 0.15) palma(k, x, vyskaOstrova(x, z), z, i % 2, 1.1 + r() * 0.4, r); } k.finish(g); g.position.set(X, 0, Z); g.name = 'ostrovcek'; return g;
}

/** Celý svet do diaľky. Všetko je vo svetových súradniciach, preto sa pri prechode hranicou nič neposunie. */
export function pozadie() {
  const group = new THREE.Group(), mat = opar(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })), V = veniec(), obrysy = {}; group.add(V.group, more(), ostrovcek(mat)); for (const id of KRAJE) group.add((obrysy[id] = obrys(id, mat)));
  // zem mimo všetkých krajov stojí stále
  const x0 = -430, x1 = 560, z0 = -407, z1 = 440, d = 11; const zvysok = siet(Math.round((x1 - x0) / d), Math.round((z1 - z0) / d), (u, v, q) => { q.x = x0 + (x1 - x0) * u; q.z = z0 + (z1 - z0) * v; }, (x, z) => { if (odMora(x, z) < -45) return false; for (let i = 0; i < 4; i++) { const X = x + (i & 1 ? 6.5 : -6.5), Z = z + (i & 2 ? 6.5 : -6.5); if (!vStvorci(komuPatri(X, Z), X, Z, 3.5)) return true; } return false; }, 0.7, mat); group.add(zvysok);
  const r = rng(31), L = []; for (let i = 0; i < 9000 && L.length < 620; i++) { const x = -330 + r() * 780, z = -300 + r() * 590, id = komuPatri(x, z); if (id === 'pust' || vStvorci(id, x, z, 4) || odMora(x, z) < 26 || odVenca(x, z) < 8 || fbm(x * 0.02 + 40, z * 0.02 + 40, 3) < 0.42) continue; if (vyskaSveta(x, z) < 0 || za(x, z)) continue; L.push([x, z, 0.9 + r() * 0.7, 0.8 + r() * 0.4]); } group.add(stromy(L, (x, z) => (komuPatri(x, z) === 'mraz' ? '#74898c' : '#22341c')));
  group.traverse((q) => { if (q.isMesh) q.castShadow = false; });
  return { group, obrysy, veniec: V, dispose() { group.traverse((q) => { q.geometry?.dispose(); if (q.isInstancedMesh) q.dispose(); }); } };
}
/** Za Skalným vencom už nie je nič, čo by bolo vidieť. */
const za = (x, z) => z < -165 && x > -100 && x < 440 ? z < (x > 150 ? -340 : -300) || (x > 195 && odKraja('bezmena', x, z) > 6) : x < -215 && z < 40 && Math.hypot(x + 214, z + 26) > 84 && Math.hypot(x + 220, z + 215) > 84;
