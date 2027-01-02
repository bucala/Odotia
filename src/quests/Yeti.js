import * as THREE from 'three';
import { angDiff, dist2, yawTo } from '../core/math.js';
import { makeRig } from '../render/models.js';
import { animateHuman } from '../render/anim.js';
import { waypoint } from '../world/route.js';

const M = new THREE.Matrix4(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0), P = new THREE.Vector3();
const PEACE = new Set(['priepast', 'komnata', 'hviezdy', 'kaplnka', 'vyhna', 'arena', 'pristav', 'hrbol', 'rad', 'pyramida', 'chodba', 'tunel', 'ostrov', 'jaskyna']);

/** Yetoslav: snežný obor, ktorý nikomu neublíži, kým ho niekto nevyprovokuje. Potom rúca stromy a beží za hrdinom cez všetky kraje. */
export class Yeti {
  constructor(game) { this.g = game; this.on = false; this.logs = []; }
  get cfg() { return this.g.data.life.yeti; }
  get s() { return (this.g.life.yeti ??= { rage: 0, hits: 0, hi: 0 }); }
  get angry() { return this.on && this.s.rage > 0; }
  /** Po uspávanke doma pokojne spí. Vyprovokovať sa dá ďalej. */
  get spi() { return !!this.g.flags.cencule_visia && this.g.zone?.id === this.cfg.zone && !this.angry && !this.gone; }
  get home() { return this.g.data.zones[this.cfg.zone].lair; }

  enter(id) {
    const C = this.cfg, s = this.s; if (PEACE.has(id)) { s.rage = 0; return; } this.late = 0; if (this.on) return; // v otvorenom svete prebehol cez hranicu spolu s hrdinom
    if (s.rage > 0) { this.late = 4.5; return; } if (id === C.zone) this.spawn(...this.home);
  }
  spawn(x, z, yaw = 0) {
    const g = this.g, d = g.data.allies.yetoslav, r = (this.rig = makeRig(d.model)); r.group.scale.setScalar(d.scale); g.scene.add(r.group); this.pos = new THREE.Vector3(x, 0, z); this.free(this.pos); g.zoneMap.ground(this.pos); this.yaw = yaw * Math.PI / 180; this.on = true; this.v = 0; this.anim = null; this.act = 0; this.stuck = 0; this.leap = null; this.walked = 0; this.body = { id: 'yetoslav', name: d.name, scale: d.scale, pos: this.pos, def: d, stat: () => 0, stunT: 0, dodgeT: 0, hitT: 0, active: true, anim: null, uid: -7, yaw: this.yaw };
  }
  clear() { if (this.rig) { this.g.scene.remove(this.rig.group); this.rig.dispose(); } this.rig = null; this.on = false; this.gone = null; for (const l of this.logs) this.g.scene.remove(l.o); this.logs = []; }
  free(p) { this.g.zoneMap.resolve(p, 0.9); return p; }
  say(l, now) { this.g.bus.emit('bark', { ...l, now }); }

