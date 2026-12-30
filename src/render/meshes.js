import * as THREE from 'three';
import { grab } from '../core/net.js';
import META from '../assets/modely/modely.json' with { type: 'json' };
import { thin } from './lod.js';
import { RELIEF, define } from '../world/kit.js';

/** Podrobné modely predmetov a skál (Poly Haven, CC0). Stavebnica si pamätá, kde majú stáť; kým sa nestiahnu alebo pri nízkej kvalite, stojí tam jednoduchý tvar z dosiek. */
const BIN = {}; for (const [p, u] of Object.entries(import.meta.glob('../assets/modely/*.bin', { query: '?url', import: 'default', eager: true }))) BIN[p.match(/([^/]+)\.bin$/)[1]] = u;
/** Vzdialenosti v metroch, po ktorých sa podrobnosť znižuje; posledná je koniec dohľadu. */
const REACH = { 1: [0, 9, 70], 2: [7, 26, 95], 3: [14, 45, 130] };
/** Odkiaľ stačia jednoduchšie stromy. */
const WOODS = [0, 20, 62, 110];
/** Odkiaľ na slabších zariadeniach stačí strom z pár vetiev a bez kmeňa. */
const THICKET = [45, 75, 1e9, 1e9];
/** Odkiaľ stačí redšia sieť terénu. */
const GROUND = [14, 34, 70, 130];
const M = new THREE.Matrix4(), P = new THREE.Vector3(), SPH = new THREE.Sphere(new THREE.Vector3(), 1e5);

