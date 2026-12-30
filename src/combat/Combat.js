import { Vector3 } from 'three';
import { dist2, yawTo, damp, angDiff } from '../core/math.js';
import { think } from './ai.js';
import { strela } from './abilities.js';
import { minie, spodok, stupaj, vrch } from './vyska.js';
import { kuli, rana, vyskaZony } from './zasah.js';
import { Spolu } from './spolu.js';
import { Majster } from './cesty.js';
import { Odraz } from './odraz.js';

const tmp = new Vector3();

/** Bojový svet: pohyb, zásahy, projektily a plošné efekty. Nezávisí od vykresľovania; vizuál rieši `fx`. */
export class Combat {
  constructor({ bus, fx, map, random = Math.random }) {
    this.bus = bus; this.fx = fx; this.map = map; this.random = random;
    this.chars = []; this.objects = []; this.hero = null; this.time = 0;
    this.enemyDamage = 1; this.rozkaz = 'volne'; this.spolu = new Spolu(this); this.majster = new Majster(this); this.odraz = new Odraz(this);
    bus.on?.('ability:used', ({ char, slot, ability }) => { this.odraz.zdvihol(char, slot); this.majster.pouzil(char, slot, ability); }); bus.on?.('enemy:killed', ({ source }) => this.majster.zabil(source));
  }

  clear() { for (const o of this.objects) { o.view?.remove(); o.zrus?.(); } this.objects = []; this.majster.horia.clear(); this.chars = this.chars.filter((c) => c.team === 'hero'); }
  add(c) { this.chars.push(c); this.map.ground(c.pos); return c; }
  /** Kto je hore na veži, na toho zdola nikto nedosiahne a ani on nebojuje. */
  foes(c) { return c.up ? [] : this.chars.filter((o) => o.team !== c.team && o.active && !o.immortal && !o.up); }
  allies(c) { return this.chars.filter((o) => o.team === c.team); }

  hit(src, dst, base, { knock = 0, stun = 0, color, from, mighty, y, a } = {}) {
    if (!dst.active || this.odraz.rana(src, dst, base)) return 0; base *= this.majster.pred(src, a); const R = y === undefined ? null : rana(src, dst, y, from ?? src.pos); if (R) base *= R.k;
    let dmg = src.damageOut(base) * (src.team === 'enemy' ? this.enemyDamage : 1) * (0.92 + this.random() * 0.16);
    const crit = src.team === 'hero' && (this.odraz.isty(src) || this.random() < 0.1);
    if (crit) dmg *= 1.6;
    // Meč zabudnutej prísahy: slabý nepriateľ padne na jednu ranu, silný na dve, boss na tri
    if (mighty) dmg = Math.max(dmg, dst.maxHp * (dst.def.boss ? 0.36 : dst.def.elite || dst.def.stats.hp >= 200 ? 0.55 : 1.05) / (1 - (dst.def.stats.armor ?? 0)));
    const dealt = dst.takeDamage(dmg, src, this, { stun });
    if (dealt <= 0) return 0;
    if (R?.zona === 'nohy') kuli(dst);
    if (knock && dst.dodgeT <= 0) { tmp.copy(dst.pos).sub(from ?? src.pos).setY(0); if (tmp.lengthSq() < 1e-4) tmp.set(0, 0, 1); dst.push(tmp.normalize(), knock); }
    const p = dst.pos.clone(); p.y = y ?? vyskaZony(dst, 'telo');
    const d = p.clone().sub(from ?? src.pos).setY(0); this.fx.impact(p, d.lengthSq() > 1e-4 ? d.normalize() : d.set(0, 0, 1), color ?? '#ffd0a0', Math.min(1.6, dealt / 45) + (crit ? 0.5 : 0), src === this.hero);
    if (src === this.hero || dst === this.hero) this.fx.text(dst, `${R?.text ? `${R.text} ` : ''}${Math.round(dealt)}`, dst === this.hero ? 'hurt' : crit || R?.zona === 'hlava' ? 'crit' : 'dmg');
    if (dst === this.hero) { this.fx.shake(Math.min(0.35, dealt / 70)); this.fx.sound('hurt', dst.pos); }
    const ai = dst.ai; if (dst.team === 'enemy') { ai.threat ??= new Map(); ai.threat.set(src, (ai.threat.get(src) ?? 0) + dealt * (src.def.ai?.taunt ?? 1)); ai.awake = true; }
    this.spolu.zasah(src, dst, a); this.majster.zasah(src, dst, a); return dealt;
  }

