import { dist2, yawTo } from '../core/math.js';

const ME = 'tmar_tien';
/** Tmar v pozadí príbehu. Občas stojí v diaľke a po priblížení zmizne; v poslednom boji ho prekrikujú tí, ktorým klamal. */
export class Shadow {
  constructor(game) { this.g = game; this.clear(); }
  get cfg() { return this.g.data.shadow; }
  get seen() { return (this.g.life.shadow ??= {}); }
  clear() { this.n = null; this.at = null; this.wait = 0; this.voices = null; }
  tick(dt) { if (this.g.boss?.id === 'tmar') this.chorus(dt); else { this.voices = null; this.watch(dt); } }

  /** Postava v diaľke: objaví sa raz v danom úseku príbehu. */
  watch(dt) {
    const g = this.g, h = g.hero.pos;
    if (this.n) { this.n.yaw0 = yawTo(this.n.pos, h); this.left -= dt; if (dist2(this.n.pos, h) < 9 || this.left < 0) this.leave(this.left > 0); return; }
    if ((this.wait -= dt) > 0) return; this.wait = 0.5; if (g.boss || g.flags.final || g.homes.now) return; const S = g.quests.step, s = this.cfg.sightings.find((x) => x.zone === g.zone.id && !this.seen[x.id] && S >= g.data.stepOf(x.from) && S <= g.data.stepOf(x.to)); if (!s) return;
    const at = { x: s.pos[0], z: s.pos[1] }, d = dist2(at, h); if (d < 15 || d > 60) return; this.at = s; this.left = 90; this.n = g.addNpc({ id: ME, name: 'Postava v kapucni', model: 'tmar', pos: [at.x, at.z, s.yaw], scale: 1.15, silent: true }, at); g.fx.vanish(this.n.pos.clone(), '#8a60ff');
  }
  leave(close) { const g = this.g, n = this.n, p = n.pos.clone(); this.n = null; this.seen[this.at.id] = true; g.fx.vanish(p, '#8a60ff'); g.audio.play('vanish', p); g.dropNpc(n); if (close) g.bus.emit('bark', { who: 'sepot', text: this.at.text }); g.save(); }

  /** Boj s Tmarom: ušetrení kričia pravdu a zraňujú ho, zavrhnutých si privolá on. */
  chorus(dt) {
    const g = this.g, T = g.boss, F = (l) => l.filter((v) => !v.flag || g.flags[v.flag]); if (!T.active) return; if (!this.voices) { const v = F(this.cfg.voices), l = F(this.cfg.lost).map((x) => ({ ...x, lost: true })); this.voices = []; while (v.length || l.length) { if (v.length) this.voices.push(v.shift()); if (l.length) this.voices.push(l.shift()); if (v.length) this.voices.push(v.shift()); } this.next = 9; }
    if ((this.next -= dt) > 0 || !this.voices.length || g.dialogue.active) return; this.next = 9.5; const v = this.voices.shift(), H = g.hero;
    if (v.lost) { g.bus.emit('bark', { who: 'tmar', text: v.text, now: true }); g.combat.summon(T, { type: 'tien', count: 2 }); return; }
    g.bus.emit('bark', { who: v.who, text: v.text, now: true }); if (v.do === 'heal') { for (const c of g.party) if (c.active) { c.hp = Math.min(c.maxHp, c.hp + c.maxHp * 0.3); g.fx.healing(c.pos.clone(), '#9ae8ff'); } g.audio.play('buff'); return; }
    const p = T.pos.clone(); g.fx.pillar(p, 1.6, '#ffe6a0', 1, 14); g.fx.ring(p, 5, '#ffe6a0', 0.7); g.fx.shake(0.3, p); g.audio.play('bell', p); T.stunT = Math.max(T.stunT, 0.9); T.hp = Math.max(1, T.hp - T.maxHp * 0.05); g.fx.text(T, Math.round(T.maxHp * 0.05), 'crit');
  }
}
