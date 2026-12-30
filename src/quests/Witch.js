import { naraz } from '../world/kit.js';
import * as THREE from 'three';
import { clamp, dist2 } from '../core/math.js';
import { Kit } from '../world/kit.js';

const dummy = { add() {} }, TAU = Math.PI * 2, V = new THREE.Vector3();
/** Ktorá truhlica stojí za jediné použitie kompasu: zamknutá pred voľnou, vzácnejšia pred bežnou. */
export const worth = (c, bag) => (c.item && !bag.items.includes(c.item) ? 10 * bag.get(c.item).tier : 0) + (c.locked ? 6 : 0) + (c.coins ?? 0) * 0.02;

const jaws = (k, s) => { for (let i = 0; i < 9; i++) { const a = (i / 8) * Math.PI; k.add('metal', new THREE.ConeGeometry(0.045, 0.2, 5), Math.cos(a) * 0.52, 0.1, s * Math.sin(a) * 0.52, 0, 0, 0, '#c8ccd2'); } k.add('metal', new THREE.TorusGeometry(0.52, 0.035, 7, 22, Math.PI), 0, 0.02, 0, s * Math.PI / 2, 0, 0, '#6a6660'); };
/** Podoba pascí. Každá vráti skupinu a pohyblivé časti. */
const MAKE = {
  celuste(scene) { const g = new THREE.Group(), base = new Kit(dummy, 2), A = new Kit(dummy, 3), B = new Kit(dummy, 4); base.cyl('metal', 0, 0, 0, 0.3, 0.28, 0.05, '#7a4a34', 14); base.box('metal', 0, 0, 0, 1.25, 0.04, 0.08, '#5a5650'); for (let i = 0; i < 5; i++) base.add('metal', new THREE.TorusGeometry(0.06, 0.016, 6, 10), 0.68 + i * 0.09, 0.03, 0, Math.PI / 2, i % 2 ? 0.6 : 0, 0, '#5a5650'); jaws(A, 1); jaws(B, -1); const a = A.finish(g), b = B.finish(g); base.finish(g); scene.add(g); return { g, a, b }; },
  sliz(scene) { const g = new THREE.Group(), k = new Kit(dummy, 5); for (let i = 0; i < 6; i++) { const a = i * 1.05, q = i ? 0.95 : 0; k.add('glow', new THREE.CircleGeometry(i ? 0.75 : 1.5, 40), Math.sin(a) * q, 0.035 + i * 0.002, Math.cos(a) * q, -Math.PI / 2, 0, 0, '#5ad838', { vary: 0.1 }); } k.finish(g); const m = new THREE.MeshStandardMaterial({ color: '#8aff5a', emissive: '#3a9a20', emissiveIntensity: 0.9, roughness: 0.1, transparent: true, opacity: 0.85 }), pops = Array.from({ length: 6 }, (_, i) => { const o = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 8), m); o.position.set(Math.sin(i * 2.4) * (0.4 + i * 0.19), 0.02, Math.cos(i * 2.4) * (0.4 + i * 0.19)); g.add(o); return o; }); scene.add(g); return { g, pops }; },
  huby(scene) { const g = new THREE.Group(), caps = []; for (const [x, z, s] of [[0, 0, 1], [0.42, 0.2, 0.68], [-0.32, 0.32, 0.56], [0.1, -0.42, 0.6]]) { const k = new Kit(dummy, 7), q = new THREE.Group(); k.cyl('plaster', 0, 0, 0, 0.09, 0.07, 0.42, '#e0d0b8', 9); k.add('flag', new THREE.SphereGeometry(0.27, 16, 9, 0, TAU, 0, 1.7).scale(1, 0.85, 1), 0, 0.38, 0, 0, 0, 0, '#d8802a'); for (let i = 0; i < 6; i++) k.add('glow', new THREE.SphereGeometry(0.035, 7, 5), Math.sin(i * 1.7) * 0.17, 0.55 - (i % 2) * 0.04, Math.cos(i * 1.7) * 0.17, 0, 0, 0, '#ffe04a'); k.finish(q); q.position.set(x, 0, z); q.scale.setScalar(s); q.userData.s = s; g.add(q); caps.push(q); } scene.add(g); return { g, caps }; },
  klada(scene, map, t) { const g = new THREE.Group(), k = new Kit(map, 8), arm = new THREE.Group(), l = new Kit(dummy, 9); k.yaw = t.yaw; k.ox = t.x; k.oz = t.z; for (const s of [1, -1]) { k.cyl('wood', s * 3.2, -0.6, 0, 0.2, 0.15, 5.4, '#6a4c34', 9); k.solid(s * 3.2, 0, 0.3, 4.6); k.add('wood', new THREE.CylinderGeometry(0.08, 0.1, 2.4, 7), s * 2.5, 4.05, 0, 0, 0, s * 0.95, '#5a3e2a'); } k.add('wood', new THREE.CylinderGeometry(0.16, 0.16, 7.2, 10), 0, 4.65, 0, 0, 0, Math.PI / 2, '#7a5a3c'); k.finish(g); l.add('wood', new THREE.CylinderGeometry(0.36, 0.36, 1.9, 14), 0, -3.45, 0, Math.PI / 2, 0, 0, '#8a6442'); for (const s of [1, -1]) { l.add('plaster', new THREE.CylinderGeometry(0.3, 0.3, 0.02, 14), 0, -3.45, s * 0.955, Math.PI / 2, 0, 0, '#d8b888'); l.add('metal', new THREE.TorusGeometry(0.375, 0.035, 6, 20), 0, -3.45, s * 0.6, 0, 0, 0, '#5a5650'); for (let i = 0; i < 14; i++) l.add('metal', new THREE.TorusGeometry(0.07, 0.018, 5, 9), 0, -0.15 - i * 0.215, s * 0.6, 0, i % 2 ? Math.PI / 2 : 0, 0, '#77726a'); for (let i = 0; i < 8; i++) { const a = i * 0.785; l.add('metal', new THREE.ConeGeometry(0.05, 0.22, 5), Math.sin(a) * 0.45, -3.45 + Math.cos(a) * 0.45, s * 0.25, 0, 0, -a, '#b8bcc4'); } } l.finish(arm); arm.position.y = 4.65; g.add(arm); scene.add(g); return { g, arm }; },
  runa(scene) { const g = new THREE.Group(), mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uA: { value: 1 } }, vertexShader: 'varying vec2 vU; void main(){vU=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 vU; uniform float uT,uA; void main(){ float d=length(vU),a=atan(vU.y,vU.x); float r=smoothstep(.05,.0,abs(d-.92))+smoothstep(.04,.0,abs(d-.66)); float t=step(.72,d)*step(d,.87)*step(.45,fract((a+uT*.5)*2.546))*step(.3,fract(d*13.)); float s=smoothstep(.07,.0,abs(d*cos(mod(a-uT*.7,1.2566)-.6283)-.5))*step(d,.66); float g=(1.-d)*.3; gl_FragColor=vec4(vec3(.75,.38,1.)*(r+t+s+max(0.,g))*(.8+.2*sin(uT*3.)),uA*step(d,1.)); }' }), m = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 2.7).rotateX(-Math.PI / 2), mat); m.position.y = 0.06; g.add(m); scene.add(g); return { g, mat }; },
};