  /** Výbuch alebo úder o zem zasiahne aj do výšky, ale kto letí dosť vysoko, tomu neublíži. */
  area(src, p, r, dmg, opts = {}) {
    let n = 0; if (src.team === 'hero') this.rozbi?.zasah(p, r);
    for (const e of this.foes(src)) if (dist2(p, e.pos) - e.radius < r && minie(e, p.y + 0.4) < Math.max(1.3, r * 0.75)) { this.hit(src, e, dmg, { ...opts, from: p }); n++; }
    return n;
  }

  // ---- objekty vo svete -------------------------------------------------
  spawnObject(o) { this.objects.push(o); return o; }

  addProjectile(c, a, pos, dir) {
    const view = this.fx.projectile(a.look, a.size ?? 1, a.color);
    let left = a.range; const src = pos.clone();
    const boom = (o, p, target) => {
      if (a.splash) { this.area(c, p, a.splash, a.damage, { knock: a.knock ?? 3, color: a.color, a }); this.fx.explosion(p, a.splash, a.color); this.fx.sound('boom', p); }
      else if (target) this.hit(c, target, a.damage, { knock: a.knock ?? 1, stun: a.stun, color: a.color, a, y: p.y, from: src });
      o.done = true;
    };
    this.spawnObject({
      view, tick: (dt, o) => {
        if (o.stuck) {
          o.fuse -= dt;
          if (o.stuck.active) pos.copy(o.stuck.pos).setY(o.stuck.pos.y + o.stuck.height * 0.6);
          view.set(pos, dir);
          if (o.fuse <= 0) boom(o, pos);
          return;
        }
        const step = a.speed * dt; const n = Math.max(1, Math.ceil(step / 0.5));
        for (let i = 0; i < n && !o.done && !o.stuck; i++) {
          pos.addScaledVector(dir, step / n); left -= step / n; if (this.odraz.strela(c, a, pos)) { o.done = true; break; }
          const e = this.foes(c).find((f) => dist2(f.pos, pos) < f.radius + 0.35 * (a.size ?? 1) && minie(f, pos.y) < 0.12 + 0.2 * (a.size ?? 1));
          if (c.team === 'hero') this.rozbi?.bod(pos); const wall = this.map.solidAt(pos, c.team) || pos.y < this.map.heightAt(pos.x, pos.z);
          if (e || wall || left <= 0) {
            if (a.fuse) { o.stuck = e ?? { active: false }; o.fuse = a.fuse; this.fx.sound('hit', pos); }
            else { boom(o, pos, e); if (!e && !a.splash) this.fx.burst(pos, a.color, 5, { speed: 2 }); }
          }
        }
        view.set(pos, dir);
      },
    });
  }

  strela(c, a, t) { strela(c, a, t, this); }

  addBoomerang(c, a, pos, dir) {
    const view = this.fx.projectile('sword', 1, a.color); let gone = 0, back = false; const hits = new Set();
    c.swordOut = true;
    this.spawnObject({
      view, end: () => { c.swordOut = false; }, tick: (dt, o) => {
        if (!back) { pos.addScaledVector(dir, a.speed * dt); gone += a.speed * dt; if (gone > a.range || pos.y < this.map.heightAt(pos.x, pos.z) + 0.1 || this.map.solidAt(pos, c.team)) { back = true; hits.clear(); } }
        else { tmp.copy(c.pos).setY(c.pos.y + 1.2).sub(pos); const d = tmp.length(); if (d < a.speed * dt + 0.6) { o.done = true; } pos.addScaledVector(tmp.normalize(), a.speed * 1.15 * dt); }
        this.rozbi?.zasah(pos, a.radius * 0.6); for (const e of this.foes(c)) if (!hits.has(e) && dist2(e.pos, pos) < e.radius + a.radius && minie(e, pos.y) < 0.5) { hits.add(e); this.hit(c, e, a.damage, { knock: 2, color: a.color, a, y: Math.min(vrch(e), Math.max(spodok(e), pos.y)) }); this.fx.sound('hit', pos); }
        view.set(pos, dir);
      },
    });
  }

