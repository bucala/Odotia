import { dist2 } from '../core/math.js';
import cfg from '../data/spolu.json' with { type: 'json' };

/** Základný útok dvojicu nespojí, musí to byť silnejší úder. */
export const silny = (c, a) => !!a && a.id !== c.ability('a1')?.id;
export const dvojica = (a, b) => cfg.dvojice[[a, b].sort().join('+')] ?? null;

/** Spoločné útoky dvojíc. Prvý silný úder cieľ označí, silný úder iného hrdinu ho využije. Pri každom je hráč. */
export class Spolu {
  constructor(w) { this.w = w; this.znak = new WeakMap(); this.oddych = {}; }
  zasah(src, dst, a) {
    const w = this.w; if (src.team !== 'hero' || dst.team === 'hero' || !silny(src, a)) return null; const z = this.znak.get(dst);
    if (z && z.kto !== src && w.time - z.t <= cfg.okno && (src === w.hero || z.kto === w.hero)) {
      const D = dvojica(src.id, z.kto.id); if (D && !(this.oddych[D.id] > w.time)) { this.znak.delete(dst); this.oddych[D.id] = w.time + cfg.oddych; this[D.id](D, w.hero, dst); w.fx.text(dst, D.nazov, 'spolu'); w.bus.emit('spolu', { id: D.id, prvy: z.kto, druhy: src }); return D.id; }
    }
    if (!dvojica(src.id, src === w.hero ? w.chars.find((c) => c !== w.hero && dvojica(src.id, c.id))?.id : w.hero?.id)) return null;
    if (dst.active && (!z || z.kto === src || w.time - z.t > cfg.okno)) { this.znak.set(dst, { kto: src, t: w.time }); dst.addBuff('znak', {}, cfg.okno, src.def.accent); }
    return null;
  }
  vichrica(D, h, e) {
    const w = this.w, p = e.pos.clone(), view = w.fx.tornado(D.radius * 0.8, D.color), smer = p.clone().set(0, 0, 1); let t = D.trvanie, k = 0; w.fx.explosion(p, D.radius * 0.7, D.color); w.fx.sound('boom', p); w.fx.shake(0.35, p);
    w.spawnObject({ view, tick: (dt, o) => {
      t -= dt; k -= dt; view.set(p, smer); for (const f of w.foes(h)) { const dx = p.x - f.pos.x, dz = p.z - f.pos.z, d = Math.hypot(dx, dz); if (d < D.radius * 1.6 && d > 0.3 && !f.def.boss) { f.knock.x += dx / d * 24 * dt / f.scale; f.knock.z += dz / d * 24 * dt / f.scale; } }
      if (k <= 0) { k = D.tick; w.area(h, p, D.radius, D.damage, { stun: 0.3, color: D.color }); w.fx.fire(p, D.radius * 0.6, 14, D.color, { up: 5 }); } if (t <= 0) o.done = true;
    } });
  }
  hrom(D, h, e) {
    const w = this.w, bol = new Set(); let at = e, od = e.pos.clone().setY(e.pos.y + 7);
    for (let i = 0; i < D.skokov && at; i++) { const p = at.pos.clone().setY(at.pos.y + at.height * 0.6); w.fx.lightning(od, p, D.color); bol.add(at); w.hit(h, at, D.damage * (1 - i * 0.12), { stun: D.stun, color: D.color }); od = p; at = w.foes(h).filter((f) => !bol.has(f) && dist2(f.pos, p) < D.radius).sort((a, b) => dist2(a.pos, p) - dist2(b.pos, p))[0]; }
    w.fx.sound('zap', e.pos); w.fx.sound('smash', e.pos); w.fx.shake(0.4, e.pos);
  }
  zovretie(D, h, e) { const w = this.w; w.fx.smash(e.pos.clone(), D.radius, D.color); w.fx.sound('smash', e.pos); w.fx.shake(0.35, e.pos); w.hit(h, e, D.damage, { stun: D.stun, color: D.color }); if (e.active) e.addBuff('krehky', { krehky: D.krehky }, D.trvanie, D.color); }
}
