import * as THREE from 'three';
import { rng } from '../core/math.js';

/** Kto v Ráde nosí palicu. Foloktó, Fatamorgana a Majster To ju nemajú, Mussuh si nosí svoju. */
export const S_PALICOU = ['ubrantal', 'damagnusa', 'epolea', 'jagan', 'caltik', 'bistusk_duch'];
/** Čo sa pri hlasovaní rozsvieti namiesto palice. */
export const BEZ_PALICE = { folokto: 'okuliare', fatamorgana: 'metla', majster_to: 'oci' };
/** Kde palica stojí voči hrdinovi: [vpravo, dopredu, výška úchopu]. */
export const MIESTO = { ubrantal: [0.24, 0.17, 0.74], damagnusa: [0.52, 0.47, 1.08], epolea: [0.52, 0.47, 1.06], jagan: [0.54, 0.47, 1.12], caltik: [0.54, 0.46, 1.0], bistusk_duch: [0.4, 0.27, 1.12] };

const v = (p) => new THREE.Vector3(...p), krivka = (P, r, n = 24, k = 8) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(v)), n, r, k);
/** Stavebnica jednej palice: `hmota` je bežný materiál, `svit` časť, ktorá sa pri hlasovaní rozžiari. */
function stavba(id) {
  const g = new THREE.Group(), M = new Map(); g.userData = { id, svieti: [], hrot: new THREE.Vector3() };
  const daj = (geo, mat, [x, y, z] = [0, 0, 0], [a, b, c] = [0, 0, 0], kam = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(a, b, c); m.castShadow = !mat.isMeshBasicMaterial; kam.add(m); return m; };
  return { g, hmota: (geo, farba, p, r, { kov = 0, drsnost = 0.8, kam } = {}) => { const k = farba + kov + drsnost; if (!M.has(k)) M.set(k, new THREE.MeshStandardMaterial({ color: farba, metalness: kov, roughness: drsnost })); return daj(geo, M.get(k), p, r, kam); }, svit: (geo, farba, p, r, kam) => { let s = g.userData.svieti.find((q) => q.farba === farba); if (!s) { s = { farba, m: new THREE.MeshBasicMaterial({ color: farba, side: THREE.DoubleSide }) }; s.m.color.multiplyScalar(0.35); g.userData.svieti.push(s); } return daj(geo, s.m, p, r, kam); }, hrot: (y) => g.userData.hrot.set(0, y, 0) };
}
const list = (l, w) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(w, l * 0.45, 0, l); s.quadraticCurveTo(-w, l * 0.45, 0, 0); return new THREE.ShapeGeometry(s, 6); };