/** Fatamorgana: dom obohnaný pascami, štyria klony na metlách a kompas, ktorý sa dá použiť jediný raz. */
export class Witch {
  constructor(game) { this.g = game; this.traps = []; this.on = false; }
  get cfg() { return this.g.data.life.witch; }
  get def() { return this.g.data.zones.les.witch; }
  get calm() { return !!this.g.flags.kompas_dany; }
  get clones() { return this.g.combat.chars.filter((c) => c.group === 'klony' && c.active); }

  enter(id) { naraz(this.po(id)); }
  *po(id) {
    if (id !== 'les') return; const g = this.g, map = g.zoneMap; this.on = true; this.fight = false; this.pause = 0; this.coughT = 6; this.npc = g.npcs.find((n) => n.id === 'fatamorgana'); if (this.npc) this.greetable();
    for (const [kind, x, z, deg = 0] of this.def.traps) { const t = { kind, x, z, y: map.heightAt(x, z), yaw: deg * Math.PI / 180, t: 0, wait: 0, q: Math.random() * TAU }; Object.assign(t, MAKE[kind](g.scene, map, t)); t.g.position.set(x, t.y, z); t.g.rotation.y = kind === 'celuste' ? t.q : t.yaw; this.traps.push(t); yield; }
  }
  clear() { for (const t of this.traps) { this.g.scene.remove(t.g); t.g.traverse((o) => { o.geometry?.dispose(); if (o.material?.isShaderMaterial) o.material.dispose(); }); } this.traps = []; this.on = false; this.fight = false; this.npc = null; }
  say(l, now) { if (l) this.g.bus.emit('bark', { ...l, now }); }

