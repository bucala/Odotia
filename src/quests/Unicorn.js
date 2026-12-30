import * as THREE from 'three';
import { angDiff, dist2, yawTo } from '../core/math.js';
import { makeRig } from '../render/models.js';
import { animateBeast } from '../render/anim.js';
import { dostupneKroky, miestoVPrirode } from '../world/volne.js';

const STILL = { scale: 1, stat: () => 0, stunT: 0, dodgeT: 0, hitT: 0, active: true, anim: null };
/** Jednorožec z Čarovného lesa. V lese sa ukáže kdekoľvek, inde iba tam, kde je dosť stromov. Stretnúť ho je vzácne, za pohladenie daruje roh a škriatkovia ho radi odkúpia. */
export class Unicorn {
  constructor(game) { this.g = game; this.on = false; }
  get cfg() { return this.g.data.life.jednorozec; }
  get horn() { return this.g.life.roh === 1; }
  get fusal() { return this.g.quests.side.s_fusal?.state; }

  /** Losuje sa pri vstupe, miesto sa vyberie v prvom kroku, keď už stoja aj brány a nepriatelia. */
  enter(id) { this.ma = !this.cfg.mimo.includes(id) && Math.random() < this.cfg.chance; if (this.ma && this.g.renderer) makeRig('jednorozec').dispose(); } // model sa vyrobí už pri načítaní, prvý raz trvá aj pol sekundy
  get vLese() { return this.g.zone.id === this.cfg.zone; }
  miesto(body) { const g = this.g, d = g.zone.def; return miestoVPrirode({ body, id: g.zone.id, zona: g.zone, map: g.zoneMap, hrdina: g.hero.pos, les: this.vLese, brany: [...d.portals, ...(d.barriers ?? []), ...(d.doors ?? [])].map((p) => p.pos), ludia: [...g.npcs, ...g.combat.chars.filter((c) => c.team === 'enemy')].map((n) => [n.pos.x, n.pos.z]), domy: d.homes ?? [] }); }
  /** Kam sa dá dôjsť, sa v kraji hľadá po kúskoch, najviac štyri milisekundy na snímku. */
  hladaj() { this.krok ??= dostupneKroky(this.g.zoneMap, this.g.hero.pos.clone()); const t0 = performance.now(); let k; do k = this.krok.next(); while (!k.done && performance.now() - t0 < 4); if (!k.done) return; this.krok = null; this.ma = false; const p = this.miesto(k.value); if (p) this.spawn(p); }
  spawn(at) {
    const g = this.g, m = g.zoneMap, kde = at ?? (g.fighting ? null : this.miesto()); if (!kde) return; const [x, z] = kde; this.clear(); this.rig = makeRig('jednorozec'); g.scene.add(this.rig.group); this.pos = new THREE.Vector3(x, 0, z); m.resolve(this.pos, 0.8); m.ground(this.pos); this.yaw = Math.random() * 6.28; Object.assign(this, { on: true, seen: false, gone: 0, wait: 0, v: 0, happy: 0, time: 0, look: 0, dust: 0 }); this.body = { id: 'jednorozec', pos: this.pos };
  }
  clear() { if (this.rig) { this.g.scene.remove(this.rig.group); this.rig.dispose(); } this.rig = null; this.on = this.ma = false; this.krok = null; this.beggar = null; }
  say(l, now) { this.g.bus.emit('bark', { ...l, now }); }

  near(t) { const g = this.g; if (!this.on || this.gone || this.wait || g.fighting || g.hero.form) return; const d = dist2(this.pos, g.hero.pos) - 0.7; if (d < 2.6) t(d * 0.5, { at: this.body, label: 'Pohladkať jednorožca', go: () => this.pet() }); }
  pet() {
    const g = this.g, h = g.hero; h.yaw = h.vy = yawTo(h.pos, this.pos); h.poseT2 = 2.6; h.pose2 = 'pet'; this.happy = 3; this.wait = 2.2; g.audio.play('crystal', this.pos, 0.9); for (let i = 0; i < 9; i++) g.romance.add({ pos: this.pos }, null, i * 0.16); g.fx.burst(this.pos.clone().setY(this.pos.y + 1.6), '#f0b8ff', 30, { up: 4 });
  }
  /** Po pohladení: roh do vrecka, a ak rodina škriatkov ešte trpí, pribehne Fusal. */
  give() {
    const g = this.g, C = this.cfg, p = this.pos.clone().setY(this.pos.y + 2); this.gone = 7; if (this.horn) return this.say(C.dost, true);
    for (const m of this.rig.parts.horn) m.visible = false; g.life.roh = 1; g.fx.burst(p, '#ffe9b0', 46, { up: 6 }); g.fx.rune(g.hero.pos.clone(), 1.4, '#ffd0f0', 2, { spin: 2 }); g.audio.play('pickup'); g.hud.toast('Škriatkovia zaň dajú sto mincí', 'Roh jednorožca'); this.say(C.dar, true); if (!this.fusal && this.vLese) this.call = 3.5; else if (this.fusal === 'done') this.say(C.rada); g.save();
  }

