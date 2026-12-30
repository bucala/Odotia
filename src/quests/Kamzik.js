import { angDiff, yawTo } from '../core/math.js';
import G from '../data/gladiotia.json' with { type: 'json' };
import { Critter } from './Critter.js';

/** Kamzík uteká presne od hrdinu; ak je košiar približne v tom smere, stočí sa k nemu. Zaseknutý si na chvíľu zvolí inú stranu. */
export class Kamzik extends Critter {
  get side() { if (this.obid) return this.obid; const [x, z] = G.kamziky.kosiar, d = angDiff(yawTo(this.g.hero.pos, this.pos), yawTo(this.pos, { x, z })); return Math.abs(d) < 1.15 ? d * 0.85 : 0; }
  set side(v) { this.obid = Math.abs(v) > 1.15 ? v : 0; if (this.obid) this.obidT = 0.9; }
  tick(dt) { if (this.obidT > 0 && (this.obidT -= dt) <= 0) this.obid = 0; super.tick(dt); }
}
