import { Character } from '../combat/Character.js';
import { dist2 } from '../core/math.js';
import { roomAt } from '../world/route.js';
import { reached } from '../data/index.js';

/**
 * Sprievodný quest: vyslobodené postavy idú s hrdinom a treba ich doviesť do cieľovej oblasti.
 * Kým idú, v pravidelných vlnách na ne útočí ochranka. Omráčený zverenec po chvíli vstane, quest sa teda nedá pokaziť.
 */
export class Escort {
  constructor(game) { this.g = game; this.chars = []; this.t = 0; }
  get quest() { const g = this.g; return g.quests.data.side.find((q) => q.objective.type === 'escort' && q.zone === g.zone?.id && g.quests.side[q.id]?.state === 'active') ?? null; }
  get state() { return this.g.quests.side[this.quest?.id]; }
  npc(who) { return this.g.zone.def.npcs.find((n) => n.id === who); }

  /** Pred stavbou zóny: ak hrdina začína až pri cieli, ešte nevyvedených medzitým chytili a treba ich oslobodiť znova. */
  prepare() { const q = this.quest, s = this.state, g = this.g; if (!q || !s.free?.length) return; const a = g.zone.def.areas[q.objective.area], R = g.zone.def.rooms; if (roomAt(R, g.hero.pos) === roomAt(R, { x: a.pos[0], z: a.pos[1] })) s.free = []; }
  /** Po vstupe do zóny alebo načítaní sa k hrdinovi vrátia tí, ktorí už boli voľní. */
  enter() { const q = this.quest; if (!q) return; const s = this.state; s.free ??= []; s.out ??= []; s.n = s.out.length; this.t = q.objective.guards.first; for (const who of s.free) this.join(who, this.g.hero.pos); }
  clear() { for (const c of this.chars) this.g.dropView(c); const L = this.chars; this.g.combat.chars = this.g.combat.chars.filter((c) => !L.includes(c)); this.chars = []; }
  free(who, pos) { const s = this.state; if (!s || s.free.includes(who)) return; if (!s.free.length) this.t = this.quest.objective.guards.first; s.free.push(who); this.join(who, pos); this.g.bus.emit('bark', { who, text: this.quest.objective.lines[who] }); this.g.bus.emit('quest:update', {}); this.g.save(); }
  join(who, at) {
    const g = this.g, n = this.npc(who), i = this.chars.length, def = { ...g.data.allies.skret, name: n.name, model: n.model, scale: n.scale }, c = new Character(who, def, { team: 'hero', control: 'ai', mods: { hp: g.mods().party.hp } });
    c.slot = [[-1.3, -2.2], [1.3, -2.4], [-0.5, -3.4], [0.8, -3.6]][i % 4]; c.pos.set(at.x + (i % 2 ? 0.9 : -0.9), 0, at.z + 0.9); g.zoneMap.resolve(c.pos, c.radius); g.zoneMap.ground(c.pos); c.yaw = g.hero.yaw; g.view(c, def.model); g.combat.chars.push(c); this.chars.push(c);
  }
  tick(dt) {
    const q = this.quest; if (!q || !this.chars.length) return; const g = this.g, o = q.objective, s = this.state, rooms = g.zone.def.rooms, a = g.zone.def.areas[o.area], exit = { x: a.pos[0], z: a.pos[1] }, last = roomAt(rooms, exit);
    for (const c of [...this.chars]) {
      c.goal = c.active && roomAt(rooms, c.pos) === last ? exit : null; if (!c.active || dist2(c.pos, exit) > a.r) continue;
      g.dropView(c); this.chars.splice(this.chars.indexOf(c), 1); g.combat.chars = g.combat.chars.filter((x) => x !== c); s.free = s.free.filter((x) => x !== c.id); s.out.push(c.id); g.fx.burst(c.pos, '#a8ff80', 26, { up: 5 }); g.addNpcs(); g.bus.emit('escort:out', { quest: q, who: c.id }); g.save();
    }
    if (!this.chars.length) return;
    this.t -= dt; if (this.t > 0) return; const G = o.guards; this.t = G.every; const alive = g.combat.chars.filter((c) => c.group === G.group && c.active).length, here = roomAt(rooms, g.hero.pos);
    if (alive >= G.max || here === last) return; const spots = G.points.map(([x, z]) => ({ x, z, d: Math.hypot(x - g.hero.pos.x, z - g.hero.pos.z) })).filter((p) => roomAt(rooms, p) === here && p.d > 9).sort((x, y) => x.d - y.d); if (!spots.length) return;
    const n = Math.min(G.size, G.max - alive); for (let i = 0; i < n; i++) { const p = spots[Math.min(i >> 1, spots.length - 1)], e = g.spawnEnemy(G.units[Math.floor(Math.random() * G.units.length)], p.x + (i % 2) * 1.4, p.z, G.group); e.ai.awake = true; e.ai.target = this.chars[i % this.chars.length]; g.fx.dust(e.pos.clone(), 1, 8); }
    g.audio.play('horn'); this.said = (this.said ?? -1) + 1; if (this.said % 2 === 0) g.bus.emit('bark', { who: 'pirri', text: o.warn[(this.said / 2) % o.warn.length] });
  }
  /** Kam má ísť hráč: k najbližšiemu väzňovi, alebo s oslobodenými von. */
  target() {
    const q = this.quest; if (!q || !reached(this.g.quests.step, q.requires)) return null; const g = this.g, h = g.hero.pos, rooms = g.zone.def.rooms, rest = g.props.filter((p) => p.tag === q.objective.tag && !p.used), room = roomAt(rooms, h);
    if (!this.chars.length && !['predhradie', 'dolne', 'temnica'].includes(room)) return null; if (rest.length) { const p = rest.reduce((b, x) => (dist2(h, x) < dist2(h, b) ? x : b)); return { x: p.x, z: p.z, h: 2.4, beam: 1 }; }
    const a = g.zone.def.areas[q.objective.area]; return { x: a.pos[0], z: a.pos[1], beam: 1 };
  }
}
