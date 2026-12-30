import { premena } from './premena.js';
import { Vector3 } from 'three';
import { DEG, angDiff, dist2, yawTo } from '../core/math.js';
import { rozkaz } from './taktika.js';
import { minie } from './vyska.js';
import { ROZKAZY, vyber } from './rozkazy.js';

const SLOTS = {
  tank: { offset: [1.8, -1.6] }, support: { offset: [-2.6, -2.6] }, ranged: { offset: [2.8, -3.2] }, pet: { offset: [-1.1, -0.7] }, escort: { offset: [0, -2] },
};

let DT = 1 / 60;
/** Smer sa hľadá desaťkrát za sekundu a postava sa doň stáča plynule, pri každej frekvencii displeja rovnako. */
function steer(c, target, speed, w, stop = 0.4) {
  const d = dist2(c.pos, target);
  if (d < stop) { c.move.set(0, 0, 0); c.ai.go = null; return true; }
  c.ai.steerT = (c.ai.steerT ?? 0) - DT;
  if (c.ai.steerT <= 0 || !c.ai.dir) {
    c.ai.steerT = 0.1;
    const want = yawTo(c.pos, target); const side = c.ai.side ?? (c.uid % 2 ? 1 : -1);
    let yaw = want;
    for (const o of [0, 30, -30, 60, -60, 95, -95, 130]) {
      const g = want + o * side * DEG;
      if (!w.map.blocked(c.pos, g, Math.min(2.6 + c.radius, d), c.radius * 0.9, c.team)) { yaw = g; if (o) c.ai.side = Math.sign(o) * side; break; }
    }
    c.ai.dir = yaw;
  }
  if (c.ai.go == null) { c.ai.go = c.ai.dir; c.ai.pace = Math.min(speed, 1.5); } c.ai.go += angDiff(c.ai.go, c.ai.dir) * (1 - Math.exp(-11 * DT)); c.ai.pace += (speed - c.ai.pace) * (1 - Math.exp(-9 * DT));
  c.move.set(Math.sin(c.ai.go) * c.ai.pace, 0, Math.cos(c.ai.go) * c.ai.pace);
  return false;
}

const face = (c, t, k = 1 - Math.exp(-17 * DT)) => { c.yaw += angDiff(c.yaw, yawTo(c.pos, t.pos)) * k; };
const speedOf = (c) => c.def.stats.speed * c.stat('speed') * c.mods.speed * (c.ride ?? 1);

export function think(c, dt, w) {
  DT = dt;
  c.ai.face = false; if (c.def.premena && c.ai.awake) premena(c, w);
  if (c.busy) { if (c.stunT > 0) c.move.set(0, 0, 0); return; }
  if (c.team === 'hero') companion(c, dt, w); else enemy(c, dt, w);
}