  addTornado(c, a, pos, dir) {
    const view = this.fx.tornado(a.radius, a.color); let t = a.duration, k = 0;
    this.spawnObject({
      view, tick: (dt, o) => {
        t -= dt; k -= dt; pos.addScaledVector(dir, a.speed * dt * Math.min(1, t)); this.map.ground(pos); view.set(pos, dir);
        for (const e of this.foes(c)) { const d = dist2(e.pos, pos); if (d < a.radius * 1.7 && !e.def.boss) { tmp.copy(pos).sub(e.pos).setY(0).normalize(); e.knock.addScaledVector(tmp, 26 * dt / e.scale); } }
        if (k <= 0) { k = a.tick; this.area(c, pos, a.radius, a.damage, { stun: 0.4, color: a.color, a }); }
        if (t <= 0) { this.area(c, pos, a.radius * 1.3, a.damage * 2, { knock: 13, color: a.color, a }); this.fx.smash(pos.clone(), a.radius * 1.3, a.color); o.done = true; }
      },
    });
  }

  addRain(c, a, pos) {
    const view = this.fx.rain(pos, a.radius, a.color, a.duration); let t = a.duration, k = 0.25;
    this.spawnObject({ view, tick: (dt, o) => { t -= dt; k -= dt; if (k <= 0) { k = a.tick; this.area(c, pos, a.radius, a.damage, { stun: 0.15, color: a.color, a }); this.fx.sound('hit', pos); } if (t <= 0) o.done = true; } });
  }

  addMeteor(c, a, pos, delay) {
    this.fx.telegraph(pos, a.radius, delay, a.color); let t = delay;
    const view = this.fx.projectile('fire', 1.8, a.color); const p = pos.clone(); const down = new Vector3(0, -1, 0);
    this.spawnObject({ view, tick: (dt, o) => { t -= dt; p.y = pos.y + Math.max(0, t) * 26; view.set(p, down); if (t <= 0) { this.area(c, pos, a.radius, a.damage, { knock: 6, color: a.color, a }); this.fx.explosion(pos, a.radius, a.color); this.fx.sound('boom', pos); this.fx.shake(0.2, pos); o.done = true; } } });
  }

  /** Fľaša letí oblúkom, rozbije sa a mláka po nej spomaľuje. */
  addFlask(c, a, from, to) {
    this.fx.telegraph(to, a.radius, a.fly, a.color); const view = this.fx.projectile('flasa', 1, a.color), p = from.clone(), last = from.clone(); let t = 0;
    this.spawnObject({ view, tick: (dt, o) => {
      t += dt; const u = Math.min(1, t / a.fly); last.copy(p); p.lerpVectors(from, to, u).setY(from.y + (to.y - from.y) * u + Math.sin(u * Math.PI) * 3.2); view.set(p, tmp.copy(p).sub(last).normalize()); if (u < 1) return; o.done = true;
      this.area(c, to, a.radius, a.damage, { knock: 2, color: a.color, a }); this.fx.puddle(to, a.radius * 1.15, a.pool, a.color); this.fx.sound('flasa', to); let left = a.pool, k = 0; this.spawnObject({ tick: (d2, q) => { left -= d2; k -= d2; if (left <= 0) q.done = true; if (k > 0) return; k = 0.25; for (const e of this.foes(c)) if (dist2(e.pos, to) < a.radius * 1.1 && !e.immortal && !e.hover) e.addBuff('mlaka', { speed: 0.55 }, 0.45, a.color); } });
    } });
  }

  /** Ruky z tieňa. Jedno zoslanie chytí každého najviac raz. */
  addHands(c, a, spots) {
    const caught = new Set();
    for (const [i, p] of spots.entries()) {
      let t = a.delay + i * 0.14; this.fx.telegraph(p, a.radius, t, a.color);
      this.spawnObject({ tick: (dt, o) => {
        t -= dt; if (t > 0) return; o.done = true; this.fx[a.look === 'kvet' ? 'flower' : 'hand'](p, a.radius * 0.85, a.color, 1.7); this.fx.sound('smash', p); this.fx.shake(0.14, p);
        for (const e of this.foes(c)) if (!caught.has(e) && dist2(p, e.pos) - e.radius < a.radius) { caught.add(e); this.hit(c, e, a.damage, { stun: a.stun, color: a.color, a, from: p }); }
      } });
    }
  }

