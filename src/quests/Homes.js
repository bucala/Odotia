import { dist2 } from '../core/math.js';
import { makeHome } from '../world/home.js';

/** Domy, do ktorých sa dá vojsť: dvere, spoločníci čakajúci pred nimi a jedna vec, ktorá sa dá vnútri spraviť. */
export class Homes {
  constructor(game) { this.g = game; this.list = []; this.now = null; }
  enter() { const g = this.g; this.list = (g.zone.def.homes ?? []).map((h) => makeHome(h, g.zoneMap, g.scene, g.zone.lights)); }
  clear() { for (const h of this.list) h.remove(); this.list = []; this.now = null; }
  solid(p) { for (const h of this.list) if (h.solid(p)) return true; return false; }
  near(t) { const h = this.now, g = this.g; if (!h || g.fighting || g.usedProps[`dom:${h.c.id}`]) return; const d = dist2(g.hero.pos, h); if (d < 2.6) t(d * 0.6, { label: h.c.label, go: () => this.act(h) }); }
  /** Účinok je v dátach domu: odpočinok, posilnenie alebo pár mincí, ktoré sa dajú nájsť iba raz. */
  act(h) {
    const g = this.g, e = h.c.effect, H = g.hero; if (e.heal) { for (const c of g.party) if (c.active) { c.hp = c.maxHp; c.mana = c.maxMana; } g.fx.healing(H.pos.clone(), '#ffd98a'); g.audio.play('purr', null, 0.4); }
    if (e.buff) { H.addBuff('dom', e.buff, e.time, e.color); g.fx.burst(H.pos.clone().setY(H.pos.y + 1), e.color, 26, { up: 4 }); g.audio.play(e.sound ?? 'buff'); }
    if (e.coins) { g.usedProps[`dom:${h.c.id}`] = true; g.bag.coins += e.coins; if (e.picks) g.bag.picks += e.picks; g.coins(e.coins, H); g.save(); }
    g.hud.toast(h.c.name, e.text);
  }
  tick(dt) {
    const g = this.g, H = g.hero.pos; let now = null; for (const h of this.list) { if (dist2(H, h.outside) > 26) continue; if (h.update(dt, H)) g.audio.play('creak', h.outside, 0.7); if (h.inside) now = h; }
    if (now !== this.now) { this.now = now; this.t = 0; if (now) g.bus.emit('home:enter', { home: now.c.id }); }
    // partia počká vonku, Pirri ide všade; v boji sa pravidlo ruší
    const wait = now && !g.fighting; let i = 0; for (const c of g.party) { if (c === g.hero || c.immortal) continue; if (wait) { c.goal = now.seat(i++); c.doorstep = true; } else if (c.doorstep) { c.goal = null; c.doorstep = false; } }
    if (now && (this.t += dt) > 1.4) { this.t = 0; const p = g.party.find((c) => c.immortal); if (p && dist2(p.pos, H) > 4.5) { const q = now.porch(); p.pos.set(q.x, 0, q.z); g.zoneMap.ground(p.pos); } }
  }
}
