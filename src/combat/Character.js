import { Vector3 } from 'three';
import { clamp } from '../core/math.js';
import { ABILITY_TYPES } from './abilities.js';

const NO_MODS = { hp: 1, damage: 1, manaRegen: 1, cooldown: 1, speed: 1, skill: 0.5 };
let uid = 0;

/**
 * Spoločný základ pre hrdinov, spoločníkov aj nepriateľov.
 * Každá postava má sloty a1, a2, a3 (klasické útoky), bonus, defense a super.
 * Čísla prichádzajú z JSON-u; čo schopnosť spraví, určuje jej `type` v abilities.js.
 */
export class Character {
  constructor(id, def, { team = 'hero', control = 'ai', mods = {}, scale } = {}) {
    this.uid = ++uid;
    this.id = id;
    this.def = def;
    this.name = def.name;
    this.team = team;
    this.control = control;
    this.mods = { ...NO_MODS, ...mods };
    this.scale = scale ?? def.scale ?? 1;
    this.radius = def.stats.radius;
    this.maxHp = Math.round(def.stats.hp * this.mods.hp);
    this.hp = this.maxHp;
    this.maxMana = def.stats.mana ?? 100;
    this.mana = this.maxMana;
    this.abilities = def.abilities;
    this.cooldowns = {}; for (const [k, a] of Object.entries(def.abilities)) if (a.first) this.cooldowns[k] = { t: a.first, max: a.first };
    this.buffs = [];
    this.shield = 0;
    this.shieldT = 0;
    this.form = null;
    this.pos = new Vector3();
    this.yaw = 0;
    this.move = new Vector3();
    this.knock = new Vector3();
    this.dash = null;
    this.lockT = 0;
    this.stunT = 0;
    this.dodgeT = 0;
    this.downT = 0;
    this.hitT = 0;
    this.dead = false;
    this.air = this.fly = this.hore = this.dole = false; this.vup = 0; // skok a let, combat/vyska.js
    this.restT = 0; this.mieri = null;
    this.queue = [];
    this.anim = null;
    this.view = null;
    this.ai = {};
  }

  get voice() { return this.def.model === 'smilenus' ? 'smilenus' : this.id; }
  get immortal() { return !!this.def.immortal; }
  get active() { return !this.dead && this.downT <= 0; }
  get busy() { return this.lockT > 0 || this.stunT > 0 || !!this.dash; }
  get invisible() { return this.stat('invisible', 0) > 0; }
  /** Premena, ktorá lieta (drak); vlk behá po zemi. */
  get hover() { return this.form?.hover ?? 0; }
  get height() { return this.form && !this.hover ? (this.form.height ?? 1.05) * this.scale : (this.def.model === 'pirri' || this.def.model === 'vlk' ? 0.6 : 1.5) * this.scale; }

  /** Súčin číselných buffov (speed, damage, …) alebo príznak s východiskom 0. */
  stat(key, base = 1) {
    let v = base;
    for (const b of this.buffs) if (b.mods[key] !== undefined) v = base === 0 ? Math.max(v, b.mods[key]) : v * b.mods[key];
    const f = this.form?.buff?.[key];
    if (f !== undefined) v = base === 0 ? Math.max(v, f) : v * f;
    return v;
  }

  addBuff(id, mods, duration, color) {
    this.buffs = this.buffs.filter((b) => b.id !== id);
    this.buffs.push({ id, mods, t: duration, duration, color });
  }

  ability(slot) { return (this.form?.abilities ?? this.abilities)[slot]; }
  cdKey(slot) { return this.form && this.form.abilities[slot] ? `form:${slot}` : slot; }
  cooldownOf(slot) { return this.cooldowns[this.cdKey(slot)]?.t ?? 0; }
  cooldownRatio(slot) { const c = this.cooldowns[this.cdKey(slot)]; return c && c.t > 0 ? c.t / c.max : 0; }

  canUse(slot) {
    const a = this.ability(slot);
    if (!a || !this.active || this.stunT > 0 || this.lockT > 0) return false;
    return this.cooldownOf(slot) <= 0 && (this.mana >= this.cena(slot) || this.slaby(slot));
  }
  /** Silnejšia zbraň pýta viac many (`mods.cost`). */
  cena(slot) { const a = this.ability(slot); return a?.cost ? Math.round(a.cost * (this.control === 'player' ? this.mods.cost ?? 1 : 1)) : 0; }
  /** Bez many sa hrdina ubráni aspoň slabým základným útokom, aby sa boj nezasekol. */
  slaby(slot) { return slot === 'a1' && this.control === 'player' && this.mana < this.cena(slot); }

  /** aim = { yaw, target?, point? } */
  use(slot, aim, world) {
    if (!this.canUse(slot)) return false;
    const slaby = this.slaby(slot), cena = this.cena(slot); let a = this.ability(slot); if (slaby) a = { ...a, damage: a.damage * 0.45 };
    const speed = this.stat('attackSpeed');
    const cd = a.cooldown * this.mods.cooldown / (slot.startsWith('a') ? speed * this.stat('recharge') : 1) * (this.def.elite ? 0.9 : 1);
    this.cooldowns[this.cdKey(slot)] = { t: cd, max: cd };
    this.mana = Math.max(0, this.mana - cena); if (cena) this.restT = 1;
    if (aim.yaw !== undefined) this.yaw = aim.yaw;
    const windup = (a.windup ?? 0) / speed;
    this.lockT = (a.lock ?? 0) / speed;
    if (a.bark && !this.ai[a.id]) { this.ai[a.id] = true; world.bus.emit('bark', { who: this.voice, text: a.bark }); }
    this.playAnim(a.anim, Math.max(this.lockT, 0.35), windup);
    if (a.type !== 'buff' || !a.buff.invisible) this.breakStealth();
    const type = ABILITY_TYPES[a.type];
    const ctx = { slot, aim, windup };
    type.start?.(this, a, world, ctx);
    this.after(windup, () => type.fire(this, a, world, ctx));
    world.bus.emit('ability:used', { char: this, slot, ability: a });
    return true;
  }

