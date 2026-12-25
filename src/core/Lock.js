import { clamp } from './math.js';

/** Obtiažnosti: koľko západiek, aký široký je správny uhol a ako rýchlo šperhák praská. */
export const LEVELS = [{ name: 'Obyčajný zámok', pins: 2, sweet: 9, near: 42, wear: 0.85 }, { name: 'Majstrovský zámok', pins: 3, sweet: 7, near: 36, wear: 1.05 }, { name: 'Kráľovský zámok', pins: 3, sweet: 5.5, near: 30, wear: 1.25 }];

/**
 * Zámok so západkami. Hráč nastaví uhol šperháka (−90 až 90°) a napína valec.
 * Čím bližšie je k správnemu uhlu, tým ďalej sa valec otočí. Kde sa zasekne, tam sa šperhák chveje a láme.
 */
export class Lock {
  constructor(hard = 0, random = Math.random) { this.cfg = LEVELS[clamp(hard, 0, LEVELS.length - 1)]; this.random = random; this.pin = 0; this.angle = 0; this.turn = 0; this.health = 1; this.shake = 0; this.open = false; this.last = 0; this.aim(); }
  /** Ďalšia západka nikdy nie je tesne pri predošlej. */
  aim() { let a; do a = -80 + this.random() * 160; while (Math.abs(a - this.last) < 25); this.goal = this.last = a; }
  move(deg) { if (!this.open && this.health > 0) this.angle = clamp(this.angle + deg, -90, 90); }
  get off() { return Math.abs(this.angle - this.goal); }
  /** Ako ďaleko sa valec pri tomto uhle dá otočiť. */
  get limit() { const o = this.off, c = this.cfg; return o <= c.sweet ? 1 : clamp(1 - (o - c.sweet) / c.near, 0.06, 0.94); }
  /** Vráti udalosť: 'pin', 'open', 'break' alebo null. */
  tick(dt, tension) {
    this.shake = Math.max(0, this.shake - dt * 5); if (this.open || this.health <= 0) return null;
    if (!tension) { this.turn = Math.max(0, this.turn - dt * 2.6); return null; }
    const lim = this.limit; this.turn = Math.min(lim, this.turn + dt * 1.15);
    if (this.turn >= 1) { this.pin++; this.turn = 0; if (this.pin >= this.cfg.pins) { this.open = true; return 'open'; } this.aim(); return 'pin'; }
    if (this.turn >= lim - 1e-6) { this.shake = 1; this.health -= dt * this.cfg.wear * (0.55 + (1 - lim) * 0.9); if (this.health <= 0) { this.health = 0; return 'break'; } }
    return null;
  }
  /** Nový šperhák; už otvorené západky ostávajú. */
  renew() { this.health = 1; this.turn = 0; this.angle = 0; }
}
