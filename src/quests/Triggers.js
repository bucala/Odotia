/** Dátové spúšťače: { on, match, count, cooldown, step, unlessFlag, repeat, do }. */
export class Triggers {
  constructor({ data, bus, game }) { this.data = data; this.game = game; this.done = {}; this.n = {}; this.cd = {}; bus.on('*', (d, type) => this.fire(type, d)); }
  tick(dt) { for (const k in this.cd) this.cd[k] -= dt; }
  fire(type, d) { if (type === 'ability:ready' && this.game.wedding?.on) return;
    for (const t of this.data) {
      if (t.on !== type || this.done[t.id] || this.cd[t.id] > 0 || (t.unlessFlag && this.game.flags[t.unlessFlag]) || (t.step && this.game.quests.current?.id !== t.step)) continue;
      if (type === 'ability:ready' && d.char !== this.game.hero) continue;
      if (t.match && Object.entries(t.match).some(([k, v]) => d[k] !== v)) continue;
      this.n[t.id] = (this.n[t.id] ?? 0) + 1; if (this.n[t.id] < (t.count ?? 1)) continue;
      if (t.cooldown) this.cd[t.id] = t.cooldown; else if (!t.repeat) this.done[t.id] = true;
      this.game.run(t.do);
    }
  }
}
