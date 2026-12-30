import { dist2 } from '../core/math.js';
import { naraz } from '../world/kit.js';
import { Street, makeHome } from '../world/home.js';

/** Domy, do ktorých sa dá vojsť: dvere, spoločníci čakajúci pred nimi a jedna vec, ktorá sa dá vnútri spraviť. */
export class Homes {
  constructor(game) { this.g = game; this.list = []; this.now = null; }
  enter() { naraz(this.po()); }
  *po() { const g = this.g; this.list = []; for (const h of g.zone.def.homes ?? []) { this.list.push(makeHome(h, g.zoneMap, g.scene, g.zone.lights)); yield; } if (!this.list.length) return; this.street = new Street(g.scene); yield* this.street.postav(this.list); for (const h of this.list) if (h.locked && (h.c.kuzlo ? g.flags[h.c.kuzlo] : g.usedProps[`zamok:${h.c.id}`])) h.unlock(); }
  clear() { for (const h of this.list) h.remove(); this.street?.remove(); this.street = null; this.list = []; this.now = null; }
  of(id) { return this.list.find((h) => h.c.id === id); }
  /** Vidno do domu, kde NPC býva? Zvonku ho cez zatvorené dvere ani neosloviť. */
  sees(n) { return !n.home || !!this.of(n.home)?.shown; }
  reach(n) { return (n.home ?? null) === (this.now?.c.id ?? null); }
  /** Zámok na dverách sa páči rovnako ako komora. */
  door(h) { const g = this.g; g.treasure.pick({ c: { hard: h.c.locked }, x: h.outside.x, z: h.outside.z, onOpen: () => { h.unlock(); g.usedProps[`zamok:${h.c.id}`] = true; g.audio.play('gate', h.outside, 0.4); g.bus.emit('home:unlocked', { home: h.c.id }); g.save(); } }); }
  solid(p) { const L = this.list; for (let i = 0; i < L.length; i++) if (L[i].solid(p)) return true; return false; }
  near(t) {
    const h = this.now, g = this.g; for (const q of this.list) if (q.locked && q.shown) { const d = dist2(g.hero.pos, q.outside); if (d < 2 && q.c.kuzlo) t(d, { label: 'Vziať za kľučku', go: () => g.bus.emit('home:kuzlo', { home: q.c.id }) }); else if (d < 2) t(d, { label: `Zamknuté. Odomknúť šperhákom (${g.bag.picks})`, go: () => this.door(q) }); }
    if (!h?.c.label || g.fighting || g.usedProps[`dom:${h.c.id}`]) return; const d = dist2(g.hero.pos, h); if (d < 2.6) t(d * 0.6, { label: h.c.label, go: () => this.act(h) });
  }
  /** Účinok je v dátach domu: odpočinok, posilnenie alebo pár mincí, ktoré sa dajú nájsť iba raz. */
  act(h) {
    const g = this.g, e = h.c.effect, H = g.hero; if (e.heal) { for (const c of g.party) if (c.active) { c.hp = c.maxHp; c.mana = c.maxMana; } g.fx.healing(H.pos.clone(), '#ffd98a'); g.audio.play('purr', null, 0.4); }
    if (e.buff) { H.addBuff('dom', e.buff, e.time, e.color); g.fx.burst(H.pos.clone().setY(H.pos.y + 1), e.color, 26, { up: 4 }); g.audio.play(e.sound ?? 'buff'); }
    if (e.coins) { g.usedProps[`dom:${h.c.id}`] = true; g.bag.coins += e.coins; if (e.picks) g.bag.picks += e.picks; g.coins(e.coins, H); g.save(); }
    g.hud.toast(h.c.name, e.text);
  }
  tick(dt) {
    const g = this.g, H = g.hero.pos; let now = null; for (const h of this.list) { if (!h.shown && Math.hypot(H.x - h.x0, H.z - h.z0) > 20) continue; if (h.locked && h.c.kuzlo && g.flags[h.c.kuzlo]) h.unlock(); if (h.update(dt, H)) g.audio.play('creak', h.outside, 0.7); if (h.inside) now = h; }
    if (now !== this.now) { this.now = now; this.t = 0; if (now) g.bus.emit('home:enter', { home: now.c.id }); }
    // partia počká vonku, Pirri ide všade; v boji sa pravidlo ruší
    const wait = now && !g.fighting; let i = 0; for (const c of g.party) { if (c === g.hero || c.immortal) continue; if (wait) { c.goal = now.seat(i++); c.doorstep = true; } else if (c.doorstep) { c.goal = null; c.doorstep = false; } }
    if (now && (this.t += dt) > 1.4) { this.t = 0; const p = g.party.find((c) => c.immortal); if (p && dist2(p.pos, H) > 4.5) { const q = now.porch(); p.pos.set(q.x, 0, q.z); g.zoneMap.ground(p.pos); } }
  }
}