const STAVBY = {
  // jaseň dvakrát vyšší než Ubrantal; vo zvitom konci visí zvonček a nad ním drží zamrznutá vločka
  ubrantal({ hmota, svit, hrot }) {
    hmota(krivka([[0, 0, 0], [0.012, 0.5, 0.006], [-0.01, 1.05, 0], [0.004, 1.6, 0], [0, 1.76, 0]], 0.019, 40), '#c9ad84', undefined, undefined, { drsnost: 0.62 }); for (const y of [0.32, 0.9, 1.3]) hmota(new THREE.TorusGeometry(0.02, 0.006, 6, 14).rotateX(Math.PI / 2), '#8f744f', [0, y, 0]);
    hmota(krivka([[0, 1.72, 0], [0.03, 1.8, 0], [0.12, 1.83, 0], [0.17, 1.76, 0], [0.15, 1.7, 0]], 0.012, 24), '#c9ad84', undefined, undefined, { drsnost: 0.62 }); hmota(new THREE.LatheGeometry([[0.001, 0.07], [0.02, 0.066], [0.03, 0.035], [0.034, 0.012], [0.046, 0], [0.041, 0], [0.028, 0.03]].map(([a, b]) => new THREE.Vector2(a, b)), 20), '#e0b450', [0.15, 1.62, 0], undefined, { kov: 1, drsnost: 0.25 }); hmota(new THREE.SphereGeometry(0.011, 8, 6), '#8a6a2c', [0.15, 1.615, 0], undefined, { kov: 1, drsnost: 0.4 });
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, s = Math.sin(a), c = Math.cos(a); svit(new THREE.BoxGeometry(0.011, 0.12, 0.011), '#bfe6ff', [s * 0.06, 1.88 + c * 0.06, 0], [0, 0, -a]); for (const q of [0.8, -0.8]) svit(new THREE.BoxGeometry(0.007, 0.045, 0.007), '#bfe6ff', [s * 0.08 + Math.sin(a + q) * 0.018, 1.88 + c * 0.08 + Math.cos(a + q) * 0.018, 0], [0, 0, -a - q]); } svit(new THREE.OctahedronGeometry(0.02), '#bfe6ff', [0, 1.88, 0]); hrot(1.88);
  },
  // meď s krúžkami a kovadlinkou, na ktorej ešte tlie žeravý pás
  damagnusa({ hmota, svit, hrot }) {
    const C = { kov: 1, drsnost: 0.3 }; hmota(new THREE.CylinderGeometry(0.022, 0.026, 1.62, 14), '#c4703c', [0, 0.81, 0], undefined, C); for (let i = 0; i < 9; i++) hmota(new THREE.TorusGeometry(0.026, 0.006, 8, 18).rotateX(Math.PI / 2), '#e29a5c', [0, 0.05 + i * 0.19 + (i > 5 ? 0.04 : 0), 0], undefined, C); hmota(new THREE.CylinderGeometry(0.034, 0.03, 0.06, 14), '#8a4a26', [0, 0.03, 0], undefined, C);
    const K = { kov: 0.9, drsnost: 0.42 }; hmota(new THREE.BoxGeometry(0.11, 0.028, 0.075), '#4a4642', [0, 1.634, 0], undefined, K); hmota(new THREE.CylinderGeometry(0.03, 0.042, 0.05, 4).rotateY(Math.PI / 4), '#4a4642', [0, 1.67, 0], undefined, K); hmota(new THREE.BoxGeometry(0.15, 0.045, 0.072), '#56514c', [0.012, 1.715, 0], undefined, K); hmota(new THREE.ConeGeometry(0.03, 0.12, 12), '#56514c', [-0.12, 1.722, 0], [0, 0, Math.PI / 2], K); svit(new THREE.BoxGeometry(0.1, 0.006, 0.045), '#ff8a3a', [0.012, 1.741, 0]); hrot(1.76);
  },
  // živý prút: raz sa otvoria kvety, raz listy
  epolea({ g, hmota, svit, hrot }) {
    const r = rng(14), P = (t) => [Math.sin(t * 9) * 0.03, t * 1.86, Math.cos(t * 7) * 0.026 - 0.026]; hmota(krivka(Array.from({ length: 12 }, (_, i) => P(i / 11)), 0.017, 60), '#6f7f42', undefined, undefined, { drsnost: 0.7 }); hmota(krivka([P(0.62), [0.09, 1.34, 0.05], [0.07, 1.52, 0.08]], 0.008, 14, 6), '#7c8c4a'); hmota(krivka([P(0.78), [-0.08, 1.6, -0.03], [-0.1, 1.74, 0.02]], 0.007, 14, 6), '#7c8c4a');
    const kvety = new THREE.Group(), listy = new THREE.Group(); g.add(kvety, listy); g.userData.kvety = kvety; g.userData.listy = listy; const lupen = list(0.058, 0.03);
    for (let i = 0; i < 26; i++) { const t = 0.4 + (i / 25) * 0.6, [x, y, z] = i === 9 ? [0.07, 1.52, 0.08] : i === 17 ? [-0.1, 1.74, 0.02] : P(t), a = i * 2.4, G = new THREE.Group(); G.position.set(x + Math.sin(a) * 0.022, y, z + Math.cos(a) * 0.022); G.rotation.set(0, a, 0);
      if (i % 2) { kvety.add(G); const f = ['#ffb4d0', '#fff0c0', '#d8b8ff'][(i >> 1) % 3]; for (let j = 0; j < 5; j++) svit(lupen, f, [0, 0, 0.012], [0.5, 0, j * 1.257], G).rotation.order = 'ZXY'; svit(new THREE.SphereGeometry(0.013, 8, 6), '#ffd040', [0, 0, 0.018], undefined, G); } else { listy.add(G); const m = hmota(list(0.13 + r() * 0.05, 0.05), ['#5f9440', '#78ac4c', '#4c7c38'][(i >> 1) % 3], [0, 0, 0], [0.9, 0, 0], { kam: G }); m.material.side = THREE.DoubleSide; } } hrot(1.86);
  },
  // zrastené parožie, rukoväť omotaná kožou, pod ňou vyryté zárezy
  jagan({ hmota, svit, hrot }) {
    const B = '#cdbb9a', o = { drsnost: 0.55 }; hmota(krivka([[0, 0, 0], [0.02, 0.5, 0.01], [-0.012, 1.0, 0], [0.01, 1.42, 0]], 0.024, 36), B, undefined, undefined, o); for (const s of [1, -1]) { hmota(krivka([[0.008, 1.38, 0], [s * 0.1, 1.5, 0.01], [s * 0.17, 1.7, 0.03], [s * 0.12, 1.92, 0.02]], 0.015, 26), B, undefined, undefined, o); for (const [t, l] of [[[s * 0.11, 1.52, 0.01], [s * 0.21, 1.58, 0.05]], [[s * 0.165, 1.67, 0.03], [s * 0.26, 1.78, 0.02]], [[s * 0.15, 1.8, 0.03], [s * 0.05, 1.88, 0.04]]]) { const d = v(l).sub(v(t)), m = hmota(new THREE.ConeGeometry(0.013, d.length(), 8), '#e6dac0', [(t[0] + l[0]) / 2, (t[1] + l[1]) / 2, (t[2] + l[2]) / 2], undefined, o); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); } }
    for (let i = 0; i < 12; i++) hmota(new THREE.TorusGeometry(0.027, 0.0085, 6, 14).rotateX(Math.PI / 2 + 0.22), i % 3 ? '#4c3624' : '#5e442c', [-0.008, 0.95 + i * 0.027, 0], undefined, { drsnost: 0.85 }); for (const s of [0, 1]) hmota(krivka([[0.02, 0.95, 0.02], [0.05 + s * 0.02, 0.86, 0.04], [0.045 + s * 0.03, 0.76 - s * 0.04, 0.03]], 0.004, 10, 5), '#4c3624'); for (let i = 0; i < 9; i++) svit(new THREE.TorusGeometry(0.0238, 0.0026, 5, 12, 2.2 - (i % 3) * 0.5).rotateX(Math.PI / 2), '#e8d8a8', [0.018 - i * 0.002, 0.42 + i * 0.045 + (i > 4 ? 0.03 : 0), 0.009], [0, -1.9, (i % 2 ? 0.16 : -0.16)]); svit(new THREE.OctahedronGeometry(0.03).scale(0.8, 1.4, 0.8), '#e8d8a8', [0, 1.62, 0.02]); hrot(1.7);
  },
  // tri skladacie pravítka na kĺboch, medzi nimi perá, z hrotov presvitá atrament
  caltik({ g, hmota, svit, hrot }) {
    const R = [[0, 0, 0.62, 0.05], [0.56, 0, 0.62, -0.06], [1.12, 0, 0.6, 0.03]]; R.forEach(([y, , h, a], i) => { const x = i % 2 ? 0.012 : -0.012; hmota(new THREE.BoxGeometry(0.042, h, 0.012), ['#c8a468', '#b48c50', '#d6b87c'][i], [x, y + h / 2, i % 2 ? 0.012 : 0], [0, 0, a]); for (let j = 0; j < 11; j++) svit(new THREE.BoxGeometry(j % 5 ? 0.012 : 0.024, 0.0035, 0.002), '#3a5cff', [x + 0.012, y + 0.05 + j * 0.05, (i % 2 ? 0.012 : 0) + 0.0075], [0, 0, a]); if (i) hmota(new THREE.CylinderGeometry(0.016, 0.016, 0.04, 14).rotateX(Math.PI / 2), '#d8b058', [0, y + 0.03, 0.006], undefined, { kov: 1, drsnost: 0.3 }); });
    for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.3, y = 1.68, G = new THREE.Group(); G.position.set(0, y, 0); G.rotation.set(0, 0, -a); hmota(new THREE.CylinderGeometry(0.0022, 0.003, 0.24, 5), '#efe6d0', [0, 0.12, 0], undefined, { kam: G }); const m = hmota(list(0.19, 0.03), i % 2 ? '#f0ece0' : '#cdd6ea', [0, 0.06, 0.001 * i], undefined, { kam: G }); m.material.side = THREE.DoubleSide; svit(new THREE.SphereGeometry(0.009, 8, 6), '#3a5cff', [0, 0.25, 0], undefined, G); g.add(G); } hrot(1.86);
  },
  // zlomený konár strážcu lesa; zo zlomu vyrastá nový výhonok
  bistusk_duch({ hmota, svit, hrot }) {
    const B = '#6a5a48'; hmota(krivka([[0, 0, 0], [0.03, 0.4, 0.01], [-0.02, 0.85, 0.02], [0.02, 1.3, 0], [0.01, 1.52, 0]], 0.031, 36), B); hmota(krivka([[-0.01, 0.95, 0], [-0.12, 1.1, 0.03], [-0.16, 1.2, 0.02]], 0.014, 14), B); for (let i = 0; i < 7; i++) { const a = i * 0.9; hmota(new THREE.ConeGeometry(0.01, 0.07 + (i % 3) * 0.045, 5), i % 2 ? '#a8906c' : '#8a7456', [0.01 + Math.sin(a) * 0.018, 1.54 + (i % 3) * 0.02, Math.cos(a) * 0.018], [Math.cos(a) * 0.12, 0, -Math.sin(a) * 0.12]); }
    svit(krivka([[0.015, 1.5, 0.01], [0.05, 1.62, 0.02], [0.02, 1.74, 0.03], [0.05, 1.86, 0.02]], 0.007, 20, 6), '#8af0a8'); for (const [x, y, a, b] of [[0.046, 1.63, -1.1, 0.4], [0.025, 1.7, 1.0, -0.5], [0.03, 1.79, -0.9, 0.9], [0.05, 1.85, 0.3, 0]]) svit(list(0.085, 0.03), '#8af0a8', [x, y, 0.025], [0.25, b, a]); hrot(1.86);
  },
};
/** Palica s pätou v nule. `userData`: svieti (čo sa rozžiari), hrot (kde preskočí iskra). */
export function palica(id) { const S = stavba(id); STAVBY[id](S); if (id === 'bistusk_duch') S.g.traverse((o) => { if (o.material) { o.material.transparent = true; o.material.opacity = 0.62; o.castShadow = false; } }); return S.g; }