  /** Portály okolo cieľa: mág do jedného vstúpi a z ostatných lietajú strely. */
  addPortals(c, a, target) {
    const spots = []; for (let i = 0; i < 30 && spots.length < a.count; i++) {
      const g = this.random() * Math.PI * 2, p = new Vector3(target.pos.x + Math.sin(g) * a.radius, 0, target.pos.z + Math.cos(g) * a.radius); this.map.resolve(p, 1); this.map.ground(p);
      if (dist2(p, target.pos) > 4 && !this.map.rayBlocked(target.pos, p) && spots.every((q) => dist2(p, q) > 4)) spots.push(p);
    }
    if (!spots.length) return; const D = a.duration;
    for (const p of [c.pos.clone(), ...spots]) this.fx.portal(p, yawTo(p, target.pos), a.color, D);
    let t = 0, k = 0.9, n = 0, moved = false;
    this.spawnObject({ tick: (dt, o) => {
      t += dt; k -= dt; if (t > D - 0.4 || !c.active) { o.done = true; return; }
      if (!moved && t > 0.45) { moved = true; this.fx.vanish(c.pos.clone(), a.color); c.pos.copy(spots[0]); c.dash = null; c.yaw = yawTo(c.pos, target.pos); this.fx.vanish(c.pos.clone(), a.color); }
      if (k <= 0 && target.active) { k = a.every; const p = spots[n++ % spots.length].clone(); p.y += 1.6; const d = target.pos.clone().setY(target.pos.y + target.height * 0.6).sub(p).normalize(); this.addProjectile(c, { ...a.shot, color: a.color }, p.addScaledVector(d, 0.6), d); this.fx.sound('magic', p); }
    } });
  }

  addQuake(c, a, pos, wait) {
    let t = -wait; const hit = new Set(), D = a.radius / a.speed;
    this.spawnObject({ tick: (dt, o) => {
      const before = t; t += dt; if (t < 0) return; if (before <= 0) { this.fx.quake(pos, a.radius, D, a.color); this.fx.sound('quake', pos); this.fx.shake(0.6, pos); }
      const R = t * a.speed; for (const e of this.foes(c)) if (!hit.has(e) && dist2(pos, e.pos) - e.radius < R) { hit.add(e); if (e.air && e.pos.y - this.map.heightAt(e.pos.x, e.pos.z) > 0.45) { this.fx.text(e, 'Preskok', 'info'); continue; } if (R - dist2(pos, e.pos) < 2.4) this.hit(c, e, a.damage, { knock: a.knock, stun: a.stun, color: a.color, a, from: pos }); }
      if (t >= D) o.done = true;
    } });
  }

  risen(c) { return this.chars.filter((o) => o.master === c && o.active).length; }
  /** Vyvolá padlých vojakov zo zeme; bez svojho pána sa rozpadnú. */
  raise(c, a) {
    const list = [], n = Math.min(a.count, (a.max ?? 99) - this.risen(c));
    for (let i = 0; i < n; i++) {
      const g = c.yaw + (i - (n - 1) / 2) * (a.count > 3 ? 0.9 : 1.2), ev = { type: a.unit, pos: new Vector3(c.pos.x + Math.sin(g) * a.radius, 0, c.pos.z + Math.cos(g) * a.radius) };
      this.bus.emit('enemy:summon', ev); const e = ev.char; if (!e) continue; e.master = c; e.riseT = 1.1; e.lockT = 1.1; this.fx.smash(e.pos.clone(), 1.5, a.color); list.push(e);
    }
    if (list.length) this.spawnObject({ tick: (dt, o) => { if (c.active) { if (list.every((e) => !e.active)) o.done = true; return; } o.done = true; for (const e of list) if (e.active) { e.hp = 0; e.die(c, this); } } });
  }

  addWall(c, a) {
    const cols = [];
    for (let i = 0; i < a.segments; i++) {
      const g = c.yaw + (i - (a.segments - 1) / 2) * 0.5;
      cols.push({ x: c.pos.x + Math.sin(g) * a.distance, z: c.pos.z + Math.cos(g) * a.distance, hx: 0.75, hz: 0.22, rot: g, h: 3, y: c.pos.y, team: c.team });
    }
    this.map.dynamic.push(...cols);
    const view = this.fx.wall(cols, a.color); let t = a.duration;
    this.spawnObject({ view, end: () => { this.map.dynamic = this.map.dynamic.filter((x) => !cols.includes(x)); }, tick: (dt, o) => { t -= dt; if (t <= 0) o.done = true; } });
  }

