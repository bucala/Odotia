import { naraz } from '../world/kit.js';
import * as THREE from 'three';
import { Kit } from '../world/kit.js';
import { makeChest, makeVault } from '../world/vault.js';
import { dist2 } from '../core/math.js';

const dummy = { add() {} };
/** Meč zabudnutej prísahy, hrotom dolu, tak ako trčí z kameňa. */
function oathSword(scene) {
  const k = new Kit(dummy, 3), b = new THREE.CylinderGeometry(0.062, 0.05, 1.15, 4, 1).scale(1, 1, 0.24); k.add('metal', b, 0, 0.2, 0, 0, 0, 0, '#f4f0e0', { vary: 0 }); for (const s of [1, -1]) k.box('glow', 0, -0.3, s * 0.0125, 0.022, 1.02, 0.004, '#ffe9a0', 0, { vary: 0 });
  for (const s of [1, -1]) { k.add('metal', new THREE.CylinderGeometry(0.03, 0.045, 0.26, 10), s * 0.14, 0.82, 0, 0, 0, s * 1.35, '#e8c050'); k.add('metal', new THREE.SphereGeometry(0.048, 12, 10), s * 0.28, 0.855, 0, 0, 0, 0, '#e8c050'); }
  k.add('metal', new THREE.SphereGeometry(0.075, 14, 12), 0, 0.8, 0, 0, 0, 0, '#e8c050'); k.cyl('flag', 0, 0.85, 0, 0.028, 0.026, 0.26, '#5a1a20', 10); for (let i = 0; i < 6; i++) k.add('metal', new THREE.TorusGeometry(0.029, 0.006, 5, 14), 0, 0.88 + i * 0.04, 0, Math.PI / 2, 0, 0, '#c8963c'); k.add('metal', new THREE.SphereGeometry(0.058, 14, 12), 0, 1.15, 0, 0, 0, 0, '#e8c050'); for (const s of [1, -1]) k.add('glow', new THREE.OctahedronGeometry(0.04).scale(1, 1.3, 0.6), 0, 0.8, s * 0.075, 0, 0, 0, '#8fd8ff', { vary: 0 });
  return k.finish(scene);
}
function chicken(scene) {
  const k = new Kit(dummy, 4); k.box('wood', 0, 0, 0, 0.62, 0.68, 0.62, '#7a5434'); k.cyl('metal', 0, 0.68, 0, 0.2, 0.27, 0.035, '#c8ccd2', 20); const m = '#b8682a';
  k.add('flag', new THREE.SphereGeometry(0.13, 18, 14).scale(1, 0.78, 1.3), 0, 0.81, 0, 0, 0, 0, m); for (const s of [1, -1]) { k.add('flag', new THREE.SphereGeometry(0.06, 12, 10).scale(0.9, 0.9, 1.5), s * 0.1, 0.82, 0.12, -0.5, s * 0.25, 0, '#a85820'); k.cyl('plaster', s * 0.115, 0.86, 0.21, 0.014, 0.014, 0.08, '#f0e6d0', 6); k.add('flag', new THREE.SphereGeometry(0.045, 10, 8).scale(0.6, 0.7, 1.4), s * 0.13, 0.83, -0.05, 0, s * 0.4, 0, m); } for (let i = 0; i < 7; i++) k.add('flag', new THREE.ConeGeometry(0.035, 0.1, 4), Math.sin(i * 0.9) * 0.2, 0.73, Math.cos(i * 0.9) * 0.2, Math.cos(i * 0.9) * 1.3, 0, -Math.sin(i * 0.9) * 1.3, '#4a8a3a');
  return k.finish(scene);
}
function grave(scene) {
  const k = new Kit(dummy, 8), s = new THREE.Shape(); s.moveTo(-0.45, 0); s.lineTo(0.45, 0); s.lineTo(0.42, 0.85); s.absarc(0, 0.85, 0.42, 0, Math.PI); s.closePath(); k.add('stone', new THREE.ExtrudeGeometry(s, { depth: 0.18, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }), 0, -0.05, 0, -0.08, 0, 0.05, '#b4b4ac'); k.box('metal', 0.02, 0.55, 0.22, 0.07, 0.5, 0.03, '#8a8a88'); k.box('metal', 0.02, 0.85, 0.22, 0.32, 0.07, 0.03, '#8a8a88'); for (let i = 0; i < 12; i++) k.rock(Math.sin(i * 0.52) * 0.62, 0, 0.75 + Math.cos(i * 0.52) * 0.85, 0.12, { solid: false, color: '#9a9a90' }); for (let i = 0; i < 5; i++) k.add('glow', new THREE.IcosahedronGeometry(0.035, 1), -0.25 + i * 0.12, 0.22 + (i % 2) * 0.08, 0.5, 0, 0, 0, '#d8c8ff'); return k.finish(scene);
}

