import { Vector3 } from 'three';
import { DEG, angDiff, dist2, yawTo } from '../core/math.js';
import { minie } from './vyska.js';
import { vyberZonu, vyskaZony } from './zasah.js';

const dirOf = (yaw) => new Vector3(Math.sin(yaw), 0, Math.cos(yaw));
const ahead = (c, d) => c.pos.clone().addScaledVector(dirOf(c.yaw), d);
const hand = (c) => { const p = ahead(c, 0.6 * c.scale); p.y += (c.form ? (c.hover ? 3.4 : 0.9) : 1.25) * c.scale + (c.def.lift ?? 0); return p; };

/** Zasiahne nepriateľov v kuželi pred postavou. */
function cone(c, a, w, aim, { damage = a.damage, knock = a.knock } = {}) {
  let n = 0; if (c.team === 'hero') w.rozbi?.zasah(c.pos, a.range, c.yaw, a.arc * DEG);
  for (const e of w.foes(c)) {
    if (dist2(c.pos, e.pos) - e.radius > a.range || minie(e, c.pos.y + 1.1 * c.scale + (c.def.lift ?? 0)) > Math.max(1.4, a.range * 0.45)) continue;
    if (Math.abs(angDiff(c.yaw, yawTo(c.pos, e.pos))) > (a.arc / 2) * DEG && dist2(c.pos, e.pos) > e.radius + 0.7) continue;
    w.hit(c, e, damage, { knock, stun: a.stun, color: a.color, mighty: a.mighty, a, y: vyska(c, e, aim, w) }); n++;
  }
  return n;
}
/** Kam na tele dopadne čepeľ: hrdinovi na mierené miesto, ostatným podľa skúsenosti. */
function vyska(c, e, aim, w) { return aim?.point && aim.target === e ? aim.point.y : c.team === 'enemy' ? vyskaZony(e, vyberZonu(c, w)) : vyskaZony(e, 'telo'); }
/** Oheň je kužeľ aj do výšky: drak ním zasiahne to, čo je pod ním. */
function ohen(c, a, w, d) {
  const o = hand(c); for (const e of w.foes(c)) { const y = vyskaZony(e, 'telo') - o.y, x = e.pos.x - o.x, z = e.pos.z - o.z, D = Math.hypot(x, y, z); if (D - e.radius > a.range || (D > e.radius + 1.2 && (x * d.x + y * d.y + z * d.z) / D < Math.cos(a.arc / 2 * DEG))) continue; w.hit(c, e, a.damage, { knock: a.knock, stun: a.stun, color: a.color, a }); }
}

/**
 * Register typov schopností. `start` beží hneď pri stlačení (telegrafy, výpad),
 * `fire` po uplynutí `windup`. Nový typ stačí pridať sem a použiť v JSON-e.
 */
