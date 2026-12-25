import * as THREE from 'three';
import { angDiff, dist2, yawTo } from '../core/math.js';
import { reached } from '../data/index.js';
import { makeRig } from '../render/models.js';
import { animateHuman } from '../render/anim.js';

const OTHER = { xavier: 'dzafar', dzafar: 'xavier' }, ZONE = 'mesto', DONE = 5;
/**
 * Kradoš: dvaja kupci sa obviňujú navzájom, stopy ukážu na niekoho tretieho a v noci sa vráti zlodej.
 * k: 1 jeden obvinil druhého · 2 hľadajú sa stopy · 3 čaká sa na noc · 4 tovar treba vrátiť · 5 hotovo.
 * Samotná noc sa neukladá, po návrate do mesta sa začína znova pri studni.
 */
export class Thief {
  constructor(game) { this.g = game; this.marks = []; this.night = false; }
  get cfg() { return this.g.data.life.kradez; }
  get s() { return this.g.life.kradez ?? { k: 0 }; }
  get here() { return this.g.zone?.id === ZONE; }
  get open() { return this.s.k < DONE && reached(this.g.quests.step, this.cfg.after); }
  /** Počas vyšetrovania stoja obaja kupci v meste na svojich miestach. */
  get holds() { return this.here && this.open; }

