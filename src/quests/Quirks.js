import { dist2, yawTo } from '../core/math.js';

/** Drobnosti sveta: pradenie Pirri, chrápanie vojaka Pištu a Gadinova prilba, ktorá patrí iba do boja. */
export class Quirks {
  constructor(game) { this.g = game; this.snoreT = 2; }
  get cfg() { return this.g.data.life; }
  get cat() { return this.g.party?.find((c) => c.immortal); }

  // ---- Pirri ----------------------------------------------------------------
  near(t) { const g = this.g, h = g.hero, p = this.cat; if (!p?.active || h.form || h.ride || g.fighting || g.wedding.here || (h.idleT ?? 0) < 0.7) return; const d = dist2(p.pos, h.pos); if (d < 2.4) t(3.05, { at: p, label: 'Pohladkať Pirri', go: () => this.stroke() }); }
  /** Pradenie vylieči celú partiu. Kým si Pirri oddýchne, dá sa hladkať iba tak, pre radosť. */
  stroke() {
    const g = this.g, h = g.hero, p = this.cat, C = this.cfg.pirri, heal = g.time >= (this.ready ?? 0), n = (g.life.pirri = (g.life.pirri ?? 0) + 1); h.yaw = h.vy = yawTo(h.pos, p.pos); p.yaw = yawTo(p.pos, h.pos); h.poseT2 = 2.4; h.pose2 = 'pet'; p.holdT = 3.2; g.audio.play('purr', p.pos, 1); for (let i = 0; i < 7; i++) g.romance.add({ pos: p.pos }, null, i * 0.16);
    if (!heal) { g.bus.emit('bark', { ...C.more[n % C.more.length], now: true }); return; }
    this.ready = g.time + C.rest; for (const c of g.party) if (c.active) { c.hp = c.maxHp; c.mana = c.maxMana; } g.fx.healing(h.pos.clone(), '#ffb0d8'); g.audio.play('buff'); g.hud.toast('Celá partia je vyliečená', 'Pirri pradie'); g.bus.emit('bark', { ...(n === 1 ? C.first : C.heal[n % C.heal.length]), now: true }); g.save();
  }

  // ---- prilba ---------------------------------------------------------------
  /** Boj sa začal: prilba je hneď na hlave. Dole ide až chvíľu po poslednom údere. */
  helm(c, r, dt) { if (!r.parts?.helm) return; const g = this.g; if (g.fighting || g.boss || c.anim || c.hitT > 0) c.helmT = 2.5; else c.helmT = Math.max(0, (c.helmT ?? 0) - dt); if (r.mask(c.helmT > 0) && r.maskOnce) g.audio.play('clank', c.pos, 0.5); r.maskOnce = true; }

  // ---- Pišta ----------------------------------------------------------------
  tick(dt) { const g = this.g; if ((this.snoreT -= dt) > 0) return; const n = g.npcs.find((x) => x.pose === 'sleep' && !x.talking); this.snores = (this.snores || 3 + Math.floor(Math.random() * 3)) - 1; this.snoreT = this.snores ? 4.2 + Math.random() * 1.6 : 24 + Math.random() * 30; if (n && dist2(n.pos, g.hero.pos) < 15 && !g.fighting) g.audio.play('chrapanie', n.pos, 0.55); }
}
