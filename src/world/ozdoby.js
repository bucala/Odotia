import * as THREE from 'three';
import { rng } from '../core/math.js';

/** Drobné časti domov: okenice, kvetináče, nárožné kamene, krokvy a lemy striech. Majú vlastnú náhodu, aby nezmenili rozloženie zvyšku oblasti. */
const own = (k, seed, fn) => { const keep = k.r; k.r = rng(seed); fn(k.r); k.r = keep; };
const seed = (k, x, z) => { const [a, b] = k.world(x, z); return 1 + Math.abs(Math.round(a * 131 + b * 717 + x * 53 + z * 17)) % 99991; }, SHUT = ['#5a6a52', '#7a4a38', '#4a5a70', '#6a5236'], BLOOM = ['#d8485a', '#f0c050', '#f4ece0', '#b070d0'];
export function shutters(k, s, x, z, high) {
  own(k, seed(k, x, z), (r) => {
    const c = SHUT[seed(k, 0, 0) % SHUT.length], w = s * 0.36, h = s * 1.15; for (const e of [1, -1]) { k.box('wood', e * (s * 0.5 + w / 2 + 0.03), 0, 0.05, w, h, 0.05, c); for (const y of [0.16, 0.74]) k.box('wood', e * (s * 0.5 + w / 2 + 0.03), h * y, 0.085, w * 0.92, 0.07, 0.025, '#4a3626'); }
    if (!high || r() > 0.36) return; k.box('wood', 0, -0.3, 0.2, s + 0.1, 0.2, 0.24, '#6a4a30'); const f = BLOOM[(r() * 4) | 0];
    for (let i = 0; i < 7; i++) { const g = i < 4, q = g ? 0.13 : 0.06; k.add('flag', new THREE.OctahedronGeometry(q).scale(1.3, 0.8, 0.9), ((g ? i / 3 : (i - 4) / 2) - 0.5) * s * (g ? 0.95 : 0.7), g ? -0.06 : 0.04, 0.2 + (g ? 0 : 0.06), r() * 3, r() * 3, 0, g ? '#4a6a34' : f); }
  });
}
export function eaves(k, w, d, rh, y, over = 0.45) {
  own(k, seed(k, w, d), () => {
    const hw = w / 2 + over, len = d + over * 2, a = Math.atan2(rh, hw), sl = Math.hypot(hw, rh) + 0.1, n = Math.round(d / 0.85);
    for (const e of [1, -1]) { for (const s of [1, -1]) k.add('wood', new THREE.BoxGeometry(sl, 0.26, 0.08), e * (hw / 2), y + rh / 2 - 0.05, s * (len / 2 + 0.02), 0, 0, -e * a, '#6a5040'); for (let i = 0; i <= n; i++) { const x = w / 2 + 0.16; k.add('wood', new THREE.BoxGeometry(0.62, 0.12, 0.11), e * x, y + rh * (1 - x / hw) - 0.13, -d / 2 + (i / n) * d, 0, 0, -e * a, '#5e4636'); } }
    for (const s of [1, -1]) { k.box('wood', 0, y + rh - 0.1, s * (len / 2 + 0.03), 0.13, 0.62, 0.1, '#6a5040'); }
  });
}
/** Väčšie svetlejšie kamene striedavo previazané na nárožiach. */
export function quoins(k, w, d, h) {
  own(k, seed(k, d, w), () => { for (const a of [1, -1]) for (const b of [1, -1]) for (let i = 0, y = -0.3; y < h - 0.3; i++, y += 0.42) { const o = i % 2; k.box('stone', a * (w / 2 - (o ? 0.24 : 0.13)), y, b * (d / 2 - (o ? 0.13 : 0.24)), o ? 0.58 : 0.36, 0.39, o ? 0.36 : 0.58, '#fff2e2'); } });
}
