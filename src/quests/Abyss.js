import * as THREE from 'three';
import { dist2 } from '../core/math.js';
import { KUZLO } from './Drak.js';

const GP = new THREE.Vector3();
/** Ohnivá priepasť: nápisy, strážca brány a súboj, ktorý sa bez draka nedá vyhrať. Kto má draka, Ballroka nezabije, ale zaženie pod lávu. Texty a časy sú v secrets.json → abyss. */
export class Abyss {
  /** `zhorelo` je obrazovka so zoznamom strát. */
  constructor(game, zhorelo) { this.g = game; this.zhorelo = zhorelo; this.cfg = game.data.secrets.abyss; this.clear(); }
  get here() { return this.g.zone?.id === this.cfg.to; }
  clear() { this.t = 0; this.fire = 0; this.end = null; this.taunt = 0; this.healed = 0; this.done = false; this.last = null; this.odchod = null; this.dalsi = this.cfg.drak.prva; this.dno = null; this.palil = this.bez = false; }
  /** Ide sa na Ballroka s drakom? */
  get drak() { const F = this.g.flags; return !!F.drak && !F.ballrok_zahnany; }

  near(t) {
    const g = this.g, h = g.hero.pos; if (g.zone.id !== this.cfg.zone) return;
    for (const s of this.cfg.signs) { const d = Math.hypot(h.x - s.pos[0], h.z - s.pos[1]); if (d < 2.4) t(d + 0.3, { label: 'Prečítať nápis', go: () => { g.audio.play('low', null, 0.7); g.dialogue.play('napis', null, [{ who: s.who, text: s.text }]); } }); }
  }
  /** Rozhovor so strážcom je jediná cesta dnu. Kto už raz zhorel, toho privíta inak. */
  ask() { const g = this.g; g.dialogue.play(g.flags.ballrok_zahnany ? 'brana_ticho' : this.drak ? 'brana_drak' : g.flags.popol ? 'brana_znova' : 'brana_varovanie'); }