  summon(boss, { type, count }) {
    for (let i = 0; i < count; i++) {
      const g = (i / count) * Math.PI * 2 + 0.6;
      this.bus.emit('enemy:summon', { type, pos: new Vector3(boss.pos.x + Math.cos(g) * 5, 0, boss.pos.z + Math.sin(g) * 5) });
    }
  }

  // ---- krok simulácie ---------------------------------------------------
  tick(dt) {
    this.time += dt;
    for (const c of this.chars) {
      if (c.active && c.control === 'ai') think(c, dt, this);
      c.tick(dt, this);
      this.moveChar(c, dt);
    }
    for (const o of this.objects) o.tick(dt, o);
    this.majster.tick(dt); this.objects = this.objects.filter((o) => { if (o.done) { o.view?.remove(); o.end?.(); } return !o.done; });
    this.separate(dt);
    for (const c of this.chars) if (c.team === 'enemy' && c.dead) c.corpseT = (c.corpseT ?? 0) + dt;
    this.chars = this.chars.filter((c) => { if (c.corpseT > 4) { this.bus.emit('char:removed', { char: c }); return false; } return true; });
  }

  moveChar(c, dt) {
    const p = c.pos, ox = p.x, oz = p.z, oy = p.y, skace = c === this.hero && !c.up;
    if (c.active) {
      if (c.dash) {
        p.addScaledVector(c.dash.dir, c.dash.speed * dt); c.dash.t -= dt;
        if (c.dash.ram) for (const e of this.foes(c)) if (!c.dash.hit.has(e) && Math.abs(e.pos.y - p.y) < 1.5 + c.height && dist2(e.pos, p) < c.dash.ram.radius + e.radius) { c.dash.hit.add(e); this.hit(c, e, c.dash.ram.damage, { knock: c.dash.ram.knock }); }
        if (c.dash.t <= 0) c.dash = null;
      } else if (c.stunT <= 0) {
        const slow = c.lockT > 0 ? (c === this.hero ? 0.35 : 0) : 1;
        p.x += c.move.x * dt * slow; p.z += c.move.z * dt * slow;
        if (c.lockT <= 0 && c.move.lengthSq() > 0.05 && !c.ai.face) c.yaw += angDiff(c.yaw, Math.atan2(c.move.x, c.move.z)) * (1 - Math.exp(-12 * dt));
      }
    }
    p.x += c.knock.x * dt; p.z += c.knock.z * dt;
    c.knock.x = damp(c.knock.x, 0, 5, dt); c.knock.z = damp(c.knock.z, 0, 5, dt);
    this.map.resolve(p, c.radius, c.team, skace ? oy : undefined);
    if (skace) stupaj(c, dt, this, oy); else this.map.ground(p);
    c.speedNow = Math.hypot(p.x - ox, p.z - oz) / dt;
  }

  /** Spoločníci hrdinovi ustúpia a medzi sebou sa rozostúpia pozvoľna, aby nikto neposkakoval do strán. */
  separate(dt = 1 / 60) {
    const cs = this.chars, soft = 1 - Math.exp(-12 * dt);
    for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) {
      const a = cs[i], b = cs[j];
      if (!a.active || !b.active || a.pillion || b.pillion || (a.immortal !== b.immortal)) continue;
      const r = (a.radius + b.radius) * 0.95, dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, d = Math.hypot(dx, dz);
      if (d >= r || d < 1e-4) continue;
      const ally = a.team === b.team && a.team === 'hero', wa = ally && a === this.hero ? 0 : ally && b === this.hero ? 1 : a.def.boss ? 0.05 : b.def.boss ? 0.95 : a === this.hero ? 0.25 : b === this.hero ? 0.75 : 0.5, k = (r - d) / d * (ally ? soft : 1);
      a.pos.x -= dx * k * wa; a.pos.z -= dz * k * wa; b.pos.x += dx * k * (1 - wa); b.pos.z += dz * k * (1 - wa);
    }
  }

  /** Mäkké zameranie: najbližší nepriateľ v smere pohľadu. */
  softTarget(c, yaw, range = 26, cone = 1.0) {
    let best = null, score = Infinity;
    for (const e of this.foes(c)) {
      const d = dist2(c.pos, e.pos); if (d > range + e.radius) continue;
      const off = Math.abs(angDiff(yaw, yawTo(c.pos, e.pos)));
      if (off > cone && d > 3.5) continue;
      const s = d * (1 + off * 2.2); if (s < score) { score = s; best = e; }
    }
    return best;
  }
}
