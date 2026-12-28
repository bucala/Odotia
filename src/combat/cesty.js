import cfg from '../data/cesty.json' with { type: 'json' };
import { dist2 } from '../core/math.js';
import { silny } from './spolu.js';

export const cestyPre = (hero) => cfg[hero] ?? [];
const uzly = (hero) => cestyPre(hero).flatMap((c) => c.uzly);
/** Naučené uzly, ktoré v hre naozaj sú. */
export const mam = (hero, ma) => uzly(hero).filter((u) => ma?.[u.id]);
/** Dá sa uzol teraz kúpiť? Vráti dôvod, prečo nie, alebo null. */
export function preco(hero, ma, body, id) {
  const C = cestyPre(hero).find((c) => c.uzly.some((u) => u.id === id)); if (!C) return 'nic'; const i = C.uzly.findIndex((u) => u.id === id), u = C.uzly[i]; if (ma?.[id]) return 'mam';
  if (i && !ma?.[C.uzly[i - 1].id]) return 'poradie'; if (u.majster && mam(hero, ma).some((x) => x.majster)) return 'jedno'; return body < u.cena ? 'body' : null;
}
/** Súčin vlastností z naučených uzlov. */
export const nasob = (hero, ma, stat) => mam(hero, ma).reduce((v, u) => v * (u.mods?.[stat] ?? 1), 1);
/** Schopnosti s úpravami z ciest. Pôvodné údaje ostanú nedotknuté; čo schopnosť nemá, to sa jej nepridá. */
export function uprav(hero, ma, abilities) {
  const out = { ...abilities }; for (const u of mam(hero, ma)) for (const [slot, P] of Object.entries(u.patch ?? {})) { const a = out[slot]; if (!a) continue; const b = (out[slot] = { ...a }); for (const [k, v] of Object.entries(P)) if (typeof b[k] === 'number') b[k] = Math.round((b[k] * (v.x ?? 1) + (v.plus ?? 0)) * 1000) / 1000; } return out;
}
export const vratit = (hero, ma) => mam(hero, ma).reduce((n, u) => n + u.cena, 0);

/** Majstrovstvá: posledný uzol cesty mení to, čo sa deje v boji. */
export class Majster {
  constructor(w) { this.w = w; this.id = null; this.n = 0; this.horia = new Map(); this.oko = 0; }
  /** Základná rana môže byť pred zásahom znásobená. */
  pred(src, a) { if (this.id !== 'rana' || src !== this.w.hero || !a || silny(src, a)) return 1; this.n = (this.n + 1) % 4; return this.n ? 1 : 3; }
  zasah(src, dst, a) {
    const w = this.w; if (src !== w.hero || !a || !dst.active) return;
    if (this.id === 'poziar' && !this.horia.has(dst)) this.horia.set(dst, { n: 4, t: 0.6, d: Math.max(4, a.damage * 0.14) });
    if (this.id === 'oko' && silny(src, a) && w.time > this.oko && w.random() < 0.5) { this.oko = w.time + 0.4; const f = w.foes(src).filter((e) => e !== dst && dist2(e.pos, dst.pos) < 8).sort((x, y) => dist2(x.pos, dst.pos) - dist2(y.pos, dst.pos))[0]; if (f) { w.fx.lightning(dst.pos.clone().setY(dst.pos.y + 1), f.pos.clone().setY(f.pos.y + 1), '#9a9cff'); w.fx.sound('zap', f.pos); w.hit(src, f, 24, { stun: 0.4, color: '#9a9cff' }); } }
  }
  zabil(src) { if (this.id !== 'popravca' || src !== this.w.hero) return; const c = src.cooldowns.a2; if (c) c.t = 0; src.addBuff('popravca', { damage: 1.25 }, 5, '#ff9a6a'); }
  pouzil(c, slot, a) {
    const w = this.w; if (c !== w.hero || c.form) return; const druz = w.chars.filter((x) => x.team === 'hero' && x !== c && x.active && !x.immortal && dist2(x.pos, c.pos) < 12);
    if (this.id === 'hradba' && slot === 'defense') for (const x of druz) x.addBuff('hradba', { block: 0.6 }, (a.duration ?? 3) + 1, '#a9cfff');
    if (this.id === 'koruna' && slot === 'defense') for (const x of druz) { x.shield = Math.max(x.shield, x.maxHp * 0.35); x.shieldT = a.duration ?? 6; }
    if (this.id === 'koruna' && slot === 'super') for (const x of [c, ...druz]) { x.heal(x.maxHp * 0.25); w.fx.healing(x.pos.clone(), '#ffe9a8'); }
  }
  tick(dt) { for (const [e, o] of this.horia) { if (!e.active || o.n <= 0) { this.horia.delete(e); continue; } if ((o.t -= dt) > 0) continue; o.t = 0.6; o.n--; const w = this.w; w.fx.fire(e.pos, 0.5, 6, '#ff8a3a', { up: 3 }); w.hit(w.hero, e, o.d, { color: '#ff8a3a' }); } }
}
