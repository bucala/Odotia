import { Critter } from './Critter.js';

/** Divá zver Čarovného lesa. Nedá sa zraniť, iba pozorovať; zavčas pred hrdinom utečie. */
export class Wild {
  constructor(game) { this.g = game; this.list = []; }
  get cfg() { return this.g.data.life.zver; }
  enter(id) { const g = this.g; if (id !== 'les') return; const lake = (x, z) => g.zoneMap.heightAt(x, z) < -0.9; for (const { n, ...c } of this.cfg.stada) for (let i = 0; i < n; i++) this.list.push(new Critter(g, { ...c, scale: (c.scale ?? 1) * (0.9 + Math.random() * 0.16), pool: lake })); }
  clear() { for (const c of this.list) c.dispose(); this.list = []; }
  tick(dt) {
    const g = this.g; for (const c of this.list) c.tick(dt); const s = (g.life.zver ??= []); for (const c of this.list) { const l = this.cfg.vidim[c.model]; if (!l || s.includes(c.model) || g.fighting || !c.group.visible || c.pos.distanceTo(g.hero.pos) > 20) continue; s.push(c.model); g.bus.emit('bark', l); break; }
  }
  view(dt) { for (const c of this.list) c.view(dt); }
}
