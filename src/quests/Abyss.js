import * as THREE from 'three';
import { dist2 } from '../core/math.js';
import { burned } from '../ui/Chest.js';

const GP = new THREE.Vector3();
/** Ohnivá priepasť: nápisy, strážca brány a súboj, ktorý sa nedá vyhrať. Texty a časy sú v secrets.json → abyss. */
export class Abyss {
  constructor(game) { this.g = game; this.cfg = game.data.secrets.abyss; this.clear(); }
  get here() { return this.g.zone?.id === this.cfg.to; }
  clear() { this.t = 0; this.fire = 0; this.end = null; this.taunt = 0; this.healed = 0; this.done = false; this.last = null; }

  near(t) {
    const g = this.g, h = g.hero.pos; if (g.zone.id !== this.cfg.zone) return;
    for (const s of this.cfg.signs) { const d = Math.hypot(h.x - s.pos[0], h.z - s.pos[1]); if (d < 2.4) t(d + 0.3, { label: 'Prečítať nápis', go: () => { g.audio.play('low', null, 0.7); g.dialogue.play('napis', null, [{ who: s.who, text: s.text }]); } }); }
  }
  /** Rozhovor so strážcom je jediná cesta dnu. Kto už raz zhorel, toho privíta inak. */
  ask() { const g = this.g; g.dialogue.play(g.flags.popol ? 'brana_znova' : 'brana_varovanie'); }

  tick(dt) {
    const g = this.g; if (!this.here || this.done || g.state !== 'play') return; const C = this.cfg, b = g.combat.chars.find((c) => c.def.unbeatable), h = g.hero; if (!b) return;
    dt = Math.min(0.1, g.time - (this.last ?? g.time)); this.last = g.time; // skutočný čas, aby ho zásahy a spomalenie neodďaľovali
    this.t += dt; if (b.ai.awake) this.fire += dt; if ((this.vytrysk = (this.vytrysk ?? 1.5) - dt) <= 0) this.gejzir();
    if (this.end !== null) return this.finale(dt, b, h);
    // čím dlhšie súboj trvá, tým väčšmi bolí; rany sa mu zatiahnu
    if (this.fire > 0) b.addBuff('hnev', { damage: 1 + this.fire / C.rage, attackSpeed: 1 + Math.min(0.5, this.fire / 90) }, 1);
    if (b.hp < b.maxHp * C.heal.at) { b.hp = b.maxHp; const p = b.pos.clone(); g.fx.pillar(p, 2.6, '#ff6a20', 1.8, 18); g.fx.ring(p, 11, '#ff5a1c', 0.9); g.fx.shake(0.6, p); g.audio.play('roar', p); g.combat.area(b, p, 9, 14, { knock: 14 }); this.say(C.heal.lines[this.healed++ % C.heal.lines.length]); }
    else if (this.fire > C.taunt[this.taunt]?.t) this.say(C.taunt[this.taunt++]);
    if (this.fire > C.after || this.t > C.limit) { this.end = 0; this.say(C.last); b.pos.set(0, 0, -4); g.zoneMap.ground(b.pos); b.queue = []; b.dash = null; b.playAnim('raise', C.fall + 1.4, C.fall); b.lockT = 9; g.fx.telegraph(new THREE.Vector3(0, 0.05, 0), 27, C.fall, '#ff3c08'); g.audio.play('quake'); }
  }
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
    setTimeout(() => { if (g.state === 'dead') burned(g, lost, () => this.wake()); }, g.fast ? 0 : 2600);
  }
  wake() { const g = this.g; g.rise(() => { g.setZone(this.cfg.zone, this.cfg.back); g.redress(); }, this.cfg.zone, 'Pirri ťa ťahá z popola…'); g.bus.emit('abyss:burned', {}); }
}