  tick(dt) {
    const g = this.g; if (!this.here) return; if (this.odchod !== null) return this.domov(dt); if (this.done || g.state !== 'play') return; const drak = this.drak, C = this.cfg, R = drak ? C.drak : C, b = g.combat.chars.find((c) => c.def.unbeatable), h = g.hero; if (!b) return;
    dt = Math.min(0.1, g.time - (this.last ?? g.time)); this.last = g.time; // skutočný čas, aby ho zásahy a spomalenie neodďaľovali
    this.t += dt; if (b.ai.awake) this.fire += dt; if ((this.vytrysk = (this.vytrysk ?? 1.5) - dt) <= 0) this.gejzir();
    if (this.end !== null) return this.finale(dt, b, h);
    // čím dlhšie súboj trvá, tým väčšmi bolí; rany sa mu zatiahnu
    if (this.fire > 0) b.addBuff('hnev', { damage: 1 + this.fire / R.rage, attackSpeed: 1 + Math.min(0.5, this.fire / 90) }, 1);
    if (drak) { if (this.sDrakom(dt, b, h)) return; }
    else if (b.hp < b.maxHp * C.heal.at) { b.hp = b.maxHp; const p = b.pos.clone(); g.fx.pillar(p, 2.6, '#ff6a20', 1.8, 18); g.fx.ring(p, 11, '#ff5a1c', 0.9); g.fx.shake(0.6, p); g.audio.play('roar', p); g.combat.area(b, p, 9, 14, { knock: 14 }); this.say(C.heal.lines[this.healed++ % C.heal.lines.length]); }
    if (this.fire > C.taunt[this.taunt]?.t && !(drak && this.taunt === 1)) this.say(C.taunt[this.taunt++]);
    if (this.fire > R.after || this.t > R.limit) { this.end = 0; this.say(C.last); b.pos.set(0, 0, -4); g.zoneMap.ground(b.pos); b.queue = []; b.dash = null; b.playAnim('raise', C.fall + 1.4, C.fall); b.lockT = 9; g.fx.telegraph(new THREE.Vector3(0, 0.05, 0), 27, C.fall, '#ff3c08'); g.audio.play('quake'); }
  }
  /** Pod hranicu `heal.at` sa Ballrok dostane iba dračím ohňom. Ak Mussuh ide ako spoločník, premení sa sám. Vráti true, keď je zahnaný. */
  sDrakom(dt, b, h) {
    const g = this.g, D = this.cfg.drak, M = g.party.find((c) => c.id === 'mussuh'), hranica = b.maxHp * this.cfg.heal.at; if (b.ai.awake) this.dalsi -= dt;
    if (M?.active && !M.form && this.dalsi <= 0) { this.dalsi = D.trva + D.pauza; if (M !== h) { M.startForm(M.def.forms.dragon, D.trva, g.combat); g.fx.supernova(M.pos.clone(), 9, '#ff7a30', 'fire'); g.audio.play('roar', M.pos); if (!this.palil) this.say(D.premena); } else if (g.bag.on.spell === KUZLO) delete h.cooldowns.super; }
    if (M?.form) { this.dno = Math.min(hranica, b.hp); if (M === h) b.addBuff('dracia_koza', { block: D.koza }, 0.3); if (!this.palil && b.hp < b.maxHp * 0.9) { this.palil = true; this.say(D.boli); } if (b.hp > b.maxHp * D.koniec) return false; this.zazen(b); return true; }
    const dno = this.dno ?? hranica; if (b.hp < dno) { b.hp = dno; if (!this.bez) { this.bez = true; this.say(D.bez); } } return false;
  }
  zazen(b) {
    const g = this.g, D = this.cfg.drak, p = b.pos.clone(); this.done = true; this.odchod = 0; for (const l of D.ustup) this.g.tell('bark', l); g.audio.play('quake'); g.audio.play('roar', p); g.fx.supernova(p, 20, '#ff6a20', 'fire'); g.fx.pillar(p, 4, '#ff5a1c', 3, 30); g.fx.shake(1, p); if (g.boss === b) g.boss = null;
    g.combat.chars.splice(g.combat.chars.indexOf(b), 1); g.dropView(b); g.raise('ballrok_zahnany'); g.bag.coins += D.coins; g.prog.points += D.points; g.gainXp(D.xp); g.audio.play('quest'); g.hud.toast(`${D.coins} mincí, body vylepšenia: ${D.points}`, 'Ballrok zahnaný pod lávu'); g.save(this.cfg.zone);
  }
  domov(dt) { const g = this.g; if (g.state !== 'play' || g.moving || (this.odchod += dt) < 9) return; this.odchod = null; g.travel(this.cfg.zone, this.cfg.back); }
  /** Láva okolo arény občas vystrekne. Iba na pohľad, nikoho nezraní. */
  gejzir() { this.vytrysk = 1.6 + Math.random() * 2.6; const a = Math.random() * 6.28, r = 27 + Math.random() * 6; GP.set(Math.sin(a) * r, -1.5, Math.cos(a) * r); this.g.fx.fire(GP, 1.1, 26, '#ff6a1c', { up: 13, speed: 2.4, size: 1.8, life: 1.3 }); this.g.fx.burst(GP, '#ffc45a', 16, { up: 11, life: 1.4 }); }
  say(l) { this.g.bus.emit('bark', { who: 'ballrok', text: l.text, now: true }); }
  /** Posledný úder: zasiahne celú arénu a neplatí naň štít, úskok, neviditeľnosť, nesmrteľnosť ani premena. */
  finale(dt, b, h) {
    const g = this.g, C = this.cfg; this.end += dt; b.lockT = 9; g.fx.shake(0.12 + this.end * 0.12, h.pos); if (Math.random() < dt * 14) { const a = Math.random() * 6.28, q = 4 + Math.random() * 20, p = new THREE.Vector3(Math.sin(a) * q, 0, Math.cos(a) * q); g.fx.fire(p, 1.2, 14, '#ff5a1c', { up: 9, size: 1.6 }); }
    if (this.end < C.fall) return; this.done = true; const p = h.pos.clone(); g.fx.explosion(p, 7, '#ff5a1c'); g.fx.supernova(b.pos.clone(), 26, '#ff6a20', 'fire'); g.fx.shake(1, p); g.audio.play('boom'); g.audio.play('roar');
    for (const c of g.party) { if (c.form) c.endForm(g.combat); c.buffs = []; c.shield = 0; c.dodgeT = 0; if (c.active && !c.immortal) { c.hp = 0; c.die(b, g.combat); } }
  }

  /** Smrť v priepasti: výbava zhorí hneď a uloží sa, takže ju nezachráni ani zatvorenie hry. */
  defeat() {
    const g = this.g; this.done = true; g.state = 'dead'; g.input.setEnabled(false); g.slow = 1.6; g.audio.hush(); g.flags.popol = true; const lost = g.bag.burn(); g.save(this.cfg.zone);
    for (let i = 0; i < 5; i++) setTimeout(() => { if (g.state === 'dead') g.fx.fire(g.hero.pos.clone(), 0.9, 26, '#ff6a20', { up: 5, size: 1.4, smoke: 1 }); }, i * 330);
    setTimeout(() => { if (g.state === 'dead') this.zhorelo(g, lost, () => this.wake()); }, g.fast ? 0 : 2600);
  }
  wake() { const g = this.g; g.rise(() => { g.setZone(this.cfg.zone, this.cfg.back); g.redress(); }, this.cfg.zone, 'Pirri ťa ťahá z popola…'); g.bus.emit('abyss:burned', {}); }
}