export class Meshes {
  constructor() { this.geo = new Map(); this.mat = new Map(); this.list = []; this.level = 0; this.eye = new THREE.Vector3(1e9, 0, 0); this.korene = []; this.ready = Promise.resolve(); }
  /** Nájde v scéne všetky miesta pre modely. Pri úrovni 0 vráti jednoduché tvary. */
  dress(scene, level) {
    this.level = level; this.list = []; this.woods = []; this.tiles = []; const simple = []; scene.traverse((o) => { if (o.userData.model) this.list.push(o); if (o.userData.lod) this.woods.push(o); if (o.userData.tile) this.tiles.push(o); if (o.userData.simple) simple.push(o); }); this.eye.set(1e9, 0, 0);
    if (!level) { for (const h of this.list) h.visible = false; for (const s of simple) s.visible = true; return (this.ready = Promise.resolve()); }
    const names = [...new Set(this.list.map((h) => h.userData.model))]; return (this.ready = Promise.all(names.map((n) => this.load(n))).then((L) => { if (!this.level) return; const bad = new Set(names.filter((_, i) => !L[i])); for (const h of this.list) if (!bad.has(h.userData.model)) this.fill(h); this.list = this.list.filter((h) => !bad.has(h.userData.model)); for (const s of simple) s.visible = s.parent.children.some((c) => c.userData.model && bad.has(c.userData.model)); this.eye.set(1e9, 0, 0); }));
  }
  names() { return this.list.map((h) => this.material(h.userData.model)); }
  /** Dodatočne pridaná skupina (dom, do ktorého sa práve dá vojsť, predmet úlohy). */
  adopt(root) { const L = []; root.traverse((o) => { if (o.userData.model && !this.list.includes(o)) L.push(o); }); if (!this.level || !L.length) return []; this.list.push(...L); const go = Promise.all(L.map((h) => this.fill(h))); go.then(() => { for (const h of L) if (h.children.length) for (const c of h.parent.children) if (c.userData.simple) c.visible = false; }); return L.map((h) => this.material(h.userData.model)); }
  /** Celý susedný kraj, ktorý pribudol za hry. Vráti povrchy, ktoré treba dotiahnuť, a sľub, že modely stoja. */
  sused(root, L = []) { const simple = []; root.traverse((o) => { if (o.userData.model) L.push(o); if (o.userData.lod) this.woods.push(o); if (o.userData.tile) this.tiles.push(o); if (o.userData.simple) simple.push(o); }); if (!this.level) { for (const h of L) h.visible = false; return { mats: [], ready: Promise.resolve() }; } this.list.push(...L); return { mats: L.map((h) => this.material(h.userData.model)), ready: Promise.all(L.map((h) => this.fill(h))).then(() => { for (const s of simple) s.visible = s.parent.children.some((c) => c.userData.model && !c.children.length); }) }; }
  odober(root) { const L = new Set(); root.traverse((o) => L.add(o)); for (const k of ['list', 'woods', 'tiles']) this[k] = this[k].filter((o) => !L.has(o)); }
  load(n) {
    if (!this.geo.has(n)) this.geo.set(n, (async () => { try { const b = await grab(BIN[n]), { lo, hi, lods } = META[n]; return lods.map(([v, nv, i, ni]) => { const B = new THREE.InterleavedBuffer(new Uint16Array(b, v, nv * 8), 8), raw = new Int8Array(b, v, nv * 16), nn = new Float32Array(nv * 3), pos = new Float32Array(nv * 3), g = new THREE.BufferGeometry(); for (let q = 0; q < nv; q++) B.array[q * 8 + 7] = 65535 - B.array[q * 8 + 7]; for (let q = 0; q < nv; q++) for (let k = 0; k < 3; k++) { pos[q * 3 + k] = lo[k] + B.array[q * 8 + k] / 65535 * (hi[k] - lo[k]); nn[q * 3 + k] = raw[q * 16 + 8 + k] / 127; } g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(nn.map((x) => x * 127)), 3, true)); g.setAttribute('uv', new THREE.InterleavedBufferAttribute(B, 2, 6, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(b, i, ni), 1)); g.boundingSphere = SPH; g.userData.shared = true; return g; }).flatMap((g, _, L) => (L.length > 1 || !META[n].mask ? [g] : [g, thin(g, 0.08), thin(g, 0.15)])); } catch { this.geo.delete(n); return null; } })());
    return this.geo.get(n);
  }
  material(n) {
    const id = META[n].tex ?? n; if (this.mat.has(id)) return this.mat.get(id); const mask = META[n].mask, m = new THREE.MeshStandardMaterial({ color: '#8a7a68', roughness: 0.85, metalness: 0, ...(mask ? { alphaTest: 0.45, side: THREE.DoubleSide } : {}) }), rock = /boulder|stone|statue|stump|trunk/.test(id);
    m.userData.skin = { names: [id], put(S) { const s = S?.[0]; m.map = s?.c ?? null; m.normalMap = s?.n ?? null; m.roughnessMap = m.metalnessMap = m.aoMap = s?.d ?? null; m.color.set(s ? (rock ? '#cfc8c0' : '#ffffff') : '#8a7a68'); m.roughness = s?.d ? 1 : 0.85; m.metalness = s?.d ? 1 : 0; m.alphaToCoverage = !!mask && RELIEF.msaa; m.needsUpdate = true; } };
    define(m, {}); this.mat.set(id, m); return m;
  }
  async fill(h) {
    const G = await this.load(h.userData.model), at = h.userData.at, N = at.length / 16; if (!G) return; if (!h.children.length) for (const [l, g] of G.entries()) { const m = new THREE.InstancedMesh(g, this.material(h.userData.model), N); m.count = 0; m.frustumCulled = false; m.castShadow = l < 2 || G.length < 3; m.receiveShadow = true; m.matrixAutoUpdate = false; if (h.userData.tint) m.setColorAt(0, new THREE.Color(1, 1, 1)); h.add(m); }
    h.visible = true; this.sort(h, this.last ?? new THREE.Vector3());
  }
  /** Rozdelí kusy medzi stupne podrobnosti podľa vzdialenosti od kamery. */
  sort(h, eye) {
    const R = REACH[this.level] ?? REACH[1], L = h.children, at = h.userData.at, tint = h.userData.tint; if (!L.length) return; for (const m of L) m.count = 0; h.updateWorldMatrix(true, false); const c = this.c ??= new THREE.Color();
    for (let i = 0; i < at.length / 16; i++) { M.fromArray(at, i * 16); const s = Math.hypot(at[i * 16], at[i * 16 + 1], at[i * 16 + 2]), d = P.setFromMatrixPosition(M).applyMatrix4(h.matrixWorld).distanceTo(eye) / Math.min(3, Math.max(0.3, s * h.userData.big / 1.3)); if (d > R[2]) continue; const m = L[Math.min(L.length - 1, d < R[0] ? 0 : d < R[1] ? 1 : 2)]; m.setMatrixAt(m.count, M); if (tint) m.setColorAt(m.count, c.setHex(tint[i])); m.count++; }
    for (const m of L) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }
  update(eye) { this.last = eye; if (this.eye.distanceToSquared(eye) < 4) return; this.eye.copy(eye); for (const k of this.korene) k.worldToLocal((k.userData.oko ??= new THREE.Vector3()).copy(eye)); for (const o of this.woods ?? []) { const s = o.boundingSphere, d = P.copy(s.center).distanceTo(o.userData.koren?.userData.oko ?? eye) - s.radius * 0.7, q = d > (o.userData.reach ?? 1e9) ? null : o.userData.lod[d > THICKET[this.level] ? 2 : !this.level || d > WOODS[this.level] ? 1 : 0]; o.visible = !!q; if (q) o.geometry = q; } for (const o of this.tiles ?? []) o.geometry = o.userData.tile[o.geometry.boundingBox.distanceToPoint(o.userData.koren?.userData.oko ?? eye) > GROUND[this.level] ? 1 : 0]; if (!this.level) return; for (const h of this.list) this.sort(h, eye); }
}
/** Rozmery modelu, aby ho stavebnica vedela natiahnuť na potrebnú veľkosť. */
export const sizeOf = (n) => META[n].hi.map((v, k) => v - META[n].lo[k]);
