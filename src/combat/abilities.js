import { Vector3 } from 'three';
import { DEG, angDiff, dist2, yawTo } from '../core/math.js';

const dirOf = (yaw) => new Vector3(Math.sin(yaw), 0, Math.cos(yaw));
const ahead = (c, d) => c.pos.clone().addScaledVector(dirOf(c.yaw), d);
const hand = (c) => { const p = ahead(c, 0.6 * c.scale); p.y += (c.form ? 3.4 : 1.25) * c.scale; return p; };

/** Zasiahne nepriateľov v kuželi pred postavou. */
function cone(c, a, w, { damage = a.damage, knock = a.knock } = {}) {
  let n = 0;
  for (const e of w.foes(c)) {
    if (dist2(c.pos, e.pos) - e.radius > a.range) continue;
    if (Math.abs(angDiff(c.yaw, yawTo(c.pos, e.pos))) > (a.arc / 2) * DEG && dist2(c.pos, e.pos) > e.radius + 0.7) continue;
    w.hit(c, e, damage, { knock, stun: a.stun, color: a.color }); n++;
  }
  return n;
}

/**
 * Register typov schopností. `start` beží hneď pri stlačení (telegrafy, výpad),
 * `fire` po uplynutí `windup`. Nový typ stačí pridať sem a použiť v JSON-e.
 */