  // ---- Fusal ----------------------------------------------------------------
  beg() { const g = this.g, d = g.npcDef('fusal'), h = g.hero, a = this.yaw + Math.PI, q = new THREE.Vector3(h.pos.x + Math.sin(a) * 14, 0, h.pos.z + Math.cos(a) * 14); g.zoneMap.resolve(q, 0.4); const n = (this.beggar = g.addNpc({ ...d, path: [[h.pos.x, h.pos.z]], speed: 5 }, q)); n.go = () => this.plead(); this.say(this.cfg.bezi); }
  plead() { const g = this.g, n = this.beggar; if (!n || n.asked) return; n.asked = n.talking = true; g.dialogue.play('fusal_les', () => { n.talking = false; const q = g.data.quests.side.find((s) => s.id === 's_fusal'); if (!g.quests.side.s_fusal) g.quests.startSide(q); n.path = [[n.pos.x + (n.pos.x - g.hero.pos.x) * 12, n.pos.z + (n.pos.z - g.hero.pos.z) * 12]]; n.leg = 0; n.rest = 0; n.home = 'les'; n.away = 5; g.save(); }, this.cfg.prosba); }

  // ---- predaj ---------------------------------------------------------------
  /** Škriatok zo zachránenej rodiny odkúpi roh. Vráti true, keď rozhovor prebral on. */
  offer(n) {
    const g = this.g, l = this.cfg.kupa[n.id]; if (!l || !this.horn || g.zone.id === 'svadba' || this.fusal !== 'done') return false; n.talking = true;
    g.dialogue.play('roh', () => { n.talking = false; g.save(); }, [{ who: n.id, text: l, choices: [{ text: `Predať roh (${this.cfg.price} mincí)`, actions: [{ do: 'roh' }], next: [{ who: n.id, text: this.cfg.dakujem[n.id] }] }, { text: 'Roh si nechám' }] }]); return true;
  }
  sell() { const g = this.g; if (!this.horn) return; g.life.roh = 0; g.bag.coins += this.cfg.price; g.coins(this.cfg.price, g.hero); g.hud.toast(`${this.cfg.price} mincí`, 'Roh predaný'); }

  tick(dt) {
    const g = this.g, h = g.hero; if (this.ma && !g.fighting) this.hladaj(); if (this.call > 0 && g.zone.id === this.cfg.zone) { if (!g.fighting && (this.call -= dt) <= 0) this.beg(); }
    const n = this.beggar; if (n) { g.zoneMap.resolve(n.pos, 0.3); g.zoneMap.ground(n.pos); if (!n.asked) { n.path[0] = [h.pos.x, h.pos.z]; if (dist2(n.pos, h.pos) < 2.6 && !g.fighting) this.plead(); } else if ((n.away -= dt) <= 0) { g.fx.dust(n.pos.clone(), 1, 14); g.dropNpc(n); this.beggar = null; } }
    if (!this.on) return; const p = this.pos, d = dist2(p, h.pos); this.time += dt; this.happy = Math.max(0, this.happy - dt); if (d < 24 && !this.seen) { this.seen = true; this.say(this.cfg.vidim); g.audio.play('crystal', p, 0.6); }
    if ((this.dust -= dt) <= 0 && d < 45) { this.dust = 0.35; g.fx.burst(p.clone().setY(p.y + 0.6 + Math.random() * 1.4), '#ffd8f8', 2, { up: 1 }); }
    if (this.wait > 0 && (this.wait -= dt) <= 0) { this.wait = 0; this.give(); return; }
    if (this.gone) { if ((this.gone -= dt) < 4.5) { this.v += (7 - this.v) * Math.min(1, dt * 2); this.yaw += angDiff(this.yaw, yawTo(h.pos, p)) * Math.min(1, dt * 3); p.x += Math.sin(this.yaw) * this.v * dt; p.z += Math.cos(this.yaw) * this.v * dt; g.zoneMap.resolve(p, 0.8); g.zoneMap.ground(p); } if (this.gone <= 0) { g.fx.vanish(p.clone(), '#ffc8f4'); g.audio.play('vanish', p, 0.7); g.scene.remove(this.rig.group); this.rig.dispose(); this.rig = null; this.on = false; } return; }
    const R = 0.75 + h.radius; if (d < R && d > 0.01) { h.pos.x = p.x + (h.pos.x - p.x) / d * R; h.pos.z = p.z + (h.pos.z - p.z) / d * R; }
  }
  view(dt) {
    if (!this.on) return; const g = this.g, r = this.rig, p = this.pos, d = dist2(p, g.hero.pos); r.group.position.copy(p); r.group.rotation.y = this.yaw; if (d > 70 || !r.group.visible) return; let look = d < 9 ? angDiff(this.yaw, yawTo(p, g.hero.pos)) : 0; if (Math.abs(look) > 1.7) look = 0; this.look += (look - this.look) * Math.min(1, dt * 3); animateBeast(r, STILL, dt, { speed: g.dialogue.active ? 0 : this.v, idle: 0, look: this.look }); const k = Math.min(1, this.happy), calm = this.v < 0.5 ? 1 : 0; r.b.neck.rotation.y += this.look * 0.5; r.b.neck.rotation.x += calm * (0.18 * k + (Math.sin(this.time * 0.4) > 0.5 ? 0.45 : 0) * (1 - k) * Math.min(1, d / 9)); r.b.tail1.rotation.y += Math.sin(this.time * (2 + k * 6)) * 0.25;
  }
}
