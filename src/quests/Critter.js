import * as THREE from 'three';
import { angDiff, damp, dist2, yawTo } from '../core/math.js';
import { makeRig } from '../render/models.js';
import { animateBeast } from '../render/anim.js';
import { setLod } from '../render/lod.js';

const STILL = { scale: 1, stat: () => 0, stunT: 0, dodgeT: 0, hitT: 0, active: true, anim: null }, F = new THREE.Vector3(), R = Math.random;
/** Zviera bez boja: pasie sa a túla okolo domova, plaché pred hrdinom utečie. `call` je občasný hlas [zvuk, najmenej, najviac sekúnd, hlasitosť]. Domov je kruh [x, z, r] alebo ohrada [x0, z0, x1, z1]. */
export class Critter {
  constructor(g, o) {
    Object.assign(this, { g, speed: 0.9, run: 7, fear: 0, scale: 1, radius: 0.5, far: 70, v: 0, yaw: R() * 6.28, wait: R() * 6, callT: 6 + R() * 40, graze: 0, flee: 0, stuck: 0, happy: 0 }, o); const [x, z] = o.at ?? this.spot(); this.pos = new THREE.Vector3(x, 0, z); g.zoneMap.resolve(this.pos, this.radius); g.zoneMap.ground(this.pos);
    this.rig = o.make ? null : makeRig(o.model); this.group = this.rig?.group ?? o.make(); this.group.scale.multiplyScalar(this.scale); g.scene.add(this.group); this.body = { id: o.id ?? o.model, pos: this.pos };
  }
  spot() { const h = this.home; if (h.length > 3) return [h[0] + 0.9 + R() * (h[2] - h[0] - 1.8), h[1] + 0.9 + R() * (h[3] - h[1] - 1.8)]; const a = R() * 6.28, d = Math.sqrt(R()) * h[2]; return [h[0] + Math.cos(a) * d, h[1] + Math.sin(a) * d]; }
  /** Nový cieľ, ktorý neleží v strome ani v stene. */
  roam() { for (let i = 0; i < 8; i++) { const [x, z] = this.spot(); if (this.g.zoneMap.solidAt(F.set(x, this.g.zoneMap.heightAt(x, z) + 0.2, z), 'hero')) continue; this.goal = { x, z }; return; } this.goal = null; this.wait = 2; }
  scared() { const h = this.g.hero, hid = h.invisible; return this.fear && dist2(this.pos, h.pos) < this.fear * (hid ? 0.25 : (h.speedNow ?? 0) > 6 ? 1.35 : 1); }
  tick(dt) {
    const g = this.g, p = this.pos; this.happy = Math.max(0, this.happy - dt); if (dist2(p, g.hero.pos) > this.far + 25 && !this.keep) return; let want = 0, yaw = this.yaw;
    if (this.scared() && !(this.flee > 0.8)) { this.flee = 2.4 + R(); this.side = (R() - 0.5) * 1.1; if (!(this.shyT > g.time)) { this.shyT = g.time + 25; if (this.shy) g.audio.play(this.shy, p, 0.6); if (g.zone.id === 'les') g.audio.play('krik', p, 0.6); } }
    if (this.flee > 0) { this.flee -= dt; want = this.run; yaw = yawTo(g.hero.pos, p) + this.side; if (this.flee <= 0) { this.wait = 1.5 + R() * 2; this.goal = null; } }
    else if (this.follow) { const [q, r] = this.follow(), d = dist2(p, q); if (d > r) { want = Math.min(this.run, this.speed + (d - r) * 1.6); yaw = yawTo(p, q); } }
    else if (this.wait > 0) { this.wait -= dt; if (this.wait <= 0) this.roam(); }
    else if (!this.goal || dist2(p, this.goal) < 0.5) { this.wait = 3 + R() * 8; this.goal = null; } else { want = this.speed; yaw = yawTo(p, this.goal); }
    if (this.call && (this.callT -= dt) <= 0) { const [n, a, b, v] = this.call; this.callT = a + R() * (b - a); if (!g.fighting && this.flee <= 0) g.audio.play(n, p, v * (0.75 + R() * 0.25)); }
    this.v = damp(this.v, want, want > this.v ? 4 : 7, dt); if (this.v > 0.05) { this.yaw += angDiff(this.yaw, yaw) * (1 - Math.exp(-(this.flee > 0 ? 7 : 3) * dt)); const x = p.x, z = p.z; p.x += Math.sin(this.yaw) * this.v * dt; p.z += Math.cos(this.yaw) * this.v * dt; g.zoneMap.resolve(p, this.radius); if (this.home?.length > 3) { const h = this.home; p.x = Math.min(h[2] - 0.7, Math.max(h[0] + 0.7, p.x)); p.z = Math.min(h[3] - 0.7, Math.max(h[1] + 0.7, p.z)); } if (this.pool?.(p.x, p.z)) { p.x = x; p.z = z; this.goal = null; this.wait = 0.5; this.side = -(this.side ?? 0); } g.zoneMap.ground(p); this.stuck = Math.hypot(p.x - x, p.z - z) < this.v * dt * 0.3 ? this.stuck + dt : 0; if (this.stuck > 0.6) { this.stuck = 0; if (this.flee > 0) this.side = (this.side > 0 ? -1 : 1) * 1.2; else { this.goal = null; this.wait = 0.6; } } }
    this.graze = damp(this.graze, this.eats !== false && this.v < 0.15 && this.wait > 1.2 && this.happy <= 0 ? 1 : 0, 3, dt);
    const h = g.hero, q = this.push, d = dist2(p, h.pos), S = q + h.radius; if (q && d < S && d > 0.01) { h.pos.x = p.x + (h.pos.x - p.x) / d * S; h.pos.z = p.z + (h.pos.z - p.z) / d * S; g.zoneMap.resolve(h.pos, h.radius); }
  }
  view(dt) {
    const g = this.g, o = this.group, p = this.pos, cam = g.camera, x = p.x - cam.position.x, z = p.z - cam.position.z, d = Math.hypot(x, z); F.set(0, 0, -1).applyQuaternion(cam.quaternion); o.visible = !g.show && d < Math.min(this.far, g.gfx.dist) && !(d > 9 && x * F.x + z * F.z < -4); if (!o.visible) return; o.position.copy(p); o.rotation.y = this.yaw;
    if (!this.rig) { this.pose(o, dt); return; } setLod(this.rig, innerHeight * g.scale / (2 * Math.tan(cam.fov * Math.PI / 360)) * this.scale / Math.max(0.5, d)); this.acc = (this.acc ?? 0) + dt; if (d > 22 && this.acc < 0.03) return; const t = this.acc; this.acc = 0; let look = d < 14 && this.graze < 0.3 ? angDiff(this.yaw, yawTo(p, g.hero.pos)) : 0; if (Math.abs(look) > 1.6) look = 0; this.look = damp(this.look ?? 0, look, 3, t);
    animateBeast(this.rig, STILL, t, { speed: g.dialogue.active ? 0 : Math.min(this.v / this.scale ** 0.5, 7), idle: 0, graze: this.graze, rear: this.rear }); this.rig.b.neck.rotation.y += this.look * 0.6 * (1 - this.graze); if (this.wag) this.rig.b.tail1.rotation.y += Math.sin(g.time * 13) * 0.5 * this.wag;
  }
  dispose() { this.g.scene.remove(this.group); if (this.rig) this.rig.dispose(); else this.group.traverse((m) => { m.geometry?.dispose(); m.skeleton?.dispose(); }); }
}
