import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { rng } from '../core/math.js';

/** Kde smú stáť: kruhy [x, z, polomer, koľko]. Presné miesto sa nájde tak, aby nič nezavadzalo. */
export const MIESTA = {
  mesto: [[0, 30, 14, 4], [-24, 6, 12, 3], [24, 4, 12, 3], [0, -30, 13, 3]], les: [[-22, 56, 9, 5], [10, 6, 16, 3]], hrad: [[0, 36, 14, 4], [0, -10, 12, 3], [36, 0, 14, 3]],
  podsvetie: [[0, 40, 14, 4], [0, 0, 16, 3]], baziny: [[0, 0, 26, 4]], mraz: [[0, 0, 26, 4]], pust: [[-80, 18, 8, 4], [45, 31, 8, 4], [22, 24, 6, 3], [40, -40, 12, 3]], pristav: [[-20, 14, 12, 5], [18, 12, 12, 5]], arena: [[0, 0, 15, 8]],
};
const ZVUK = { vaza: 'crepy' }, DRUHY = ['sud', 'vaza', 'debna'], FARBA = { sud: ['#8a6238', '#6b4a2a'], debna: ['#a07a4a', '#7a5a34'], vaza: ['#b4643c', '#d89a68'] };
let geo = null;
const farba = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), q = new THREE.Color(c); for (let i = 0; i < n; i++) { const k = 0.8 + 0.3 * Math.abs(Math.sin(i * 12.9)); a.set([q.r * k, q.g * k, q.b * k], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g.index ? g.toNonIndexed() : g; };
function tvary() {
  const L = (p, n = 16) => new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), n), ring = (r, y) => farba(new THREE.TorusGeometry(r, 0.016, 5, 20).rotateX(Math.PI / 2).translate(0, y, 0), '#3c3f46');
  const box = (w, h, d, x, y, z, c) => farba(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c), H = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) H.push(box(0.09, 0.62, 0.09, sx * 0.27, 0.31, sz * 0.27, '#6b4a2a')); for (const y of [0.04, 0.58]) for (const s of [-1, 1]) { H.push(box(0.64, 0.08, 0.05, 0, y, s * 0.3, '#6b4a2a'), box(0.05, 0.08, 0.64, s * 0.3, y, 0, '#6b4a2a')); }
  return { sud: mergeGeometries([farba(L([[0, 0], [0.24, 0], [0.31, 0.2], [0.33, 0.38], [0.31, 0.56], [0.25, 0.76], [0.23, 0.76], [0.23, 0.72], [0, 0.72]]), '#8a6238'), ring(0.285, 0.12), ring(0.325, 0.3), ring(0.325, 0.47), ring(0.275, 0.65)]), debna: mergeGeometries([box(0.56, 0.58, 0.56, 0, 0.31, 0, '#a07a4a'), ...H]), vaza: farba(L([[0, 0], [0.13, 0], [0.24, 0.16], [0.27, 0.3], [0.2, 0.46], [0.1, 0.54], [0.1, 0.6], [0.15, 0.65], [0.13, 0.66], [0.08, 0.6], [0.08, 0.5]], 18), '#b4643c') };
}
/** Sudy, debny a vázy, ktoré sa dajú rozbiť. Každý druh je jedna sieť, po rozbití sa kus schová a rozletí sa na úlomky. */
export class Rozbitne {
  constructor(game) { this.g = game; this.list = []; this.mesh = {}; this.pol = new THREE.Matrix4(); }
  clear() { for (const m of Object.values(this.mesh)) { this.g.scene.remove(m); m.dispose(); } this.mesh = {}; this.list = []; }
  enter(id) {
    const g = this.g, M = MIESTA[id], map = g.zoneMap; if (!M) return; geo ??= tvary(); const r = rng(id.length * 97 + id.charCodeAt(0)), P = { x: 0, y: 0, z: 0 }, volne = (x, z) => { P.x = x; P.z = z; P.y = map.heightAt(x, z); if (map.solidAt({ x, y: P.y + 0.1, z })) return false; for (let i = 0; i < 6; i++) { const a = i * 1.047; if (map.solidAt({ x: x + Math.cos(a) * 0.9, y: P.y + 0.1, z: z + Math.sin(a) * 0.9 }) || Math.abs(map.heightAt(x + Math.cos(a), z + Math.sin(a)) - P.y) > 0.5) return false; } if (map.bounds.walk) { const o = { x, z }; map.clampWalk(o, 0.8, map.bounds.walk); if (Math.hypot(o.x - x, o.z - z) > 0.01) return false; } const blizko = (q, d) => Math.hypot(q[0] - x, q[1] - z) < d, D = g.zone.def; return !blizko(D.spawn ?? [999, 999], 4) && !(D.portals ?? []).some((q) => q.pos && blizko(q.pos, 4)) && !(D.props ?? []).some((q) => q.pos && blizko(q.pos, 2)) && !g.npcs.some((n) => Math.hypot(n.pos.x - x, n.pos.z - z) < 2.2) && !(id === 'baziny' && P.y < -0.1) && !(id === 'les' && P.y < -0.6); };
    for (const [cx, cz, R, n] of M) for (let i = 0; i < n; i++) for (let t = 0; t < 14; t++) { const a = r() * 6.283, d = Math.sqrt(r()) * R, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (!volne(x, z) || this.list.some((o) => Math.hypot(o.x - x, o.z - z) < 1)) continue; this.list.push({ x, z, y: map.heightAt(x, z), druh: DRUHY[Math.floor(r() * 3)], rot: r() * 6.28, s: 0.9 + r() * 0.3 }); break; }
    const Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0); for (const k of DRUHY) { const L = this.list.filter((o) => o.druh === k); if (!L.length) continue; const m = (this.mesh[k] = new THREE.InstancedMesh(geo[k], mat(), L.length)); m.castShadow = m.receiveShadow = true; L.forEach((o, i) => { o.i = i; m.setMatrixAt(i, this.pol.compose(new THREE.Vector3(o.x, o.y, o.z), Q.setFromAxisAngle(Y, o.rot), new THREE.Vector3(o.s, o.s, o.s))); o.col = map.add({ x: o.x, z: o.z, r: 0.3 * o.s, h: 0.7 * o.s }); }); m.computeBoundingSphere(); g.scene.add(m); }
  }
  /** Úder v kruhu alebo v kuželi pred postavou. */
  zasah(p, r, yaw, arc) { for (let i = this.list.length - 1; i >= 0; i--) { const o = this.list[i], dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz); if (d > r + 0.35 || Math.abs((p.y ?? o.y) - o.y) > 2.6) continue; if (yaw !== undefined && d > 0.8 && Math.abs(((Math.atan2(dx, dz) - yaw + 9.4248) % 6.2832) - 3.1416) > arc / 2) continue; this.rozbi(o); } }
  bod(p) { for (let i = 0; i < this.list.length; i++) { const o = this.list[i]; if (Math.hypot(o.x - p.x, o.z - p.z) < 0.5 && p.y - o.y < 1 && p.y > o.y - 0.4) { this.rozbi(o); return true; } } return false; }
  rozbi(o) {
    const g = this.g, m = this.mesh[o.druh], p = new THREE.Vector3(o.x, o.y + 0.35, o.z); this.list.splice(this.list.indexOf(o), 1); m.setMatrixAt(o.i, this.pol.makeScale(0, 0, 0)); m.instanceMatrix.needsUpdate = true; g.zoneMap.removeStatic(o.col); for (const c of FARBA[o.druh]) g.fx.debris(p, o.druh === 'vaza' ? 9 : 7, c, { speed: 3.6, size: 0.1 }); g.fx.dust(p, 0.5, 6); g.audio.play(ZVUK[o.druh] ?? 'rozbi', p, 0.9);
    const q = Math.random(), najdi = q < 0.34 ? { byliny: 1 } : q < 0.48 ? { ruda: 1 } : null; if (najdi) g.ext.najdi(najdi, p); else if (q > 0.86 && g.hero.hp < g.hero.maxHp) { g.hero.heal(g.hero.maxHp * 0.08); g.fx.healing(g.hero.pos.clone(), '#8fe08a'); }
  }
  tick() { const h = this.g.hero; if (h && this.list.length && (h.dash || h.dodgeT > 0 || (h.ride && h.speedNow > 6))) this.zasah(h.pos, h.ride ? 0.9 : 0.5); }
}
let M = null; const mat = () => (M ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, side: THREE.DoubleSide }));