export const ABILITY_TYPES = {
  melee: {
    start(c, a) { if (a.lunge) c.dash = { dir: dirOf(c.yaw), speed: a.lunge, t: 0.18 }; },
    fire(c, a, w, ctx) { w.fx.slash(c, a); w.fx.sound(cone(c, a, w, ctx.aim) ? 'hit' : 'swing', c.pos); },
  },
  combo: {
    fire(c, a, w, ctx) {
      for (let i = 0; i < a.hits; i++) c.after(i * a.interval, () => {
        w.fx.slash(c, a, i); w.fx.sound('zap', c.pos);
        for (const e of w.foes(c)) if (dist2(c.pos, e.pos) - e.radius < a.range) w.fx.lightning(hand(c), e.pos.clone().setY(e.pos.y + 1), a.color);
        cone(c, a, w, ctx.aim);
      });
    },
  },
  breath: {
    fire(c, a, w, ctx) {
      w.fx.sound('fire', c.pos); const d = aimDir(c, { ...a, speed: 1e4 }, ctx.aim, w);
      for (let i = 0; i < a.hits; i++) c.after(i * a.interval, () => { w.fx.breath(hand(c), c.yaw, a.range, a.color, d); ohen(c, a, w, d); });
    },
  },
  smash: {
    start(c, a, w, ctx) { if (a.telegraph) w.fx.telegraph(ahead(c, a.offset), a.radius, ctx.windup, a.color); },
    fire(c, a, w) {
      const p = ahead(c, a.offset);
      w.area(c, p, a.radius, a.damage, { knock: a.knock, stun: a.stun, color: a.color, mighty: a.mighty, a });
      w.fx.smash(p, a.radius, a.color); w.fx.slash(c, a); w.fx.shake(0.32, p); w.fx.sound('smash', c.pos);
    },
  },
  nova: {
    start(c, a, w, ctx) { if (a.telegraph) w.fx.telegraph(c.pos, a.radius, ctx.windup, a.color); },
    fire(c, a, w) {
      w.area(c, c.pos, a.radius, a.damage, { knock: a.knock, stun: a.stun, color: a.color, mighty: a.mighty, a });
      if (a.buff) c.addBuff(a.id, a.buff, a.duration, a.color);
      w.fx.supernova(c.pos.clone(), a.radius, a.color, c.def.boss || c.form ? 'fire' : 'light'); w.fx.sound('nova', c.pos);
    },
  },
  boomerang: { fire(c, a, w, ctx) { w.addBoomerang(c, a, hand(c), aimDir(c, a, ctx.aim, w)); w.fx.sound('swing', c.pos); } },
  projectile: {
    fire(c, a, w, ctx) { w.addProjectile(c, a, hand(c), aimDir(c, a, ctx.aim, w)); if (a.look === 'gulka') { const p = ahead(c, 1.3 * c.scale); p.y += 1.35 * c.scale; w.fx.dust(p, 0.25, 9, '#cfc8c0', { up: 0.8, speed: 1.1, size: 0.75, life: 1.1 }); w.fx.flash(p, '#ffc070', 12, 0.12); w.fx.sound('boom', c.pos, 0.7); return; } w.fx.sound(a.look === 'fire' ? 'fire' : a.look === 'bolt' || a.look === 'bomb' || a.look === 'arrow' ? 'bow' : 'magic', c.pos); },
  },
  volley: {
    fire(c, a, w, ctx) {
      const d = aimDir(c, a, ctx.aim, w);
      for (let i = 0; i < a.count; i++) w.addProjectile(c, a, hand(c), d.clone().applyAxisAngle(new Vector3(0, 1, 0), (i - (a.count - 1) / 2) * a.spread * DEG));
      w.fx.sound('magic', c.pos);
    },
  },
  tornado: { start(c, a, w, ctx) { w.fx.rune(c.pos.clone(), 2, a.color, ctx.windup + 1, { spin: 3 }); }, fire(c, a, w) { w.addTornado(c, a, ahead(c, 2.5), dirOf(c.yaw)); w.fx.sound('wind', c.pos); } },
  dashkick: {
    fire(c, a, w, ctx) {
      const n = cone(c, a, w, ctx.aim);
      w.fx.slash(c, a); w.fx.sound(n ? 'hit' : 'swing', c.pos);
      c.dash = { dir: dirOf(c.yaw).multiplyScalar(-1), speed: a.dash, t: 0.28, face: true };
      c.dodgeT = 0.35;
    },
  },
  buff: { fire(c, a, w) { c.addBuff(a.id, a.buff, a.duration, a.color); if (a.buff.invisible) w.fx.vanish(c.pos.clone(), a.color); else w.fx.aura(c.pos.clone(), a.color); w.fx.sound('buff', c.pos); } },
  shield: {
    fire(c, a, w) {
      c.shield = a.amount * c.mods.hp; c.shieldT = a.duration; c.addBuff('shield', { dome: 1 }, a.duration, a.color); w.fx.aura(c.pos.clone(), a.color, 1.7); w.fx.sound('buff', c.pos);
      if (a.heal) { const n = c.heal(c.maxHp * a.heal); if (n > 1) w.fx.text(c, `+${Math.round(n)}`, 'heal'); w.fx.healing(c.pos.clone(), '#8affa0'); }
    },
  },
  wall: { fire(c, a, w) { w.addWall(c, a); w.fx.sound('magic', c.pos); } },
  transform: {
    start(c, a, w, ctx) { w.fx.rune(c.pos.clone(), 3.4, a.color, ctx.windup + 1, { spin: 4 }); },
    fire(c, a, w) {
      w.area(c, c.pos, a.radius, a.damage, { knock: 8, color: a.color, a });
      w.fx.supernova(c.pos.clone(), a.radius * 1.4, a.color, 'fire'); w.fx.sound('roar', c.pos);
      c.startForm(c.def.forms[a.form], a.duration, w);
    },
  },
  rain: {
    start(c, a, w, ctx) { w.fx.rune(c.pos.clone(), 1.7, a.color, ctx.windup + 0.8, { spin: 2.4 }); },
    fire(c, a, w, ctx) {
      const t = ctx.aim.target;
      const p = t && dist2(c.pos, t.pos) < a.range ? t.pos.clone() : zem(c, ctx.aim, a.range, 9);
      w.addRain(c, a, w.map.ground(p)); w.fx.sound('bow', c.pos);
    },
  },
  heal: {
    fire(c, a, w) {
      for (const f of w.allies(c)) if (dist2(c.pos, f.pos) < a.radius && f.active && !f.immortal) { const n = f.heal(f.maxHp * a.amount); if (n > 1) w.fx.text(f, `+${Math.round(n)}`, 'heal'); w.fx.healing(f.pos.clone(), a.color); }
      w.fx.sound('purr', c.pos);
    },
  },
  charge: {
    start(c, a, w, ctx) { if (a.telegraph) w.fx.telegraphLine(c.pos, c.yaw, a.range, a.radius, ctx.windup, a.color); },
    fire(c, a, w) { c.dash = { dir: dirOf(c.yaw), speed: a.speed, t: a.range / a.speed, ram: a, hit: new Set() }; w.fx.sound('swing', c.pos); },
  },
  /** Skok na označené miesto: postava preletí oblúkom ponad prekážky a dopadom odhodí okolie. */
  leap: {
    start(c, a, w, ctx) { const p = (c.skokNa = (ctx.aim.target ?? c).pos.clone()); w.map.resolve(p, c.radius, c.team); w.map.ground(p); w.fx.telegraph(p, a.radius, ctx.windup + a.time, a.color); w.fx.sound('growl', c.pos); },
    fire(c, a, w) {
      const A = c.pos.clone(), B = c.skokNa, f = c.form; let t = 0; c.lockT = Math.max(c.lockT, a.time + 0.35);
      w.spawnObject({ tick: (dt, o) => { if (!c.active || c.form !== f) { o.done = true; return; } t = Math.min(1, t + dt / a.time); c.pos.lerpVectors(A, B, t); c.pos.y = w.map.heightAt(c.pos.x, c.pos.z) + Math.sin(t * Math.PI) * a.height; if (t < 1) return; o.done = true; w.area(c, B, a.radius, a.damage, { knock: a.knock, color: a.color, a }); w.fx.smash(B.clone(), a.radius, a.color); w.fx.shake(0.45, B); w.fx.sound('smash', B); } });
    },
  },
  /** Vejár striel dozadu a do strán. Čiary na zemi vopred ukážu, kade poletia; vpredu je bezpečne. */
  vejar: {
    start(c, a, w, ctx) { for (let i = 0; i < a.count; i++) w.fx.telegraphLine(c.pos, c.yaw + smer(a, i), a.range * 0.6, 0.45, ctx.windup, a.color); },
    fire(c, a, w) { for (let i = 0; i < a.count; i++) { const d = dirOf(c.yaw + smer(a, i)), p = c.pos.clone().addScaledVector(d, c.radius + 0.5); p.y += 1.1; w.addProjectile(c, a, p, d); } w.fx.sound('hands', c.pos); },
  },
  meteors: {
    start(c, a, w, ctx) { w.fx.rune(c.pos.clone(), 3, a.color, ctx.windup + 1.4, { spin: 2 }); },
    fire(c, a, w, ctx) {
      const t = ctx.aim.target ?? c, stred = ctx.aim.target ? t.pos : zem(c, ctx.aim, 26, 9);
      for (let i = 0; i < a.count; i++) {
        const p = stred.clone();
        if (i) { const g = (i / (a.count - 1)) * Math.PI * 2 + w.random(); p.x += Math.cos(g) * a.spread * (0.5 + w.random() * 0.5); p.z += Math.sin(g) * a.spread * (0.5 + w.random() * 0.5); }
        w.addMeteor(c, a, w.map.ground(p), a.delay + i * 0.12);
      }
      w.fx.sound('magic', c.pos);
    },
  },
  /** Ruky z tieňa: kruhy pod nohami, z ktorých po chvíli vystrelia ruky a chytia toho, kto v nich ostal. */
  hands: {
    start(c, a, w, ctx) { w.fx.rune(c.pos.clone(), 2.6, a.color, ctx.windup + a.delay, { spin: 2 }); },
    fire(c, a, w, ctx) { const t = ctx.aim.target ?? c; w.addHands(c, a, spread(t.pos, a, w)); w.fx.sound('hands', c.pos); },
  },
  /** Fľaša s elixírom: letí oblúkom na miesto, kde cieľ stál, a nechá po sebe klzkú mláku. */
  flask: { fire(c, a, w, ctx) { const t = ctx.aim.target, p = t ? t.pos.clone().addScaledVector(t.move ?? t.pos, t.move ? 0.35 : 0) : ahead(c, 8); w.addFlask(c, a, hand(c), w.map.ground(p)); w.fx.sound('throw', c.pos); } },
  /** Mäsožravé kvety vyrazia zo zeme pod cieľom a okolo neho. */
  flowers: {
    start(c, a, w, ctx) { w.fx.rune(c.pos.clone(), 2, a.color, ctx.windup + a.delay, { spin: 2 }); },
    fire(c, a, w, ctx) { w.addHands(c, { ...a, look: 'kvet' }, spread((ctx.aim.target ?? c).pos, a, w)); w.fx.sound('hands', c.pos); },
  },
  /** Čáry-máry, fuk: koho kruh zachytí, ten sa na chvíľu scvrkne, a bosorka sa zatiaľ zjaví inde. */
  fuk: {
    start(c, a, w, ctx) { const p = (c.fukAt = (ctx.aim.target ?? c).pos.clone()); w.fx.telegraph(p, a.radius, ctx.windup, a.color); w.fx.rune(p.clone(), a.radius, a.color, ctx.windup + 0.3, { spin: 4 }); w.fx.sound('magic', c.pos); },
    fire(c, a, w) {
      const p = c.fukAt ?? c.pos.clone(); w.area(c, p, a.radius, a.damage, { color: a.color, a }); for (const e of w.foes(c)) if (dist2(p, e.pos) - e.radius < a.radius && e.dodgeT <= 0 && !(e.stat('invulnerable', 0) > 0) && !(e.shield > 0) && !e.form && !e.immortal) { e.addBuff('zmensenie', { damage: 0.6, speed: 0.8, tiny: 1 }, a.duration, a.color); w.fx.text(e, 'Fuk!', 'info'); }
      w.fx.vanish(p.clone(), a.color); w.fx.ring(p, a.radius, a.color, 0.5); w.fx.vanish(c.pos.clone().setY(c.pos.y + 1), a.color); const g = w.random() * Math.PI * 2, home = c.ai?.home ?? c.pos; c.pos.set(home.x + Math.sin(g) * 5, 0, home.z + Math.cos(g) * 5); w.map.resolve(c.pos, c.radius, c.team); w.map.ground(c.pos); w.fx.vanish(c.pos.clone().setY(c.pos.y + 1), a.color); w.fx.sound('vanish', c.pos);
    },
  },
  portals: { fire(c, a, w, ctx) { w.addPortals(c, a, ctx.aim.target ?? c); w.fx.sound('portal', c.pos); } },
  /** Zemetrasenie: vlna beží po zemi od úderu von. Dá sa ňou prekotúľať. */
  quake: {
    start(c, a, w, ctx) { w.fx.telegraph(c.pos, 3, ctx.windup, a.color); },
    fire(c, a, w) { w.fx.smash(c.pos.clone(), 3, a.color); for (let i = 0; i < (a.waves ?? 1); i++) w.addQuake(c, a, c.pos.clone(), i * 0.95); },
  },
  raise: {
    start(c, a, w, ctx) { w.fx.rune(c.pos.clone(), 4.2, a.color, ctx.windup + 1.4, { spin: 3 }); w.fx.pillar(c.pos.clone(), 0.6, a.color, ctx.windup + 0.8, 14); },
    fire(c, a, w) { w.raise(c, a); w.fx.sound('raise', c.pos); w.fx.shake(0.35, c.pos); },
  },
  teleport: {
    fire(c, a, w, ctx) {
      w.fx.vanish(c.pos.clone(), a.color);
      const t = ctx.aim.target ?? c;
      const g = w.random() * Math.PI * 2;
      c.pos.set(t.pos.x + Math.cos(g) * 3, 0, t.pos.z + Math.sin(g) * 3); w.map.resolve(c.pos, c.radius); w.map.ground(c.pos);
      c.yaw = yawTo(c.pos, t.pos);
      w.fx.telegraph(c.pos, a.radius, 0.75, a.color); w.fx.vanish(c.pos.clone(), a.color);
      c.lockT = 1.2; c.playAnim('raise', 1.2, 0.75);
      c.after(0.75, () => { w.area(c, c.pos, a.radius, a.damage, { knock: a.knock, a }); w.fx.smash(c.pos.clone(), a.radius, a.color); w.fx.shake(0.3, c.pos); w.fx.sound('nova', c.pos); });
    },
  },
};