  /** Pokoj a hnev. Pozdrav znesie dvakrát, tretí raz varuje, štvrtý raz mu rupnú nervy. */
  near(t) { if (!this.on || this.angry || this.gone) return; const d = dist2(this.pos, this.g.hero.pos) - 2; if (d < 3) t(d, { at: this.body, label: this.s.hi < 3 ? 'Pozdraviť Yetoslava' : 'Podpichnúť Yetoslava', go: () => this.greet() }); }
  greet() { const s = this.s, C = this.cfg; s.hi++; if (s.hi <= C.poke - 1) return this.say(C.calm[(s.hi - (this.spi ? 0 : 1)) % C.calm.length], true); if (s.hi === C.poke) return this.say(C.close, true); this.provoke(); }
  provoke() { const s = this.s, g = this.g; if (this.angry || !this.on || this.gone) return; s.rage = this.cfg.rage; s.hits = 0; s.hi = 0; this.act = 1.5; this.play('raise', 1.5); this.say(this.cfg.angry, true); g.bus.emit('bark', this.cfg.run); g.audio.play('roar', this.pos, 1, 0, 0.72); g.fx.shake(0.6, this.pos); g.fx.dust(this.pos.clone(), 5, 30, '#e8f0ff', { speed: 2 }); g.hud.toast('Yetoslav sa nahneval', 'Utekaj, kým nevychladne'); g.save(); }
  /** Útok hrdinu jeho smerom sa ráta ako provokácia. */
  struck(slot) { if (!this.on || this.gone || this.angry || !['a1', 'a2', 'a3', 'super'].includes(slot)) return; const g = this.g, h = g.hero, a = h.ability(slot), d = dist2(h.pos, this.pos), off = Math.abs(angDiff(h.yaw, yawTo(h.pos, this.pos))), far = ['projectile', 'boomerang', 'volley', 'tornado'].includes(a?.type); if (d < 5 && off < 1.2 || (far && d < 26 && off < Math.max(0.08, 1.5 / d)) || (slot === 'super' && d < 9)) this.provoke(); }
  play(name, dur, windup = 0.45) { this.anim = { name, t: 0, dur, windup }; }

