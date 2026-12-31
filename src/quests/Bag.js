import { lad } from '../core/ladenie.js';
import { rng } from '../core/math.js';
import { bonus } from './Dielna.js';

const pickN = (list, n, r) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, n); };
/** Z uloženej hry berie iba celé čísla; poškodený alebo cudzí súbor nesmie priniesť nič iné. */
const cisla = (o, max) => Object.fromEntries(Object.entries(o ?? {}).filter(([, n]) => Number.isInteger(n) && n > 0).map(([k, n]) => [k, Math.min(n, max)]));
const between = ([a, b], r) => a + Math.floor(r() * (b - a + 1));

/** Vak hrdinu: mince, šperháky, výbava a truhlice. Rozloženie truhlíc sa odvodí zo semienka, ukladá sa preto len ono. */
export class Bag {
  constructor(items, zones, hero, saved) {
    this.cfg = items; this.zones = zones; this.hero = hero; const all = Object.keys(items.list).filter((id) => items.list[id].hero === hero), first = (slot) => all.find((id) => items.list[id].slot === slot && items.list[id].tier === 0);
    this.all = all; this.seed = saved?.seed ?? Math.floor(Math.random() * 1e9); this.coins = saved?.coins ?? items.start.coins; this.picks = saved?.picks ?? items.start.picks; this.done = saved?.done ?? {}; this.lvl = cisla(saved?.lvl, 3); this.mat = { ruda: 0, byliny: 0, ...cisla(saved?.mat, 9999) }; this.elix = cisla(saved?.elix, 99); this.pas = typeof saved?.pas === 'string' ? saved.pas : null;
    this.on = { weapon: first('weapon'), outfit: first('outfit'), spell: first('spell') }; for (const s in this.on) if (this.valid(saved?.on?.[s], s)) this.on[s] = saved.on[s];
    this.items = [...new Set([...Object.values(this.on), first('weapon'), first('outfit'), first('spell'), ...(saved?.items ?? []).filter((id) => all.includes(id))])]; this.chests = this.layout();
  }
  valid(id, slot) { return this.all.includes(id) && this.cfg.list[id].slot === slot; }
  get(id) { return this.cfg.list[id]; }
  /** Rozmiestnenie: odomknuté truhlice voľne po mape, zamknuté v komorách. Každá oblasť dostane aspoň jednu z oboch. */
  layout() {
    const c = this.cfg.chests, r = rng(this.seed % 2147483647 || 1), spread = (key, n) => { const by = Object.entries(this.zones).filter(([, z]) => z[key]?.length).map(([zone, z]) => pickN(z[key].map((p, i) => ({ zone, i, x: p[0], z: p[1], yaw: p[2] })), 99, r)); const out = by.map((l) => l.shift()); out.push(...pickN(by.flat(), n - out.length, r)); return out.slice(0, n); };
    const loot = (t) => pickN(this.all.filter((id) => this.cfg.list[id].tier === t && !this.cfg.list[id].gift), 99, r), low = loot(1), top = loot(3);
    const open = spread('chests', c.open).map((p, i) => ({ ...p, id: `${p.zone}:t${p.i}`, item: low[i] ?? null, coins: between(c.coins, r) * (low[i] ? 1 : 2), picks: low[i] ? i % 3 === 0 ? 1 : 0 : 2 }));
    return [...open, ...spread('vaults', c.locked).map((p, i) => ({ ...p, id: `${p.zone}:k${p.i}`, locked: true, hard: i % 3, item: top[i] ?? null, coins: between(c.rich, r), picks: 0 }))];
  }
  in(zone) { return this.chests.filter((c) => c.zone === zone); }
  opened(c) { return !!this.done[c.id]; }
  unlocked(c) { return !c.locked || !!this.done[`${c.id}:zamok`]; }
  unlock(c) { this.done[`${c.id}:zamok`] = true; }
  open(c) { if (this.opened(c) || !this.unlocked(c)) return null; this.done[c.id] = true; if (c.item && this.items.includes(c.item)) c = { ...c, item: null, coins: c.coins + (c.locked ? 60 : 25) }; this.coins += c.coins; this.picks += c.picks; if (c.item) this.add(c.item); return c; }
  add(id) { if (!this.items.includes(id)) this.items.push(id); }
  equip(id) { const it = this.get(id); if (!it || !this.items.includes(id) || !this.valid(id, it.slot)) return false; this.on[it.slot] = id; return true; }
  buyPick() { const p = this.cfg.shop.pick; if (this.coins < p) return false; this.coins -= p; this.picks++; return true; }
  /** Všetko zhorí: ostane len základná výbava, naučené kúzla a prázdny mešec. Otvorené truhlice ostanú otvorené. Vráti zoznam strát. */
  burn() { const base = this.all.filter((id) => this.cfg.list[id].tier === 0 || this.cfg.list[id].slot === 'spell' && this.items.includes(id)), at = (s) => base.find((id) => this.cfg.list[id].slot === s), lost = { items: this.items.filter((id) => !base.includes(id)), coins: this.coins, picks: this.picks }; this.items = [...base]; this.on = { ...this.on, weapon: at('weapon'), outfit: at('outfit') }; this.coins = 0; this.picks = 0; for (const id of lost.items) delete this.lvl[id]; this.mat = { ruda: 0, byliny: 0 }; this.elix = {}; return lost; }
  /** Súčin bonusov z nasadenej výbavy. */
  mod(stat) { return Object.values(this.on).reduce((v, id) => v * (this.get(id).mods[stat] ?? 1), 1) * bonus(this, stat); }
  /** Silnejšia zbraň berie viac many. */
  get cost() { return 1 + this.get(this.on.weapon).tier * 0.06; }
  /** Holubia zbroj vie hrdinu uniesť. */
  get wings() { return this.on.outfit.endsWith('_holubia'); }
  get abilities() { return { ...this.get(this.on.weapon).abilities, ...this.get(this.on.spell).abilities }; }
  get look() { return { weapon: this.on.weapon, outfit: this.on.outfit }; }
  drop(def, r = Math.random) { const d = this.cfg.drops, n = Math.round((def.boss ? d.boss : def.elite ? d.elite : def.xp < 10 ? (r() < 0.4 ? 1 : 0) : between(d.coins, r)) * lad('odmeny', 'mince')); this.coins += n; return n; }
  save() { return { seed: this.seed, coins: this.coins, picks: this.picks, items: this.items, on: this.on, done: this.done, lvl: this.lvl, mat: this.mat, elix: this.elix, pas: this.pas }; }
}
