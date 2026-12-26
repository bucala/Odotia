import * as THREE from 'three';
import { grab } from '../core/net.js';

/** Fotografické povrchy (Poly Haven, CC0). Sťahujú sa až pre danú oblasť a v rozlíšení podľa kvality; kým neprídu, svet nosí jednoduché vypočítané textúry a hrá sa ďalej. */
const FILES = {}; for (const [p, u] of Object.entries(import.meta.glob(['../assets/povrch/*.webp', '../assets/modely/*.webp'], { query: '?url', import: 'default', eager: true }))) { const m = p.match(/([^/]+)_([cnd])_(\d+)\.webp$/); if (m) ((FILES[m[1]] ??= {})[m[2]] ??= {})[m[3]] = u; }
/** Úroveň: 0 iba farba, 1 celý materiál v 512, 2 v 1024, 3 v 2048 px. */
export const SIZES = [512, 512, 1024, 2048];
const pick = (o, n) => o?.[Object.keys(o).map(Number).sort((a, b) => a - b).filter((s) => s <= n).at(-1)];
export async function bitmap(url, flip = true) { const b = await grab(url); return createImageBitmap(new Blob([b], { type: 'image/webp' }), { imageOrientation: flip ? 'flipY' : 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); }

export class Skins {
  constructor(renderer) { this.r = renderer; this.sets = new Map(); this.users = new Map(); this.level = 1; this.ready = Promise.resolve(); }
  /** Materiál sa prihlási o povrchy: `skin = { names, put(sets) }`. `put(null)` ho vráti k jednoduchej podobe. */
  bind(m) { const s = m.userData.skin; if (!s) return; for (const n of s.names) { if (!this.users.has(n)) this.users.set(n, new Set()); this.users.get(n).add(m); } }
  /** Oblečie materiály aktuálnej oblasti a povrchy, ktoré už netreba, uvoľní z grafickej pamäte. */
  dress(mats, level, anis = 8) {
    this.level = level; this.anis = anis; for (const m of mats) this.bind(m); const need = new Set(); for (const m of mats) for (const n of m.userData.skin?.names ?? []) need.add(n);
    for (const [n, s] of this.sets) if (!need.has(n)) { this.sets.delete(n); for (const m of this.users.get(n) ?? []) m.userData.skin.put(null); this.users.delete(n); s.then((x) => x && this.free(x)); }
    return (this.ready = Promise.all([...need].map((n) => this.load(n))).then(() => { for (const m of mats) this.wear(m); }));
  }
  load(n) {
    const lv = this.level, old = this.sets.get(n); if (old?.lv === lv) return old;
    const p = (async () => {
      const F = FILES[n]; if (!F) return null; const N = SIZES[lv], want = lv ? ['c', 'n', 'd'] : ['c'], out = { lv };
      try { await Promise.all(want.map(async (k) => { const u = pick(F[k], N); if (u) out[k] = this.texture(await bitmap(u), k === 'c', n); })); } catch { this.free(out); return old ? await old : null; } // bez siete ostane, čo je
      if (this.sets.get(n) !== p) { this.free(out); return null; } if (old) old.then((x) => { if (x && x !== out) setTimeout(() => this.free(x), 3000); }); return out;
    })(); p.lv = lv; this.sets.set(n, p); return p;
  }
  async wear(m) { const s = m.userData.skin; if (!s) return; const lv = this.level, L = await Promise.all(s.names.map((n) => this.sets.get(n))); if (lv === this.level && L.every(Boolean)) s.put(L, lv); }
  texture(img, srgb) {
    const t = new THREE.Texture(img); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = Math.min(this.anis, this.r.capabilities.getMaxAnisotropy()); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
    t.onUpdate = () => { t.onUpdate = null; img.close?.(); }; this.r.initTexture(t); return t; // obrázok po nahraní do karty netreba držať aj v pamäti
  }
  free(x) { for (const k of ['c', 'n', 'd']) x[k]?.dispose(); }
}
