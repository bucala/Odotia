import { dist2 } from '../core/math.js';

/** Katov dom na dolnom nádvorí hradu: boj s vojakmi pred domom, hádanka na padacích dverách a pivnica, v ktorej sa skrýva Blažej. */
export class Kat {
  constructor(game) { this.g = game; this.clear(); }
  get cfg() { return this.g.data.life.kat; }
  get state() { return this.g.quests.side.s_kat?.state; }
  get active() { return this.state === 'active'; }
  clear() { this.on = false; }
  get inside() { const g = this.g; return g.zone?.id === this.cfg.zona && g.homes.now?.c.id === this.cfg.dom; }
  /** Krok úlohy pre zoznam úloh. */
  get text() { const F = this.g.flags, U = this.cfg.ulohy; return !this.active ? null : F.kat_dvere ? U.dole : F.kat_boj ? U.dvere : this.on ? U.boj : null; }
  tick() {
    const g = this.g; if (!this.active || g.zone.id !== this.cfg.zona) return; if (g.flags.kat_hotovo) { g.bus.emit('flag:set', { flag: 'kat_hotovo' }); return; } if (g.flags.kat_boj) return;
    if (!this.on) { const [x, z] = this.cfg.miesto, H = g.hero.pos; if (Math.hypot(H.x - x, H.z - z) > 7) return; this.on = true; g.checkpoint.set(this.cfg.navrat[0], 0, this.cfg.navrat[1]); g.spawnGroup(this.cfg.skupina); g.bus.emit('bark', { ...this.cfg.vojak }); g.hud.quest(); return; }
    if (!g.combat.chars.some((c) => c.group === this.cfg.skupina && c.active)) { g.raise('kat_boj'); g.audio.play('levelup'); g.hud.quest(); g.save(); }
  }
  near(t) {
    const g = this.g, [x, z] = this.cfg.padacie; if (!this.inside || g.fighting || !g.flags.kat_boj) return; const d = dist2(g.hero.pos, { x, z }); if (d < 2.6) t(d * 0.5, g.flags.kat_dvere ? { label: 'Zostúpiť do pivnice', go: () => this.down() } : { label: 'Preskúmať padacie dvere', go: () => this.ask() });
  }
  /** Pokusov je neobmedzene: po zlej odpovedi sa dvere spýtajú znova. */
  ask() { const g = this.g; g.dialogue.play('kat_hadanka', () => { if (!g.flags.kat_dvere) return this.ask(); g.audio.play('gate'); g.hud.quest(); g.save(); }); }
  down() { this.g.travel('pivnica'); }
}