  tick(dt) {
    const g = this.g, s = this.s, C = this.cfg; this.fall(dt); if (this.late > 0 && (this.late -= dt) <= 0) this.arrive(); if (!this.on) { if (s.rage > 0) s.rage -= dt; return; }
    const h = g.hero, p = this.pos, d = dist2(p, h.pos), b = this.body; if (this.anim && (this.anim.t += dt) > this.anim.dur) this.anim = null; b.anim = this.anim;
    if (this.gone) { this.gone.t -= dt; this.move(this.gone, 3.2, dt); if (this.gone.t <= 0) { g.fx.dust(p.clone(), 3, 40, '#f0f6ff', { up: 3 }); g.audio.play('vanish', p); this.clear(); } return; }
    if (!this.angry) { this.v = 0; if (d < 16 && !s.met) { s.met = true; this.say(C.warn); } if (d < 9 && !this.spi) this.turn(h.pos, dt, 2); const R = 1.05 + h.radius; if (d < R && d > 0.01) { h.pos.x = p.x + (h.pos.x - p.x) / d * R; h.pos.z = p.z + (h.pos.z - p.z) / d * R; } return; }
    s.rage -= dt; if (s.rage <= 0 || g.boss) return this.calm(); if ((this.talkT = (this.talkT ?? 9) - dt) <= 0) { this.talkT = 14 + Math.random() * 12; this.say(g.homes.now ? C.house : C.chase[(this.cn = (this.cn ?? 0) + 1) % C.chase.length]); }
    if (this.leap) return this.jump(dt); if (this.act > 0) { this.act -= dt; this.v = 0; if (this.blow !== undefined && (this.blow -= dt) <= 0) { this.blow = undefined; this.slam(); } return; }
    if (d < 3.4 && !g.homes.now) { this.act = 1.5; this.blow = 0.62; this.play('overhead', 1.3); this.turn(h.pos, 1, 9); return; }
    // hrdina v dome: obor chodí pred dverami a čaká
    const to = g.homes.now ? g.homes.now.outside : waypoint(g.zone.def, p, h.pos) ?? h.pos, D = dist2(p, to); if (g.homes.now && D < 5) { this.v = 0; this.turn(to, dt, 3); return; }
    const x = p.x, z = p.z; this.move(to, d > 30 ? 9.5 : g.data.allies.yetoslav.stats.speed + 0.6, dt); const went = Math.hypot(p.x - x, p.z - z) / Math.max(dt, 1e-3); this.stuck = went < 2.2 ? this.stuck + dt : Math.max(0, this.stuck - dt * 2); if (this.stuck > 1.6) this.hop();
  }
  turn(to, dt, k) { this.yaw += angDiff(this.yaw, yawTo(this.pos, to)) * (1 - Math.exp(-k * dt)); this.body.yaw = this.yaw; }
  move(to, v, dt) {
    const g = this.g, p = this.pos; this.turn(to, dt, 4.5); this.v += (v - this.v) * Math.min(1, dt * 3); p.x += Math.sin(this.yaw) * this.v * dt; p.z += Math.cos(this.yaw) * this.v * dt; if (this.angry) this.smash(); this.free(p); g.zoneMap.ground(p);
    if ((this.walked += this.v * dt) > 2.6) { this.walked = 0; const d = dist2(p, g.hero.pos); g.audio.play('stomp', p, 1, 0, 0.7); if (d < 26) g.fx.shake(0.16, p); g.fx.dust(p.clone(), 1.2, 8, g.zone.id === 'mraz' ? '#f0f6ff' : '#a8947c'); }
  }
  /** Strom v ceste: odstráni sa kolízia aj inštancia a na jej mieste padne samostatný model. */
  smash() {
    const g = this.g, m = g.zoneMap, p = this.pos; for (const c of [...m.near(p.x, p.z)]) { if (c.h !== 6 || !(c.r < 1) || Math.hypot(c.x - p.x, c.z - p.z) > c.r + 1.5) continue; m.removeStatic(c); this.fell(c); if (!this.anim) this.play('slash', 0.7, 0.3); }
  }
  fell(c) {
    const g = this.g, parts = []; for (const root of g.zone.meshes.filter((o) => o.userData.trees)) root.traverse((o) => { if (!o.isInstancedMesh || o.userData.hlbka) return; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); const e = M.elements; if (Math.hypot(e[12] - c.x, e[14] - c.z) < 0.5 && Math.abs(e[0]) + Math.abs(e[2]) > 1e-4) { const q = new THREE.Mesh(o.geometry, o.material); M.decompose(q.position, q.quaternion, q.scale); q.position.set(0, 0, 0); if (o.instanceColor) { q.material = o.material.clone(); q.material.onBeforeCompile = o.material.onBeforeCompile; q.material.customProgramCacheKey = o.material.customProgramCacheKey; const k = new THREE.Color(); o.getColorAt(i, k); q.material.color.multiply(k); } q.castShadow = true; parts.push(q); o.setMatrixAt(i, ZERO); o.instanceMatrix.needsUpdate = true; const pre = o.userData.pre; if (pre) { pre.setMatrixAt(i, ZERO); pre.instanceMatrix.needsUpdate = true; } } } });
    P.set(c.x, g.zoneMap.heightAt(c.x, c.z), c.z); g.audio.play('strom', P, 1); g.fx.debris(P.clone().setY(P.y + 1), 9, '#8a6a48', { speed: 5, size: 0.14 }); g.fx.dust(P.clone(), 2, 16, '#c8c0b0'); if (!parts.length) return; const o = new THREE.Group(); o.add(...parts); o.position.copy(P); g.scene.add(o); const a = this.yaw + (Math.random() - 0.5) * 0.8; this.logs.push({ o, t: 0, x: new THREE.Vector3(Math.cos(a), 0, -Math.sin(a)) }); this.felled = (this.felled ?? 0) + 1; if (this.logs.length > 16) g.scene.remove(this.logs.shift().o);
  }
  fall(dt) { for (const l of this.logs) { if (l.t >= 1.3) continue; l.t += dt; const u = Math.min(1, l.t / 1.3); l.o.quaternion.setFromAxisAngle(l.x, u * u * 1.48); if (u === 1) { this.g.fx.dust(l.o.position.clone(), 3, 18, '#d8d8d8'); this.g.fx.shake(0.15, l.o.position); } } }
  /** Keď ho zastaví múr, jednoducho ho preskočí. */
  hop() { const h = this.g.hero, a = Math.atan2(this.pos.x - h.pos.x, this.pos.z - h.pos.z), D = Math.min(dist2(this.pos, h.pos) - 4.5, 20), q = { x: this.pos.x - Math.sin(a) * D, z: this.pos.z - Math.cos(a) * D }; this.free(q); this.stuck = 0; this.leap = { t: 0, a: this.pos.clone(), b: new THREE.Vector3(q.x, this.g.zoneMap.heightAt(q.x, q.z), q.z) }; this.play('raise', 1.2); this.g.audio.play('growl', this.pos, 1, 0, 0.6); }
  jump(dt) { const L = this.leap, g = this.g; L.t += dt / 1.1; const u = Math.min(1, L.t); this.pos.lerpVectors(L.a, L.b, u); this.pos.y += Math.sin(u * Math.PI) * 9; if (u < 1) return; this.leap = null; this.act = 0.5; g.fx.smash(this.pos.clone(), 3.5, '#bfe0ff'); g.audio.play('smash', this.pos); g.fx.shake(0.5, this.pos); }
  /** Úder bolí, ale nikdy nezabije. Po treťom sú si kvit. */
  slam() {
    const g = this.g, h = g.hero, s = this.s, p = P.set(this.pos.x + Math.sin(this.yaw) * 2.4, this.pos.y, this.pos.z + Math.cos(this.yaw) * 2.4).clone(); g.fx.smash(p, 3.4, '#bfe0ff'); g.audio.play('smash', p); g.fx.shake(0.6, p); if (dist2(p, h.pos) > 3.6 || h.dodgeT > 0 || h.stat('invulnerable', 0) > 0) return;
    if (h.form) { this.act = 1; return; } const n = Math.min(Math.round(h.maxHp * 0.22), Math.max(0, Math.floor(h.hp) - 1)); h.hp -= n; g.fx.text(h, n, 'hurt'); g.audio.play('hurt', h.pos); h.push(new THREE.Vector3(h.pos.x - this.pos.x, 0, h.pos.z - this.pos.z).normalize(), 15); this.act = 2.2; if (++s.hits >= 3) { this.say(this.cfg.caught, true); s.rage = 0; this.leave(); }
  }
  calm() { this.s.rage = 0; this.say(this.cfg.tired); this.leave(); }
  /** Odkráča preč a zmizne v snehu; doma ho hrdina pri ďalšej návšteve nájde počítať vločky. */
  leave() { const g = this.g, a = yawTo(g.hero.pos, this.pos), L = this.home; this.gone = g.zone.id === this.cfg.zone ? { x: L[0], z: L[1], t: 9 } : { x: this.pos.x + Math.sin(a) * 30, z: this.pos.z + Math.cos(a) * 30, t: 6 }; this.s.hits = 0; g.save(); }
  /** Do ďalšieho kraja dobehne pár sekúnd za hrdinom, tam, kade prišiel. */
  arrive() { const g = this.g, h = g.hero.pos, c = g.checkpoint ?? h; if (this.s.rage <= 0) return; let q = { x: c.x, z: c.z }; if (dist2(q, h) < 7) q = { x: h.x - Math.sin(g.hero.yaw) * 10, z: h.z - Math.cos(g.hero.yaw) * 10 }; this.spawn(q.x, q.z); this.act = 1; this.play('raise', 1.2); g.audio.play('roar', this.pos, 1, 0, 0.72); g.fx.smash(this.pos.clone(), 4, '#bfe0ff'); g.fx.shake(0.5, this.pos); this.say(this.cfg.chase[2], true); }

  view(dt) {
    if (!this.on) return; const g = this.g, r = this.rig, d = dist2(this.pos, g.hero.pos); r.group.position.copy(this.pos); r.group.rotation.y = this.yaw; const o = { speed: g.dialogue.active ? 0 : this.v / 1.9, idle: 0, guard: this.angry, mood: this.angry ? 'angry' : undefined, pose: this.spi ? 'sleep' : !this.angry && !this.gone && d > 9 ? 'sit' : undefined }; if (d < 12 && !this.spi) { o.look = angDiff(this.yaw, yawTo(this.pos, g.hero.pos)); if (Math.abs(o.look) > 1.6) o.look = undefined; } o.talk = g.hud.voice === 'yetoslav' && g.hud.speaking; if (r.group.visible) animateHuman(r, this.body, dt, o);
  }
}