  gather(id) { if (id !== ZONE || !this.open) return; for (const w of Object.keys(OTHER)) { const t = this.g.traders.s(w); t.i = 0; t.left = false; } }
  enter(id) { this.clear(); if (id === ZONE) this.lay(); }
  lay() {
    const g = this.g, s = this.s; if (s.k !== 2) return; for (const c of this.cfg.stopy) { if (s[c.id]) continue; const o = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.035, 8, 36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff5a78', transparent: true, opacity: 0.85 })); o.position.set(c.pos[0], g.zoneMap.heightAt(...c.pos) + 0.07, c.pos[1]); g.scene.add(o); this.marks.push({ c, o, x: c.pos[0], z: c.pos[1] }); }
  }
  unlay(m) { this.g.scene.remove(m.o); m.o.geometry.dispose(); m.o.material.dispose(); this.marks = this.marks.filter((x) => x !== m); }
  clear() { for (const m of [...this.marks]) this.unlay(m); this.drop(); this.night = this.run = false; this.foe = null; this.after = 0; }
  drop() { if (this.rig) { this.g.scene.remove(this.rig.group); this.rig.dispose(); } this.rig = null; }
  set(k, more) { this.g.life.kradez = { ...this.s, ...more, k }; this.g.hud.quest(); this.g.save(); }
  say(l, now) { this.g.bus.emit('bark', { ...l, now }); }

  // ---- kupci ----------------------------------------------------------------
  offers(id) { const { k, prvy } = this.s; return !!OTHER[id] && this.holds && !this.night && (k === 0 || (k === 1 && prvy !== id) || k === 4); }
  /** Rozhovor s kupcom počas vyšetrovania. Vráti true, keď ho prebrala táto úloha. Kto sa pýta druhý raz, môže aj nakupovať. */
  talk(id, npc) {
    if (!this.holds) return false; const g = this.g, C = this.cfg, { k, prvy } = this.s, play = (l, fn) => { npc.talking = true; g.dialogue.play(`kradez_${id}`, () => { npc.talking = false; fn?.(); }, l.map((x) => ({ ...x }))); };
    if (this.night) return true;
    if (k === 0) play(C.obvini[id], () => { this.set(1, { prvy: id }); g.hud.toast('Vedľajšia úloha', C.title); }); else if (k === 1 && prvy !== id) play(C.odveta[id], () => { this.set(2); this.lay(); }); else if (k === 4) play(C.vratenie, () => this.reward()); else if (this.heard === id) return false; else { this.heard = id; play([C.caka[id]]); } return true;
  }
  reward() { const g = this.g, r = this.cfg.reward; this.set(DONE); g.bag.coins += r.coins; g.coins(r.coins, g.hero); g.prog.points += r.points; g.gainXp(r.xp); g.audio.play('quest'); g.hud.toast('Splnené, bod vylepšenia je tvoj', this.cfg.title); for (const T of g.traders.here) { T.visited = true; g.traders.s(T.id).left = true; } g.save(); }

  // ---- stopy a noc ----------------------------------------------------------
  near(t) {
    if (!this.holds) return; const g = this.g, h = g.hero.pos, { k } = this.s, [x, z] = this.cfg.studna; for (const m of this.marks) t(dist2(h, m) - 0.4, { label: 'Preskúmať stopu', go: () => this.look(m) });
    if (k === 3 && !this.night) t(Math.hypot(h.x - x, h.z - z) - 1.6, { label: 'Počkať na noc', go: () => this.dusk() });
  }
  look(m) {
    const g = this.g, C = this.cfg; g.audio.play('page'); g.fx.burst(new THREE.Vector3(m.x, m.o.position.y + 0.4, m.z), '#ff8aa0', 18, { up: 3 }); this.unlay(m); this.set(2, { [m.c.id]: 1 });
    g.dialogue.play('stopa', () => { if (!this.marks.length) g.dialogue.play('kradez_zistenie', () => this.set(3), C.zistenie); }, m.c.say);
  }
  dusk() {
    const g = this.g, C = this.cfg; if (g.moving) return; if (g.combat.chars.some((c) => c.team === 'enemy' && c.active)) return this.say(C.boj, true); g.moving = true; g.input.setEnabled(false);
    return g.fade(() => { g.moving = false; g.input.setEnabled(true); this.moon(); }, 'Noc nad mestom');
  }
  moon() {
    const g = this.g, C = this.cfg, [x, z, yaw] = C.ukryt; this.night = true; g.setMood('night'); for (const n of [...g.npcs]) if (!n.home && !OTHER[n.id]) g.dropNpc(n); for (const T of g.traders.here) { T.npc.silent = true; T.npc.pose = 'sleep'; T.npc.nap = 0.42; }
    g.party.forEach((c, i) => { c.pos.set(x + [0, 1.4, -1.4, 0.7][i], 0, z + [0, 1.2, 1.3, 0.8][i]); g.zoneMap.resolve(c.pos, c.radius); g.zoneMap.ground(c.pos); c.yaw = c.vy = yaw * Math.PI / 180; c.move.set(0, 0, 0); }); g.camYaw = yaw * Math.PI / 180; g.snapCam = true; g.checkpoint = g.hero.pos.clone();
    const r = (this.rig = makeRig('upir')), [sx, sz] = C.trasa[0]; g.scene.add(r.group); this.pos = new THREE.Vector3(sx, 0, sz); g.zoneMap.ground(this.pos); this.yaw = C.trasa[0][2] * Math.PI / 180; Object.assign(this, { run: false, leg: 1, v: 0, t: 0, talkT: 7, line: 0, body: { id: 'zlodej', name: 'Zlodej v maske', pos: this.pos, scale: 1, def: { model: 'upir' }, stat: () => 0, stunT: 0, dodgeT: 0, hitT: 0, active: true, anim: null, uid: -9, yaw: this.yaw } }); this.say(C.noc, true); g.audio.play('owl', this.pos, 1); g.hud.quest();
  }
  dawn() { const g = this.g; this.night = false; g.setMood(g.zone.def.environment); g.addNpcs(); for (const T of g.traders.here) { T.npc.silent = false; T.npc.pose = null; } g.hud.quest(); }

  // ---- naháňačka ------------------------------------------------------------
  tick(dt) {
    if (!this.here) return; const g = this.g, h = g.hero, C = this.cfg; for (const m of this.marks) { m.o.scale.setScalar(1 + Math.sin(g.time * 4) * 0.12); } if (!this.night) return;
    if (this.after > 0) { if ((this.after -= dt) <= 0) this.beaten(); return; } if (this.foe) { if (!this.foe.active) { this.after = 1.6; for (const c of g.combat.chars) if (c.team === 'enemy' && c.active) { c.hp = 0; c.dead = true; g.fx.vanish(c.pos.clone(), '#8a4aff'); } } return; } if (!this.rig) return;
    const p = this.pos, d = dist2(p, h.pos); if (!this.run) { this.v = 0; if (d < 8.5) { this.run = true; this.v = 6.5; this.yaw = Math.atan2(C.trasa[1][0] - p.x, C.trasa[1][1] - p.z); this.say(C.zbadal, true); g.audio.play('horn', null, 0.5); g.hud.quest(); } return; }
    this.t += dt; if ((this.talkT -= dt) <= 0) { this.talkT = 8; this.say(this.t > 24 && this.line++ % 3 === 0 ? C.pichanie : C.utek[this.line++ % C.utek.length], true); }
    const [x, z] = C.trasa[this.leg], to = { x, z }, want = d > 24 ? 2.6 : Math.max(4.2, 6.7 - this.t * 0.075); if (dist2(p, to) < 1.1) this.leg = this.leg + 1 >= C.trasa.length ? 1 : this.leg + 1;
    this.v += (want - this.v) * Math.min(1, dt * 4); this.yaw += angDiff(this.yaw, yawTo(p, to)) * (1 - Math.exp(-7 * dt)); p.x += Math.sin(this.yaw) * this.v * dt; p.z += Math.cos(this.yaw) * this.v * dt; g.zoneMap.resolve(p, 0.4); g.zoneMap.ground(p); if ((this.step = (this.step ?? 0) + this.v * dt) > 1.9) { this.step = 0; g.audio.play('step_kamen', p, 0.7); }
    if (d < 1.75) this.caught();
  }
  caught() {
    const g = this.g, C = this.cfg, h = g.hero; this.run = false; this.v = 0; h.yaw = yawTo(h.pos, this.pos); this.yaw = yawTo(this.pos, h.pos); g.audio.play('kick', this.pos); g.fx.dust(this.pos.clone(), 1.4, 18); const rig = this.rig, end = () => this.fight();
    g.dialogue.play('kradez_dolapenie', () => { rig.mask(false); g.audio.play('swing', this.pos); g.fx.burst(this.pos.clone().setY(this.pos.y + 1.6), '#ff2a50', 34, { up: 4 }); g.dialogue.play('kradez_upir', end, C.odhalenie); }, C.dolapenie);
  }
  fight() { const g = this.g; this.drop(); const e = (this.foe = g.spawnEnemy('upir', this.pos.x, this.pos.z, 'kradez')); e.view.mask(false); e.yaw = e.vy = this.yaw; e.ai.awake = true; g.checkpoint = g.hero.pos.clone(); g.bus.emit('boss:engaged', { char: e }); g.hud.quest(); }
  /** Porazený upír vráti tovar, rozplynie sa a nad mestom sa rozvidnie. */
  beaten() {
    const g = this.g, C = this.cfg, p = this.foe.pos.clone(); g.dialogue.play('kradez_koniec', () => { g.fx.vanish(p, '#ff3a5a'); g.audio.play('flutter', p, 1); for (const c of [...g.combat.chars]) if (c.team === 'enemy') { g.combat.chars.splice(g.combat.chars.indexOf(c), 1); g.dropView(c); } this.set(4); g.moving = true; g.fade(() => { g.moving = false; this.foe = null; this.dawn(); }, 'Svitá'); }, C.koniec);
  }
  view(dt) {
    const r = this.rig; if (!r) return; const g = this.g; r.group.position.copy(this.pos); r.group.rotation.y = this.yaw; const o = { speed: g.dialogue.active ? 0 : this.v, idle: 0, guard: false, pose: !this.run && !g.dialogue.active ? 'stir' : undefined }; o.talk = g.dialogue.active && ['zlodej', 'upir'].includes(g.speaker) && g.time < g.talkEnd; if (r.group.visible) animateHuman(r, this.body, dt, o);
  }

  // ---- ukazovateľ -----------------------------------------------------------
  /** V noci vedie lúč vždy, cez deň iba vtedy, keď hlavná úloha čaká v inom kraji. */
  target() {
    const g = this.g, { k, prvy } = this.s; if (!this.holds || !k) return null; if (this.night) return this.foe || !this.pos ? null : { x: this.pos.x, z: this.pos.z, h: 2.4, beam: 1 }; if (g.quests.here) return null; const at = (id) => { const T = g.traders.here.find((q) => q.id === id); return T && { x: T.npc.pos.x, z: T.npc.pos.z, h: 2.5, beam: 1 }; };
    if (k === 1) return at(OTHER[prvy]); if (k === 4) return at('xavier'); if (k === 3) return { x: this.cfg.studna[0], z: this.cfg.studna[1], h: 3, beam: 1 }; const m = [...this.marks].sort((a, b) => dist2(g.hero.pos, a) - dist2(g.hero.pos, b))[0]; return m && { x: m.x, z: m.z, h: 1.6, beam: 1 };
  }
  /** Riadok do panela úloh. */
  get text() { const { k, prvy } = this.s, U = this.cfg.ulohy; if (!this.holds || !k) return null; return this.night ? (this.foe ? U.boj : this.run ? U.chyt : U.noc) : k === 1 ? U[prvy] : k === 2 ? `${U.stopy} ${3 - this.marks.length}/3` : k === 3 ? U.cakaj : U.vrat; }
}