  breakStealth() { this.buffs = this.buffs.filter((b) => !b.mods.invisible); }
  playAnim(name, dur, windup = 0) { this.anim = { name, t: 0, dur, windup: dur ? clamp(windup / dur, 0.05, 0.9) : 0.3 }; }
  after(t, fn) { this.queue.push({ t, fn }); }

  damageOut(base) { return base * this.mods.damage * this.stat('damage'); }

  /** Vráti skutočne ubraté zdravie. */
  takeDamage(amount, source, world, opts = {}) {
    if (!this.active) return 0;
    if (this.immortal) { this.hitT = 0.2; return 0; }
    if (this.stat('invulnerable', 0) > 0 || this.dodgeT > 0) { world.fx.text(this, this.dodgeT > 0 ? 'Úskok' : 'Imunita', 'info'); return 0; }
    let dmg = amount * (1 - (this.def.stats.armor ?? 0)) * (1 - this.stat('block', 0)) * this.stat('krehky');
    if (this.shield > 0) { const s = Math.min(this.shield, dmg); this.shield -= s; dmg -= s; if (this.shield <= 0) { this.shieldT = 0; this.buffs = this.buffs.filter((b) => b.id !== 'shield'); } }
    dmg = Math.min(this.def.unbeatable ? this.hp - 1 : this.hp, dmg);
    this.hp -= dmg;
    this.hitT = 0.18;
    world.bus.emit('char:damaged', { char: this, source, amount: dmg });
    if (this.hp <= 0.001) { this.hp = 0; this.die(source, world); }
    else if (opts.stun && !this.def.boss) { this.stunT = Math.max(this.stunT, opts.stun); this.queue = []; this.lockT = 0; }
    return dmg;
  }

  heal(n) { const before = this.hp; this.hp = Math.min(this.maxHp, this.hp + n); return this.hp - before; }

  die(source, world) {
    this.queue = []; this.dash = null; this.buffs = []; this.shield = 0; this.stunT = 0;
    if (this.form) this.endForm(world);
    if (this.team === 'hero' && this.control === 'ai') {
      this.downT = this.def.downT ?? 12; this.playAnim('dead', 99);
      world.bus.emit('companion:down', { char: this });
    } else {
      this.dead = true; this.playAnim('dead', 99);
      world.bus.emit(this.team === 'hero' ? 'hero:dead' : 'enemy:killed', { char: this, source });
    }
  }

  push(dir, force) {
    const k = this.def.boss ? 0.12 : 1 / Math.max(1, this.scale);
    this.knock.x += dir.x * force * k; this.knock.z += dir.z * force * k;
  }

  startForm(form, duration, world) {
    this.form = form; if (form.hover) { this.air = this.fly = true; this.vup = 2; } this.formT = duration; this.formMax = duration; this.radius = form.radius ?? this.radius;
    this.cooldowns = Object.fromEntries(Object.entries(this.cooldowns).filter(([k]) => !k.startsWith('form:')));
    world.bus.emit('form:start', { char: this, form });
  }
  endForm(world) { this.form = null; this.radius = this.def.stats.radius; this.fly = false; this.formT = 0; world.bus.emit('form:end', { char: this }); }

  /** Hrdinovi sa mana po krátkom oddychu doplní celá asi za osem sekúnd, s výbavou najrýchlejšie za päť. */
  obnova() { return this.control === 'player' ? this.maxMana / Math.max(5, 8 / this.mods.manaRegen) : (this.def.stats.manaRegen ?? 0) * this.mods.manaRegen; }

  tick(dt, world) {
    for (const [k, c] of Object.entries(this.cooldowns)) if (c.t > 0) { c.t -= dt; if (c.t <= 0) world.bus.emit('ability:ready', { char: this, slot: k }); }
    this.hitT = Math.max(0, this.hitT - dt);
    if (this.anim) { this.anim.t += dt; if (this.anim.t > this.anim.dur) this.anim = null; }
    if (this.dead) return;
    if (this.downT > 0) {
      this.downT -= dt;
      if (this.downT <= 0) { this.hp = this.maxHp * 0.6; this.anim = null; world.fx.burst(this.pos, '#ffe0a0', 24, { up: 3 }); }
      return;
    }
    this.restT = Math.max(0, this.restT - dt); if (this.restT <= 0 || this.control !== 'player') this.mana = Math.min(this.maxMana, this.mana + this.obnova() * dt);
    this.lockT = Math.max(0, this.lockT - dt);
    this.stunT = Math.max(0, this.stunT - dt);
    this.dodgeT = Math.max(0, this.dodgeT - dt);
    if (this.shieldT > 0) { this.shieldT -= dt; if (this.shieldT <= 0) this.shield = 0; }
    for (const b of this.buffs) b.t -= dt;
    this.buffs = this.buffs.filter((b) => b.t > 0);
    if (this.form) { this.formT -= dt; if (this.formT <= 0) this.endForm(world); }
    if (this.queue.length) {
      const due = [];
      this.queue = this.queue.filter((q) => (q.t -= dt) > 0 || (due.push(q), false));
      for (const q of due) if (this.active) q.fn();
    }
  }
}