  // ---- pasce ----------------------------------------------------------------
  /** Pasca hrdinu nikdy nezabije: vezme najviac toľko, aby mu ostal posledný bod zdravia. */
  hurt(part, from, force, stun = 0) {
    const g = this.g, h = g.hero; if (h.dodgeT > 0 || h.stat('invulnerable', 0) > 0) { g.fx.text(h, h.dodgeT > 0 ? 'Úskok' : 'Imunita', 'info'); return false; } if (h.shield > 0) { g.audio.play('clang'); return false; }
    const n = Math.min(Math.round(h.maxHp * part), Math.max(0, Math.floor(h.hp) - 1)); h.hp -= n; h.hitT = 0.3; g.fx.text(h, n, 'hurt'); g.audio.play('hurt'); g.fx.shake(0.3, h.pos); if (force) { V.set(h.pos.x - from.x, 0, h.pos.z - from.z); if (V.lengthSq() < 0.01) V.set(0, 0, 1); h.push(V.normalize().clone(), force); } if (stun) h.stunT = Math.max(h.stunT, stun); return true;
  }
  warn(kind) { const s = (this.g.life.pasce ??= {}); if (s[kind]) return; s[kind] = 1; this.say(this.cfg.traps[kind]); }
  stepTrap(t, dt) {
    const g = this.g, h = g.hero, d = Math.hypot(h.pos.x - t.x, h.pos.z - t.z), live = !this.calm && !h.hover && h.active; t.wait -= dt; t.t += dt; t.g.visible = d < 60;
    if (live && d < 6.5 && t.kind !== 'runa') this.warn(t.kind);
    if (t.kind === 'celuste') { const shut = this.calm || t.wait > 1; t.open = clamp((t.open ?? 1) + (shut ? -dt * 14 : dt * 1.4), 0, 1); t.a.rotation.x = -(1 - t.open) * 1.5; t.b.rotation.x = (1 - t.open) * 1.5; if (live && t.wait <= 0 && t.open === 1 && d < 0.72) { t.wait = 6; g.audio.play('clang', null, 0.9); this.hurt(0.1, t, 0, 1.1); } }
    else if (t.kind === 'sliz') { t.pops.forEach((o, i) => { const u = (t.t * 0.6 + i * 0.37 + t.q) % 1; o.scale.setScalar(Math.sin(u * Math.PI) * (0.6 + (i % 3) * 0.3) + 0.01); }); if (live && d < 1.75) { h.addBuff('sliz', { speed: 0.4 }, 0.3, '#5ad838'); if (t.wait <= 0) { t.wait = 0.9; g.audio.play('bubble', null, 0.6); g.fx.burst(h.pos.clone(), '#7dff5a', 6, { up: 2 }); } } }
    else if (t.kind === 'huby') { if (live && t.wait <= 0 && !t.fuse && d < 2) { t.fuse = 0.95; g.fx.telegraph(V.set(t.x, t.y, t.z).clone(), 2.7, 0.95, '#ffb02a'); g.audio.play('fuse', t, 0.8); } const grown = clamp(1 - (t.wait - 0.6) / 4, 0.05, 1); let k = t.wait > 0 ? grown : 1; if (t.fuse) { t.fuse -= dt; k = 1 + (0.95 - t.fuse) * 0.7 + Math.sin(t.t * 46) * 0.06; if (t.fuse <= 0) { t.fuse = 0; t.wait = 8; const p = new THREE.Vector3(t.x, t.y + 0.4, t.z); g.fx.explosion(p, 2.4, '#ffb02a'); g.fx.dust(p, 2, 20, '#c89a4a', { speed: 2 }); g.audio.play('boom', p, 0.7); if (d < 2.7) this.hurt(0.1, t, 11); } } t.caps.forEach((c) => c.scale.setScalar(c.userData.s * k)); }
    else if (t.kind === 'klada') { const w = this.calm ? 0.03 : 0.78; t.w = (t.w ?? w) + (w - (t.w ?? w)) * Math.min(1, dt); const a = Math.sin(t.t * 1.72 + t.q) * t.w; t.arm.rotation.z = a; const lx = Math.sin(a) * 3.45, s = Math.sin(t.yaw), c = Math.cos(t.yaw), X = h.pos.x - t.x, Z = h.pos.z - t.z, x = X * c - Z * s, z = X * s + Z * c; if (Math.abs(a) < 0.12 && t.side !== Math.sign(a) && d < 16) { t.side = Math.sign(a); g.audio.play('swing', t, 0.5, 0, 0.6); } if (live && t.wait <= 0 && Math.abs(z) < 1.25 && Math.abs(x - lx) < 0.85) { t.wait = 1.4; g.audio.play('smash', t, 0.7); const v = Math.sign(Math.cos(t.t * 1.72 + t.q)) || 1; this.hurt(0.13, { x: h.pos.x - v * c, z: h.pos.z + v * s }, 15); } }
    else { t.mat.uniforms.uT.value = t.t; t.mat.uniforms.uA.value = this.calm ? Math.max(0, t.mat.uniforms.uA.value - dt) : clamp(1 - t.wait * 0.5, 0.12, 1); if (live && t.wait <= 0 && d < 1.05) { t.wait = 5; this.fuk(); } }
  }
  /** Čarovný kruh: šup, a hrdina je späť na začiatku chodníka. */
  fuk() { const g = this.g, [x, z] = this.def.start; g.fx.vanish(g.hero.pos.clone(), '#c46aff'); g.party.forEach((c, i) => { c.pos.set(x + [0, 1.5, -1.5, 0.8][i], 0, z + [0, 1.2, 1.4, 0.8][i]); g.zoneMap.resolve(c.pos, c.radius); g.zoneMap.ground(c.pos); c.dash = null; }); g.snapCam = true; g.fx.vanish(g.hero.pos.clone(), '#c46aff'); g.audio.play('vanish'); this.warn('runa'); }