const smer = (a, i) => Math.PI + (i - (a.count - 1) / 2) * a.spread * DEG;
/** Miesta okolo cieľa: prvé priamo pod ním, ostatné do kruhu. */
function spread(at, a, w) {
  return Array.from({ length: a.count }, (_, i) => { const p = at.clone(), g = (i / Math.max(1, a.count - 1)) * Math.PI * 2 + w.random(); if (i) { p.x += Math.cos(g) * a.spread * (0.5 + w.random() * 0.5); p.z += Math.sin(g) * a.spread * (0.5 + w.random() * 0.5); } return w.map.ground(p); });
}

/** Miesto na zemi, kam ukazuje zameriavač; bez neho kúsok pred postavou. */
const zem = (c, aim, dosah, d) => { const q = aim.point; if (!q) return ahead(c, d); const D = dist2(c.pos, q); return D <= dosah ? q.clone() : ahead(c, dosah).lerp(c.pos, 0.02); };
/** Strela mimo schopností, napríklad hodený kameň. */
export function strela(c, a, target, w) { w.addProjectile(c, a, hand(c), aimDir(c, a, { target }, w)); }

function aimDir(c, a, aim, w) {
  const t = aim.target;
  if (aim.point) { // hrdina mieri zameriavačom: bod je presný, pohybujúcemu sa cieľu sa strela iba predsadí
    const from = hand(c), to = aim.point.clone(); if (t?.active) to.addScaledVector(t.move, Math.min(0.7, from.distanceTo(to) / a.speed) * 0.8); to.sub(from); if (to.lengthSq() > 0.6) return to.normalize();
  }
  if (t && t.active && Math.abs(angDiff(c.yaw, yawTo(c.pos, t.pos))) < 0.6) {
    const from = hand(c), to = t.pos.clone(); to.y = vyskaZony(t, c.team === 'enemy' ? vyberZonu(c, w) : 'telo');
    const lead = c.team === 'hero' ? 0.8 : Math.max(0, c.mods.skill - 0.35); if (lead) to.addScaledVector(t.move, (from.distanceTo(to) / a.speed) * lead);
    return to.sub(from).normalize();
  }
  const d = dirOf(c.yaw); d.y = c.hover ? -0.22 : 0; return d.normalize();
}