// ---- spoločníci -----------------------------------------------------------
function companion(c, dt, w) {
  const h = w.hero, cfg = c.def.ai, far = dist2(c.pos, h.pos);
  if (c.pillion) { c.pos.copy(h.pos); c.yaw = h.yaw; c.move.set(0, 0, 0); return; }
  if (c.holdT > 0) { c.holdT -= dt; c.move.set(0, 0, 0); return; }
  if (c.goal) { steer(c, c.goal, speedOf(c) * 0.8, w, 0.7); return; }
  if (far > 34) { c.pos.set(h.pos.x - Math.sin(h.yaw) * 2.5, 0, h.pos.z - Math.cos(h.yaw) * 2.5); w.map.resolve(c.pos, c.radius); w.fx.burst(c.pos, '#ffffff', 10, { up: 2 }); return; }
  const R = ROZKAZY[cfg.role === 'pet' || cfg.role === 'escort' ? 'volne' : w.rozkaz] ?? ROZKAZY.volne;
  const target = far < R.far && cfg.role !== 'escort' ? vyber(c, h, w, R) : null;
  if (cfg.role === 'pet') {
    const hurt = w.allies(c).some((a) => !a.immortal && a.active && a.hp < a.maxHp * 0.5 && dist2(a.pos, c.pos) < 13);
    if (hurt && c.use('a2', {}, w)) return;
  }
  if (target) {
    const d = dist2(c.pos, target.pos) - target.radius, aim = { yaw: yawTo(c.pos, target.pos), target };
    c.ai.think = (c.ai.think ?? 0.3) - dt;
    if (c.ai.think <= 0) {
      c.ai.think = 0.22 + w.random() * 0.3;
      const crowd = w.foes(c).filter((e) => dist2(e.pos, target.pos) < 6).length;
      const low = c.hp < c.maxHp * R.low, close = d < 3;
      const order = [];
      if (c.def.abilities.defense && low) order.push('defense');
      if (c.def.abilities.super && (crowd >= 3 || target.def.boss) && c.def.abilities.super.type !== 'transform') order.push('super');
      if (low && c.def.abilities.bonus && w.random() < 0.3) order.push('bonus');
      if (w.random() < 0.55) order.push(w.random() < 0.5 ? 'a2' : 'a3');
      order.push('a1');
      for (const s of order) {
        const a = c.ability(s); if (!a) continue;
        const reach = s === 'defense' || s === 'bonus' ? 99 : a.type === 'nova' ? a.radius * 0.7 : a.type === 'smash' ? a.offset + a.radius * 0.6 : (a.range ?? 9) * 0.85;
        if (a.type === 'dashkick' && !close) continue;
        if (d < reach && c.use(s, aim, w)) return;
      }
    }
    if (R.pri && far > R.pri) { steer(c, h.pos, speedOf(c), w, 2); return; }
    if (d > cfg.keepDistance + 1 && !(R.pri && far > R.pri - 1)) { steer(c, target.pos, speedOf(c), w); return; }
    if (d < cfg.keepDistance - 3 && cfg.keepDistance > 4) {
      const away = new Vector3().copy(c.pos).sub(target.pos).setY(0).normalize().multiplyScalar(4).add(c.pos);
      steer(c, away, speedOf(c) * 0.8, w); return;
    }
    c.move.set(0, 0, 0); c.ai.face = true; face(c, target); return;
  }
  const w8 = c.ride ? 1.75 : R.pri ? 0.7 : 1, [ox, oz] = (c.slot ?? SLOTS[cfg.role].offset).map((q) => q * w8), s = Math.sin(h.yaw), k = Math.cos(h.yaw);
  const spot = { x: h.pos.x + ox * k + oz * s, z: h.pos.z - ox * s + oz * k };
  const d = dist2(c.pos, spot);
  if (d > 1.6 || c.ai.walking) {
    c.ai.walking = !steer(c, spot, speedOf(c) * Math.min(1.35, 0.45 + d / 5), w, 0.6);
  } else c.move.set(0, 0, 0);
}

// ---- nepriatelia ----------------------------------------------------------
function pickTarget(c, w) {
  let best = null, score = -Infinity;
  for (const h of w.foes(c)) {
    if (h.invisible) continue;
    const d = dist2(c.pos, h.pos);
    if (!c.ai.awake && d > c.def.aggro) continue;
    if (d > c.def.aggro * 2.4) continue;
    const s = (c.ai.threat?.get(h) ?? 0) * 0.6 - d * 2 + (h === c.ai.target ? 6 : 0) + (h.def.ai?.taunt ?? 1) * 4;
    if (s > score) { score = s; best = h; }
  }
  return best;
}