export const ABILITY_TYPES = {
  melee: {
    start(c, a) { if (a.lunge) c.dash = { dir: dirOf(c.yaw), speed: a.lunge, t: 0.18 }; },
    fire(c, a, w) { w.fx.slash(c, a); w.fx.sound(cone(c, a, w) ? 'hit' : 'swing'); },
  },
  combo: {
    fire(c, a, w) {
      for (let i = 0; i < a.hits; i++) c.after(i * a.interval, () => {
        w.fx.slash(c, a, i); w.fx.sound('zap');
        for (const e of w.foes(c)) if (dist2(c.pos, e.pos) - e.radius < a.range) w.fx.lightning(hand(c), e.pos.clone().setY(e.pos.y + 1), a.color);
        cone(c, a, w);
      });
    },
  },
  breath: {
    fire(c, a, w) {
      w.fx.sound('fire');
      for (let i = 0; i < a.hits; i++) c.after(i * a.interval, () => { w.fx.breath(hand(c), c.yaw, a.range, a.color); cone(c, a, w); });
    },
  },
  smash: {
    start(c, a, w, ctx) { if (a.telegraph) w.fx.telegraph(ahead(c, a.offset), a.radius, ctx.windup, a.color); },
    fire(c, a, w) {
      const p = ahead(c, a.offset);
      w.area(c, p, a.radius, a.damage, { knock: a.knock, stun: a.stun, color: a.color });
      w.fx.ring(p, a.radius, a.color); w.fx.burst(p, a.color, 22, { up: 5, speed: 5 }); w.fx.slash(c, a); w.fx.shake(0.25, p); w.fx.sound('smash');
    },
  },
  nova: {
    start(c, a, w, ctx) { if (a.telegraph) w.fx.telegraph(c.pos, a.radius, ctx.windup, a.color); },
    fire(c, a, w) {
      w.area(c, c.pos, a.radius, a.damage, { knock: a.knock, stun: a.stun, color: a.color });
      if (a.buff) c.addBuff(a.id, a.buff, a.duration, a.color);
      w.fx.ring(c.pos, a.radius, a.color, 0.7); w.fx.flash(c.pos, a.color, 60, 0.6); w.fx.burst(c.pos, a.color, 60, { up: 6, speed: 9 }); w.fx.shake(0.4, c.pos); w.fx.sound('nova');
    },
  },
  boomerang: { fire(c, a, w) { w.addBoomerang(c, a, hand(c), dirOf(c.yaw)); w.fx.sound('swing'); } },
  projectile: {
    fire(c, a, w, ctx) { w.addProjectile(c, a, hand(c), aimDir(c, a, ctx.aim, w)); w.fx.sound(a.look === 'fire' ? 'fire' : a.look === 'bolt' || a.look === 'bomb' || a.look === 'arrow' ? 'bow' : 'magic'); },
  },
  volley: {
    fire(c, a, w, ctx) {
      const d = aimDir(c, a, ctx.aim, w);
      for (let i = 0; i < a.count; i++) w.addProjectile(c, a, hand(c), d.clone().applyAxisAngle(new Vector3(0, 1, 0), (i - (a.count - 1) / 2) * a.spread * DEG));
      w.fx.sound('magic');
    },
  },
  tornado: { fire(c, a, w) { w.addTornado(c, a, ahead(c, 2.5), dirOf(c.yaw)); w.fx.sound('wind'); } },
  dashkick: {
    fire(c, a, w) {
      const n = cone(c, a, w);
      w.fx.slash(c, a); w.fx.sound(n ? 'hit' : 'swing');
      c.dash = { dir: dirOf(c.yaw).multiplyScalar(-1), speed: a.dash, t: 0.28, face: true };
      c.dodgeT = 0.35;
    },
  },
  buff: { fire(c, a, w) { c.addBuff(a.id, a.buff, a.duration, a.color); w.fx.ring(c.pos, 2, a.color); w.fx.burst(c.pos, a.color, 20, { up: 4 }); w.fx.sound('buff'); } },
  shield: { fire(c, a, w) { c.shield = a.amount * c.mods.hp; c.shieldT = a.duration; c.addBuff('shield', { dome: 1 }, a.duration, a.color); w.fx.ring(c.pos, 2, a.color); w.fx.sound('buff'); } },
  wall: { fire(c, a, w) { w.addWall(c, a); w.fx.sound('magic'); } },
  transform: {
    fire(c, a, w) {
      w.area(c, c.pos, a.radius, a.damage, { knock: 8, color: a.color });
      w.fx.ring(c.pos, a.radius, a.color, 0.7); w.fx.burst(c.pos, a.color, 80, { up: 8, speed: 9 }); w.fx.flash(c.pos, a.color, 70, 0.6); w.fx.shake(0.5, c.pos); w.fx.sound('roar');
      c.startForm(c.def.forms[a.form], a.duration, w);
    },
  },
  rain: {
    fire(c, a, w, ctx) {
      const t = ctx.aim.target;
      const p = t && dist2(c.pos, t.pos) < a.range ? t.pos.clone() : ahead(c, 9);
      w.addRain(c, a, w.map.ground(p)); w.fx.sound('bow');
    },
  },
  heal: {
    fire(c, a, w) {
      for (const f of w.allies(c)) if (dist2(c.pos, f.pos) < a.radius && f.active && !f.immortal) { const n = f.heal(f.maxHp * a.amount); if (n > 1) w.fx.text(f, `+${Math.round(n)}`, 'heal'); w.fx.burst(f.pos, a.color, 12, { up: 3 }); }
      w.fx.sound('purr');
    },
  },
  charge: {
    start(c, a, w, ctx) { if (a.telegraph) w.fx.telegraphLine(c.pos, c.yaw, a.range, a.radius, ctx.windup, a.color); },
    fire(c, a, w) { c.dash = { dir: dirOf(c.yaw), speed: a.speed, t: a.range / a.speed, ram: a, hit: new Set() }; w.fx.sound('swing'); },
  },
  meteors: {
    fire(c, a, w, ctx) {
      const t = ctx.aim.target ?? c;
      for (let i = 0; i < a.count; i++) {
        const p = t.pos.clone();
        if (i) { const g = (i / (a.count - 1)) * Math.PI * 2 + w.random(); p.x += Math.cos(g) * a.spread * (0.5 + w.random() * 0.5); p.z += Math.sin(g) * a.spread * (0.5 + w.random() * 0.5); }
        w.addMeteor(c, a, w.map.ground(p), a.delay + i * 0.12);
      }
      w.fx.sound('magic');
    },
  },
  teleport: {
    fire(c, a, w, ctx) {
      w.fx.burst(c.pos, a.color, 40, { up: 4 });
      const t = ctx.aim.target ?? c;
      const g = w.random() * Math.PI * 2;
      c.pos.set(t.pos.x + Math.cos(g) * 3, 0, t.pos.z + Math.sin(g) * 3); w.map.resolve(c.pos, c.radius); w.map.ground(c.pos);
      c.yaw = yawTo(c.pos, t.pos);
      w.fx.telegraph(c.pos, a.radius, 0.75, a.color); w.fx.burst(c.pos, a.color, 40, { up: 4 });
      c.lockT = 1.2; c.playAnim('raise', 1.2, 0.75);
      c.after(0.75, () => { w.area(c, c.pos, a.radius, a.damage, { knock: a.knock }); w.fx.ring(c.pos, a.radius, a.color); w.fx.shake(0.3, c.pos); w.fx.sound('nova'); });
    },
  },
};

function aimDir(c, a, aim, w) {
  const t = aim.target;
  if (t && t.active && Math.abs(angDiff(c.yaw, yawTo(c.pos, t.pos))) < 0.6) {
    const from = hand(c), to = t.pos.clone(); to.y += t.height * 0.6;
    if (c.team === 'hero') to.addScaledVector(t.move, (from.distanceTo(to) / a.speed) * 0.8);
    return to.sub(from).normalize();
  }
  const d = dirOf(c.yaw); d.y = c.form ? -0.22 : 0; return d.normalize();
}
