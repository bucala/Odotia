import { dist2 } from '../core/math.js';
import { BOS } from '../world/pribytky.js';

const ID = 'bosorka';
/** Vnútro domu Fatamorgany: dvere strážené kúzlom, bublajúci kotlík a list s pečaťou siedmich hviezd. */
export class DomBosorky {
  constructor(game) { this.g = game; this.t = 0; }
  get cfg() { return this.g.data.life.witch.dom; }
  bind(b) { b.on('home:kuzlo', () => { const g = this.g; g.audio.play('vanish', null, 0.5); if (g.time > (this.ticho ?? -1)) { this.ticho = g.time + 6; g.tell('bark', { ...this.cfg.zamok, now: true }); } }); b.on('home:enter', ({ home }) => { const g = this.g; if (home !== ID || g.flags.bosorka_vstup) return; g.flags.bosorka_vstup = true; g.tell('bark', { ...this.cfg.vstup }); g.save(); }); }
  enter() { this.ticho = -1; this.dom = null; }
  clear() { this.dom = null; }
  /** Bod v dome podľa jeho pôdorysu. */
  bod([a, b]) { const [x, z, yaw] = this.dom.c.pos, r = yaw * Math.PI / 180; return { x: x + a * Math.cos(r) + b * Math.sin(r), z: z - a * Math.sin(r) + b * Math.cos(r) }; }
  get tu() { const h = this.g.homes.now; if (h?.c.id !== ID) return false; if (this.dom !== h) { this.dom = h; this.stol = this.bod(BOS.stol); this.kotol = this.bod(BOS.kotol); } return true; }
  tick(dt) { if (!this.tu || (this.t -= dt) > 0) return; const g = this.g, k = this.kotol; this.t = 0.7 + Math.random() * 0.8; const p = g.hero.pos.clone().set(k.x, g.zoneMap.heightAt(k.x, k.z) + 0.75, k.z); g.fx.burst(p, '#8aff4a', 4, { up: 1.4 }); g.audio.play('bubble', p, 0.35); }
  near(t) { if (!this.tu || this.g.fighting) return; const d = dist2(this.g.hero.pos, this.stol); if (d < 1.9) t(d * 0.5, { label: 'Prečítať list s pečaťou', go: () => this.list() }); }
  list() { const g = this.g; g.dialogue.play('bosorka_list', () => { g.flags.list_radu = true; g.save(); }, this.cfg.list); }
}