  // ---- boj a stretnutie -----------------------------------------------------
  start() {
    const g = this.g; this.fight = true; this.alone = false; g.checkpoint = g.hero.pos.clone(); g.spawnGroup('klony'); const [hx, hz] = this.def.house, top = new THREE.Vector3(hx, g.zoneMap.heightAt(hx, hz) + 9, hz); g.fx.fire(top, 1, 40, '#8aff4a', { up: 5, size: 1.4 }); g.audio.play('smiech', top);
    this.clones.forEach((c, i) => { c.liftK = 6 + i * 1.6; c.ai.awake = true; c.ai.wait = 1 + i * 0.5; g.fx.vanish(c.pos.clone().setY(c.pos.y + 4), '#c46aff'); }); g.dialogue.play('klony', () => g.hud.quest(), this.cfg.clones); g.hud.quest();
  }
  /** Porazený klon nepadne na zem, rozplynie sa v dyme. */
  sweep() { const g = this.g; for (const c of [...g.combat.chars]) if (c.id === 'klon' && !c.active) { const p = c.pos.clone().setY(c.pos.y + 1.4); g.fx.vanish(p, '#c46aff'); g.fx.dust(p, 1, 16, '#8a6ab0', { up: 2 }); g.audio.play('vanish', p, 0.8); g.combat.chars.splice(g.combat.chars.indexOf(c), 1); g.dropView(c); } }
  tick(dt) {
    if (!this.on) return; const g = this.g, h = g.hero, f = g.flags, [ax, az, ar] = this.def.arena, d = Math.hypot(h.pos.x - ax, h.pos.z - az); if (d < 60) for (const t of this.traps) this.stepTrap(t, dt); this.sweep();
    if (d < 32 && !this.calm && !g.life.blizko) { g.life.blizko = 1; this.say(this.cfg.near); }
    if (!f.klony_porazene) { if (!this.fight) { if (d < ar && h.active) this.start(); return; } const n = this.clones.length; if (n === 1 && !this.alone) { this.alone = true; this.say(this.cfg.left); } if (!n) { if (!this.pause) { this.pause = 1.9; this.say(this.cfg.calm, true); } else if ((this.pause -= dt) <= 0) this.appear(); } return; }
    this.npc ??= g.npcs.find((n) => n.id === 'fatamorgana'); const n = this.npc; if (!n) return; const near = dist2(n.pos, h.pos);
    if (n.path && Math.hypot(n.pos.x - n.path[0][0], n.pos.z - n.path[0][1]) < 0.35) { n.path = null; n.v = 0; g.zoneMap.add((n.col = { x: n.pos.x, z: n.pos.z, r: 0.45, h: 1.8 })); }
    if (!this.calm) { if (near < 5 && !n.path && !g.fighting) this.meet(); return; }
    if (n.cough > 0) { n.cough -= dt; if (n.cough <= 0) n.pose = 'lean'; } else if ((this.coughT -= dt) <= 0) { this.coughT = 22 + Math.random() * 28; if (near < 14) { n.cough = 1.2; n.pose = 'cough'; g.audio.play('kasel', n.pos, 0.9); } }
  }
  greetable() { this.npc.go = () => (this.calm ? this.g.talk(this.npc) : this.meet()); }
  appear() {
    const g = this.g, [hx, hz, yaw] = this.def.house, a = yaw * Math.PI / 180, lx = 1, lz = 3.4, x = hx + lx * Math.cos(a) + lz * Math.sin(a), z = hz - lx * Math.sin(a) + lz * Math.cos(a); g.raise('klony_porazene'); g.audio.play('creak', { x, z }); g.checkpoint = g.hero.pos.clone();
    const def = g.zone.def.npcs.find((n) => n.id === 'fatamorgana'); this.npc = g.addNpc({ ...def, path: [[def.pos[0], def.pos[1]]], speed: 1.25 }, { x, z }); this.npc.yaw = a; this.greetable(); g.audio.play('kasel', { x, z }); g.save();
  }
  /** Ospravedlnenie, kompas do ruky a koniec úlohy, aj keď sem hrdina trafil bez pytliaka. */
  meet() {
    const g = this.g, n = this.npc; if (g.dialogue.active) return; n.talking = true;
    g.dialogue.play('fatamorgana', () => { n.talking = false; g.raise('kompas_dany'); g.life.kompas = 1; const q = g.quests, s = g.data.quests.side.find((x) => x.id === 's_bosorka'); q.side[s.id] ??= { state: 'active', n: 0 }; q.finishSide(s); g.fx.rune(g.hero.pos.clone(), 1.6, '#ffd25e', 2, { spin: 2 }); g.fx.burst(g.hero.pos.clone().setY(g.hero.pos.y + 1.2), '#ffd25e', 40, { up: 6 }); g.audio.play('pickup'); g.hud.toast('Vo výbave, na jediné použitie', 'Kompas na truhlice'); g.save(); });
  }

  // ---- kompas ---------------------------------------------------------------
  get compass() { return this.g.life.kompas; }
  /** Najcennejšia zatvorená truhlica kraja, alebo nič. */
  best() { const g = this.g, l = g.bag.in(g.zone.id).filter((c) => !g.bag.opened(c)); return l.sort((a, b) => worth(b, g.bag) - worth(a, g.bag))[0] ?? null; }
  use() { const g = this.g, c = this.compass === 1 && this.best(); if (!c) return false; g.life.kompas = c.id; g.life.kompas_kraj = g.zone.id; g.tell('bark', { ...this.cfg.used }); g.audio.play('crystal'); g.save(); return true; }
  target() { const k = this.compass; if (!k || k === 1 || k === 'prach') return null; const c = this.g.bag.in(this.g.zone.id).find((x) => x.id === k); return c ? { x: c.x, z: c.z, h: 1.4, beam: 1 } : null; }
  opened(c) { const g = this.g; if (g.life.kompas !== c.id) return; g.life.kompas = 'prach'; g.fx.dust(g.hero.pos.clone().setY(g.hero.pos.y + 1), 0.4, 14, '#d8b060'); g.tell('bark', { ...this.cfg.dust }); }
}