/** Fatamorganina metla sa opiera o stoličku; pri hlasovaní sa rozžiari prútie. */
export function metla() {
  const { g, hmota, svit } = stavba('metla'), r = rng(5); hmota(krivka([[0, 0.42, 0], [0.015, 0.9, 0.01], [-0.01, 1.4, 0], [0.01, 1.72, 0]], 0.016, 24), '#6a4a2c'); for (const y of [0.4, 0.46]) hmota(new THREE.TorusGeometry(0.034, 0.009, 6, 16).rotateX(Math.PI / 2), '#8a2a5a', [0, y, 0]); for (let i = 0; i < 46; i++) { const a = i * 2.4, R = 0.03 + Math.sqrt(r()) * 0.085, s = Math.sin(a), c = Math.cos(a), P = [[s * 0.02, 0.47, c * 0.02], [s * R * 0.7, 0.26, c * R * 0.7], [s * R, 0.01 + r() * 0.05, c * R]]; if (i % 4) hmota(krivka(P, 0.0042, 5, 4), ['#a8854c', '#8c6a38', '#bc9a5c'][i % 3]); else svit(krivka(P, 0.0048, 5, 4), '#c89aff'); } g.userData.hrot.set(0, 0.3, 0); return g;
}
/** Svetlo na hlave: polmesiace Foloktiných okuliarov alebo oči Majstra To. Súradnice sú voči kosti hlavy, inak ho nevidno. */
export function naHlave(id) {
  const { g, svit } = stavba(id); for (const s of [1, -1]) if (id === 'folokto') { const q = new THREE.Shape(); q.absarc(0, 0, 0.0195, Math.PI, Math.PI * 2); svit(new THREE.ShapeGeometry(q, 14), '#9ab8ff', [s * 0.0285, 0.083, 0.1025]); } else svit(new THREE.SphereGeometry(0.0085, 12, 8).scale(1.25, 0.72, 0.45), '#ffffff', [s * 0.0288, 0.09, 0.0855]); g.userData.hrot.set(0, 0.09, 0.12); g.matrixAutoUpdate = false; g.visible = false; return g;
}
/** Rúcho Majstra To od pása nadol: prehne sa cez skrížené nohy a pod nimi voľne visí. Vlní sa v `vlaj`. */
export function rucho() {
  const NU = 96, NV = 22, p = [], c = [], ix = [], lem = new THREE.Color('#d8a850'), latka = new THREE.Color('#a01e1c'), q = new THREE.Color(); for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { p.push(0, 0, 0); q.copy(j === NV - 1 || j === NV ? lem : latka); c.push(q.r, q.g, q.b); } for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const o = j * (NU + 1) + i; ix.push(o, o + NU + 1, o + 1, o + 1, o + NU + 1, o + NU + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, side: THREE.DoubleSide })); m.castShadow = true; m.frustumCulled = false; m.userData = { NU, NV }; vlaj(m, 0); return m;
}
export function vlaj(m, t) {
  const { NU, NV } = m.userData, a = m.geometry.attributes.position, P = a.array; let k = 0; for (let j = 0; j <= NV; j++) { const v = j / NV, lono = Math.min(1, v / 0.36), dol = Math.max(0, (v - 0.36) / 0.64), w = dol * dol, o = Math.sin(lono * Math.PI / 2); for (let i = 0; i <= NU; i++) { const u = (i / NU) * Math.PI * 2, s = Math.sin(u), c = Math.cos(u), kol = Math.max(0, Math.abs(s)) ** 2 * Math.max(0, c + 0.55) * 0.16, R = 0.165 + (0.17 + kol + c * 0.04) * o - Math.sin(dol * 1.6) * (0.05 + kol * 0.55) + ((1 - Math.abs(Math.sin(u * 6.5 + Math.sin(u * 2) * 0.8))) * 0.075 - 0.03) * (0.12 * lono + Math.sqrt(dol) * 0.95) + Math.sin(u * 3 - t * 1.3 + dol * 2) * 0.028 * dol;
    P[k++] = s * R * 1.06 + Math.sin(t * 0.9 + dol * 2.4) * 0.035 * w; P[k++] = 0.665 - lono * 0.1 - lono ** 4 * 0.07 - dol * (0.56 + Math.sin(u * 4 + 1) * 0.035 + Math.cos(u) * 0.05); P[k++] = c * R * 0.98 + 0.02 + Math.cos(t * 0.7 + dol * 2) * 0.03 * w; } } a.needsUpdate = true; m.geometry.computeVertexNormals();
}
/** Caltikov rozvinutý zvitok so zápisom, brko a malé brko na opravy. */
export function pisanie() {
  const { g, hmota } = stavba('zvitok'), H = 0.34, W = 0.25, z = new THREE.PlaneGeometry(W, H, 1, 16), p = z.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / H; p.setZ(i, -Math.cos(y * 2.6) * 0.03); } z.computeVertexNormals(); const zv = new THREE.Group(); g.add(zv); hmota(z, '#efe2bd', undefined, undefined, { kam: zv }).material.side = THREE.DoubleSide; for (const s of [1, -1]) hmota(new THREE.CylinderGeometry(0.016, 0.016, W + 0.03, 12).rotateZ(Math.PI / 2), '#e2d2a4', [0, s * H / 2, 0], undefined, { kam: zv }); for (let i = 0; i < 9; i++) hmota(new THREE.BoxGeometry(0.17 - (i % 3) * 0.03, 0.004, 0.001), i === 2 ? '#a02a2a' : '#2a2c4a', [-0.012 * (i % 3), 0.12 - i * 0.022, -Math.cos((0.12 - i * 0.022) / H * 2.6) * 0.03 + 0.003], undefined, { kam: zv });
  const brko = (l, f) => { const G = new THREE.Group(); hmota(new THREE.CylinderGeometry(0.0028, 0.0008, l, 6), '#efe6d0', [0, l / 2, 0], undefined, { kam: G }); hmota(list(l * 0.72, l * 0.13), f, [0, l * 0.36, 0], undefined, { kam: G }).material.side = THREE.DoubleSide; g.add(G); return G; }; g.userData.zvitok = zv; g.userData.brko = brko(0.26, '#f4f0e6'); g.userData.oprava = brko(0.17, '#c84a3a'); return g;
}