/** Truhlice, zamknuté komory a všetko, čo hra hráčovi neprezradí. */
export class Treasure {
  constructor(game) { this.g = game; this.chests = []; this.vaults = []; this.things = []; this.whisper = { i: 0, t: 1.5 }; this.clap = []; this.cfg = game.data.secrets; }
  get bag() { return this.g.bag; }

  enter(id) { naraz(this.po(id)); }
  *po(id) {
    const g = this.g, map = g.zoneMap, S = this.cfg; if (!this.bag) return;
    for (const c of this.bag.in(id)) { const o = { chest: null, vault: null }; if (c.locked) { const v = (o.vault = makeVault(c, map, g.scene, g.zone.lights, id)); this.mow(c); if (this.bag.unlocked(c)) v.open(true); this.vaults.push(v); } o.chest = makeChest(c, map, g.scene, { floor: c.locked ? 0.04 : 0 }); if (this.bag.opened(c)) o.chest.open(true); this.chests.push(o); yield; }
    const put = (make, [x, z, yaw = 0], r, extra) => { const o = make(g.scene); o.position.set(x, map.heightAt(x, z), z); o.rotation.y = yaw * Math.PI / 180; if (r) map.add({ x, z, r, h: 1 }); const t = { x, z, group: o, ...extra }; this.things.push(t); return t; };
    if (S.chicken.zone === id) { const t = put(chicken, S.chicken.pos, 0.4, { label: 'Zjesť pečené kura' }); t.go = () => { t.used = true; t.group.children.forEach((m) => { m.visible = false; }); const h = g.hero; h.hp = h.maxHp; h.mana = h.maxMana; g.fx.healing(h.pos.clone(), '#8affa0'); g.audio.play('bite', null, 0.7); g.bus.emit('egg:chicken', {}); g.hud.toast('Zdravie a sila sú späť', 'Najlepšie kura v kráľovstve'); }; }
    if (S.grave.zone === id) { const t = put(grave, S.grave.pos, 0.6, { label: 'Prečítať náhrobok' }); t.go = () => { g.hud.toast('Nápis na kameni', S.grave.text); }; }
    if (id === 'komnata' && !this.bag.done.mec) { const t = put(oathSword, [0, -9.5], 0, { label: 'Vytiahnuť meč z kameňa', reach: 2.4 }); t.group.position.y = 1.28; t.sword = true; t.go = () => this.pull(t); }
  }
  /** Vykosí trávu, ktorá by prerastala podlahou komory. */
  mow(c) { const m = new THREE.Matrix4(), z = this.g.zone; for (const root of [z.kit.group, ...z.meshes]) root.traverse((o) => { if (!o.userData.grass) return; let n = 0; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); if (Math.hypot(m.elements[12] - c.x, m.elements[14] - c.z) < 2.9) { m.makeScale(0, 0, 0); o.setMatrixAt(i, m); n++; } } if (n) o.instanceMatrix.needsUpdate = true; }); }
  clear() { for (const o of this.chests) o.chest.remove(); for (const v of this.vaults) v.remove(); for (const t of this.things) { this.g.scene.remove(t.group); t.group.traverse((o) => o.geometry?.dispose()); } this.chests = []; this.vaults = []; this.things = []; this.hush(); }
  hush() { this.g.hud?.whisper(null); this.g.audio.unwhisper(); this.whisper.t = 1; this.whisper.on = false; }

  /** Čo má hrdina na dosah. `t(vzdialenosť, ponuka)` je z Game.nearest. */
  near(t) {
    const g = this.g, h = g.hero.pos;
    for (const v of this.vaults) if (v.shut) t(Math.hypot(h.x - v.at[0], h.z - v.at[1]), { label: `Odomknúť šperhákom (${this.bag.picks})`, go: () => this.pick(v) });
    for (const o of this.chests) if (!this.bag.opened(o.chest.c) && this.bag.unlocked(o.chest.c)) t(dist2(h, o.chest) - 0.4, { label: 'Otvoriť truhlicu', go: () => this.loot(o) });
    for (const q of this.things) if (!q.used && dist2(h, q) < (q.reach ?? 2.2)) t(dist2(h, q), { label: q.label, go: q.go });
    const L = this.cfg.lake; if (g.zone.id === L.zone && !this.bag.done.jazero && this.bag.coins >= L.price) { const d = Math.hypot(h.x - L.pos[0], h.z - L.pos[1]) - L.r; if (d < 2) t(2.6 + d * 0.1, { label: `Hodiť mincu do jazera (${this.bag.done.mince ?? 0}/${L.need})`, go: () => this.toss() }); }
  }
  pick(v) { if (!this.bag.picks) { this.g.bus.emit('pick:none', {}); this.g.audio.play('clang', null, 0.4); return; } this.g.openLock(v); }
  unlocked(v) { if (v.onOpen) { v.onOpen(); return; } this.bag.unlock(v.c); v.open(); this.g.audio.play('gate', v, 0.6); this.g.fx.burst(new THREE.Vector3(v.x, this.g.zoneMap.heightAt(v.x, v.z) + 1.2, v.z), '#ffd98a', 26, { up: 4 }); this.g.save(); }
  loot(o) {
    const g = this.g, c = this.bag.open(o.chest.c); if (!c) return; o.chest.open(); g.audio.play('truhla', null, 0.9); const p = new THREE.Vector3(o.chest.x, o.chest.y + 0.8, o.chest.z); g.fx.burst(p, '#ffd25e', c.locked ? 70 : 34, { up: 7, life: 1.1 }); if (c.locked) g.fx.pillar(p.clone().setY(o.chest.y), 0.7, '#ffe0a0', 1.6, 8);
    g.bus.emit('chest:opened', { chest: c }); g.save(); g.foundLoot(c);
  }
  toss() {
    const g = this.g, L = this.cfg.lake, d = this.bag.done, h = g.hero.pos, a = Math.atan2(L.pos[0] - h.x, L.pos[1] - h.z), p = new THREE.Vector3(h.x + Math.sin(a) * 4, g.zoneMap.heightAt(h.x, h.z), h.z + Math.cos(a) * 4); this.bag.coins -= L.price; d.mince = (d.mince ?? 0) + 1; g.audio.play('bubble', p); g.fx.ring(p, 2.4, '#a8e4ff', 1); g.fx.burst(p, '#bfeaff', 18, { up: 5 });
    if (d.mince < L.need) return g.save(); d.jazero = true; g.fx.pillar(p, 1.4, '#8fd8ff', 2.4, 14); g.bus.emit('bark', { ...L.line, now: true }); const want = this.bag.all.filter((id) => !this.bag.items.includes(id) && this.bag.get(id).tier === 1), item = want[Math.floor(Math.random() * want.length)] ?? null; const gift = { item, coins: item ? 9 : 40, picks: 1 }; this.bag.coins += gift.coins; this.bag.picks++; if (item) this.bag.add(item); g.save(); this.later = [2.6, () => g.foundLoot(gift, 'Dar Zakliateho jazera')];
  }
  pull(t) { const g = this.g; t.used = true; t.rise = 0; g.input.setEnabled(false); g.audio.play('chain', null, 0.7); g.audio.play('quake', null, 0.6); g.fx.shake(0.3, g.hero.pos); g.fx.rune(new THREE.Vector3(0, 0.3, -9.5), 3, '#ffd98a', 3, { spin: 2 }); }
  /** Tri obrany po sebe pri zadnej stene hrobky otvoria komnatu. */
  guard() { const g = this.g, w = this.cfg.wall; if (g.zone.id !== w.zone || g.flags[w.flag] || Math.hypot(g.hero.pos.x - w.pos[0], g.hero.pos.z - w.pos[1]) > w.r) return; const now = g.time; this.clap = [...this.clap.filter((t) => now - t < w.window), now]; const p = new THREE.Vector3(w.pos[0], g.zoneMap.heightAt(...w.pos), w.pos[1]); g.fx.rune(p, 1.2 + this.clap.length * 0.7, '#8fd0ff', 3, { spin: 1.5 }); g.audio.play('low', p); if (this.clap.length < w.count) return; g.flags[w.flag] = true; g.fx.pillar(p, 2, '#9fd8ff', 2.4, 10); g.fx.smash(p, 3, '#8fd0ff'); g.audio.play('gate', p); g.audio.play('crown', p); g.fx.shake(0.5, p); g.hud.toast('Stena sa pohla', 'Tajná komnata'); g.save(); }

  tick(dt) {
    const g = this.g, h = g.hero.pos; for (const v of this.vaults) { v.update(dt, h); if (v.shut && !v.seen && dist2(h, v) < 5) { v.seen = true; g.bus.emit('lock:near', {}); } } for (const o of this.chests) o.chest.update(dt);
    if (this.later && (this.later[0] -= dt) <= 0) { const f = this.later[1]; this.later = null; f(); }
    for (const t of this.things) if (t.sword) {
      if (t.rise === undefined) { t.group.rotation.y = 0; if (Math.random() < dt * 5) g.fx.particle(t.x + (Math.random() - 0.5) * 0.8, 0.9 + Math.random(), t.z + (Math.random() - 0.5) * 0.8, 0, 0.5, 0, '#ffe6a0', 0.06, 1.6, 0.05); } else if (t.rise < 2.6) { t.rise += dt; const q = Math.min(1, t.rise / 1.8); t.group.position.y = 1.28 + q * q * 1.6; t.group.rotation.y = q * q * 6.28; g.fx.particle(t.x, t.group.position.y - 0.3, t.z, (Math.random() - 0.5) * 3, 1, (Math.random() - 0.5) * 3, '#ffe9b0', 0.09, 0.8, 0.02);
        if (t.rise >= 2.6) { t.group.visible = false; const id = this.bag.all.find((x) => x.endsWith('_prisaha')); this.bag.done.mec = true; this.bag.add(id); g.input.setEnabled(true); g.equip(id); g.fx.supernova(h.clone(), 6, '#ffe6a0', 'light'); g.audio.play('levelup'); g.audio.play('nova'); g.bus.emit('sword:taken', {}); g.hud.toast('Najsilnejšia zbraň v hre', this.bag.get(id).name); g.save(); } }
    }
    this.well(dt);
  }
  /** Studňa odrieka modlitbu dookola, kým je hrdina blízko a nikto iný nehovorí. */
  well(dt) {
    const g = this.g, w = this.cfg.well, s = this.whisper; if (g.zone.id !== w.zone) return; const d = Math.hypot(g.hero.pos.x - w.pos[0], g.hero.pos.z - w.pos[1]), busy = d > w.r || g.fighting || g.dialogue.active || g.hud.speaking;
    if (busy) { if (s.on) this.hush(); return; } if (!s.on) { s.on = true; s.t = 0.4; g.audio.play('drip', { x: w.pos[0], z: w.pos[1] }); if (!s.met) { s.met = true; g.bus.emit('well:near', {}); return; } }
    const v = 1 - Math.max(0, d - 2.5) / (w.r - 2.5); g.audio.whisperAt(0.25 + v * 0.75); g.hud.whisperAt(0.35 + v * 0.65); if ((s.t -= dt) > 0) return;
    if (s.i >= w.lines.length) { s.i = 0; s.t = w.loop; g.hud.whisper(null); return; } const l = w.lines[s.i++], dur = g.audio.whisper(l.who, l.text) || 1.4 + l.text.length * 0.07; g.hud.whisper(l.text); s.t = dur + w.pause;
  }
}
