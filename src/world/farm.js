import * as THREE from 'three';

/** Rozloženie Heleninej farmy; ohrady pozná stavba aj správanie zvierat. Ohrada: [x0, z0, x1, z1]. */
export const FARM = { pasture: [-59.4, 41.2, -50.8, 51.6], pen: [-49.6, 41.2, -45, 44.8], hens: [-45.6, 56.8, 3.6], coop: [-42.6, 60.9], walk: [[-49.2, 52.6], [-44.6, 53], [-43.4, 48.2], [-48.6, 49.4]], open: [44.6, 47.6] };
export const onFarm = (x, z) => x > -60 && x < -40.6 && z > 40.6 && z < 63;

/** Ohrady, kurín, seno, korytá a hnojisko. `k` je staviteľ mesta. */
export function buildFarm(k) {
  const W = '#8a6844', D = '#6a4c30', fence = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 1.9)); k.at((x0 + x1) / 2, 0, (z0 + z1) / 2, Math.atan2(x1 - x0, z1 - z0), () => { for (let i = 0; i <= n; i++) k.box('wood', 0, 0, -L / 2 + (i / n) * L, 0.13, 1.12 + (i % 2) * 0.05, 0.13, D); for (const y of [0.42, 0.84]) k.box('wood', 0, y, 0, 0.06, 0.11, L, W); k.solidBox(0, 0, 0.12, L / 2, 1.1); }); };
  const [a, b, c, d] = FARM.pasture, [e, f, g, h] = FARM.pen, [g0, g1] = FARM.open; fence(a, b, c, b); fence(a, d, c, d); fence(a, b, a, d); fence(c, b, c, g0); fence(c, g1, c, d); fence(e, f, g, f); fence(e, h, g, h); fence(e, f, e, h); fence(g, f, g, h);
  k.at(c, 0, g1, 0.5, () => { k.box('wood', 1.35, 0.35, 0, 2.7, 0.1, 0.07, W); k.box('wood', 1.35, 0.85, 0, 2.7, 0.1, 0.07, W); for (const x of [0.1, 1.35, 2.6]) k.box('wood', x, 0.2, 0, 0.1, 0.95, 0.08, D); }); // pootvorená bránka
  const trough = (x, z, yaw, w, fill) => k.at(x, 0, z, yaw, () => { k.box('wood', 0, 0.12, 0, w, 0.08, 0.6, D); for (const s of [1, -1]) { k.box('wood', 0, 0.12, s * 0.3, w, 0.42, 0.07, W); k.box('wood', s * w / 2, 0.12, 0, 0.07, 0.42, 0.66, W); } k.box(fill === '#3a6a78' ? 'metal' : 'flag', 0, 0.38, 0, w - 0.1, 0.05, 0.52, fill); k.solidBox(0, 0, w / 2, 0.34, 0.5); });
  trough(-56.6, 42.2, 0, 2.4, '#3a6a78'); trough(-46.2, 43.9, 0, 1.4, '#a88a4a'); k.add('flag', new THREE.CylinderGeometry(1.25, 1.3, 0.04, 26).scale(1.2, 1, 0.8), -47.8, 0.03, 42.6, 0, 0, 0, '#4a3424'); // mláka
  // kurín na nôžkach s rebríkom
  k.at(FARM.coop[0], 0, FARM.coop[1], Math.PI, () => { for (const x of [1, -1]) for (const z of [1, -1]) k.box('wood', x * 0.85, 0, z * 0.6, 0.12, 0.8, 0.12, D); k.box('wood', 0, 0.8, 0, 2, 1.15, 1.5, '#a07a50'); k.box('basalt', -0.35, 0.95, 0.76, 0.5, 0.6, 0.03, '#120c08'); k.box('wood', 0.5, 1.3, 0.77, 0.6, 0.35, 0.04, '#c8a878'); k.at(0, 0, 0, Math.PI / 2, () => k.roofGable(1.7, 2.3, 0.7, 1.95, 'roof', '#d8b090', 0.2)); k.add('wood', new THREE.BoxGeometry(0.42, 0.05, 1.45), -0.35, 0.47, 1.35, 0.72, 0, 0, W); for (let i = 0; i < 6; i++) k.add('wood', new THREE.BoxGeometry(0.42, 0.04, 0.05), -0.35, 0.82 - i * 0.15, 0.95 + i * 0.17, 0.72, 0, 0, D); k.solidBox(0, 0, 1.05, 0.8, 2); });
  // stoh sena, balíky a voz s hnojom
  const hay = (x, z, r, hh) => { k.add('flag', new THREE.SphereGeometry(r, 22, 14, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, hh / r, 1), x, 0, z, 0, 0, 0, '#d8b050', { vary: 0.3 }); k.box('wood', x, 0, z, 0.1, hh + 0.5, 0.1, D); k.solid(x, z, r * 0.9, hh); }; hay(-42.6, 45, 1.3, 2.1); for (const [x, z, y] of [[-44.2, 46.4, 0.3], [-42.2, 47, 1.2]]) k.box('flag', x, 0, z, 1, 0.55, 0.6, '#caa040', y, { vary: 0.25 });
  k.at(-49.6, 0, 61.4, 0.4, () => { k.add('flag', new THREE.SphereGeometry(0.85, 16, 9, 0, 6.3, 0, 1.57).scale(1.2, 0.7, 1), 0, 0, 0, 0, 0, 0, '#5a3e24', { vary: 0.3 }); k.solid(0, 0, 0.8, 0.6); }); for (const [x, z] of [[-51, 53.2], [-41.4, 58.4]]) k.barrel(x, z);
  // záhon kapusty
  for (let i = 0; i < 15; i++) k.add('flag', new THREE.IcosahedronGeometry(0.17, 1), -58.6 + (i % 5) * 0.75, 0.12, 52.3 + Math.floor(i / 5) * 0.55, i, i * 2, 0, ['#6a9a4a', '#7aaa5a', '#5a8a44'][i % 3]);
}