function enemy(c, dt, w) {
  c.ai.home ??= c.pos.clone();
  c.ai.pick = (c.ai.pick ?? 0) - dt;
  if (c.ai.pick <= 0 || !c.ai.target?.active || c.ai.target.invisible) { c.ai.pick = 0.4; c.ai.target = pickTarget(c, w); }
  // pod holým nebom nenaháňa donekonečna: priďaleko od domova sa otočí a cestou späť si nikoho nevšíma
  if (w.navrat && !c.def.boss) { const d = dist2(c.pos, c.ai.home); if (c.ai.spat ? d < 3 || (c.hitT > 0 && d < w.navrat * 0.7) : d > w.navrat) { c.ai.spat = !c.ai.spat; c.ai.awake = false; c.ai.threat?.clear?.(); } }
  const t = c.mier || c.ai.spat ? null : c.ai.target; // zmierený obor si nikoho nevšíma
  if (!t) {
    if (dist2(c.pos, c.ai.home) > 1.5) steer(c, c.ai.home, c.def.stats.speed * (c.ai.spat ? 0.8 : 0.45), w, 0.8); else c.move.set(0, 0, 0);
    return;
  }
  if (!c.ai.awake) {
    c.ai.awake = true;
    for (const o of w.chars) if (o.team === c.team && dist2(o.pos, c.pos) < 9) o.ai.awake = true;
    w.bus.emit(c.def.boss ? 'boss:engaged' : 'enemy:alert', { char: c });
  }
  if (c.def.phases) for (const [i, ph] of c.def.phases.entries()) if (c.hp / c.maxHp < ph.at && !(c.ai.phase > i)) {
    c.ai.phase = i + 1;
    if (ph.bark) w.bus.emit('bark', { who: c.voice, text: ph.bark });
    if (ph.summon) w.summon(c, ph.summon);
    if (ph.buff) c.addBuff(`phase${i}`, ph.buff, 9999);
    w.fx.ring(c.pos, 6, '#ff5030'); w.fx.shake(0.4); w.fx.sound(c.def.model === 'vespera' ? 'magic' : 'roar', c.pos);
  }
  const d = dist2(c.pos, t.pos) - t.radius, aim = { yaw: yawTo(c.pos, t.pos), target: t };
  const plan = rozkaz(c, t, d, w); if (c.busy) { if (!c.dash) c.move.set(0, 0, 0); return; }
  if (plan) { c.ai.wait = Math.max(c.ai.wait ?? 0, 0.15); if (plan.go) { const tam = steer(c, plan.go, speedOf(c) * plan.v, w, plan.stop); if (plan.tvar || tam) { c.ai.face = true; face(c, t); } } return; }
  c.ai.wait = (c.ai.wait ?? 0.3 + w.random() * 0.8) - dt;
  if (c.ai.wait <= 0 && Math.abs(angDiff(c.yaw, aim.yaw)) < 0.7) {
    const set = c.form?.abilities ?? c.def.abilities;
    for (const s of Object.keys(set).reverse()) {
      const a = set[s];
      if (!c.canUse(s) || (a.max && w.risen(c) >= a.max)) continue;
      const reach = a.type === 'melee' ? a.range * 0.85 : a.type === 'smash' ? a.offset + a.radius * 0.55 : ['nova', 'quake'].includes(a.type) ? a.radius * 0.6 : ['transform', 'raise', 'portals'].includes(a.type) ? 60 : a.range ?? 24;
      if (d > reach || (a.type === 'charge' && d < 5) || d < (a.min ?? 0) || (a.look === 'rock' && d < 7)) continue;
      if (a.type === 'projectile' && w.map.rayBlocked(c.pos, t.pos)) continue; if (['melee', 'smash', 'charge'].includes(a.type) && t.air && minie(t, c.pos.y + c.height) > 1.6) continue;
      c.use(s, aim, w); if (a.type === 'projectile' || a.type === 'volley') c.ai.vystrelil = true; c.ai.wait = c.lockT + (c.def.boss ? 0.35 : 0.3) + w.random() * (c.def.boss ? 0.4 : 0.7) + (0.5 - c.mods.skill) * (c.def.boss ? 0.3 : 0.6);
      c.move.set(0, 0, 0); return;
    }
  }
  const keep = c.form ? 0 : c.def.keepDistance ?? 0;
  if (keep) {
    const blind = w.map.rayBlocked(c.pos, t.pos);
    if (d > keep + 3 || blind) steer(c, t.pos, speedOf(c), w);
    else {
      c.ai.face = true; face(c, t);
      const g = aim.yaw + (d < keep - 3 ? Math.PI : (c.uid % 2 ? 1 : -1) * 1.5), v = speedOf(c) * (d < keep - 3 ? 0.8 : 0.35);
      if (w.map.blocked(c.pos, g, 1.5, c.radius, c.team)) c.move.set(0, 0, 0); else c.move.set(Math.sin(g) * v, 0, Math.cos(g) * v);
    }
  } else if (d > Math.max(1.1, (c.ability('a1').range ?? c.ability('a1').offset ?? 2) * 0.7)) steer(c, t.pos, speedOf(c), w);
  else { c.move.set(0, 0, 0); c.ai.face = true; face(c, t); }
}
