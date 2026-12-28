import { Character } from '../combat/Character.js';
import { yawTo } from '../core/math.js';
import dalej from '../data/dalej.json' with { type: 'json' };
import { reached } from '../data/index.js';

/** Čo sa má stať, keď hrdina vojde na miesto: rozhodne voľba, ktorú spravil skôr. */
export const nasledok = (L, kraj, miesto, step, flags) => L.find((n) => n.kraj === kraj && n.miesto === miesto && !flags[`n_${n.id}`] && reached(step, n.od) && n.ked.every((f) => flags[f])) ?? null;

/** Voľby s následkami: zachránení pomôžu, zradia alebo splatia dlh. Údaje sú v dalej.json. */
export class Nasledky {
  constructor(game) { this.g = game; this.druzi = []; this.caka = null; }
  bind(b) { b.on('area:enter', ({ area }) => { this.skus(area); }); b.on('flag:set', ({ flag }) => { const d = dalej.splatky[flag]; if (d) this.dar(d); }); }
  clear() { const L = this.druzi; if (L.length) { for (const c of L) this.g.dropView(c); this.g.combat.chars = this.g.combat.chars.filter((c) => !L.includes(c)); } this.druzi = []; this.caka = null; }
  skus(area) { const g = this.g; if (!g.zone) return; const n = nasledok(dalej.nasledky, g.zone.id, area, g.quests.step, g.flags); if (n) this.caka = n; }
  /** Čaká na pokojnú chvíľu, aby neprerušil boj ani rozhovor. */
  tick() { const g = this.g; if (!this.caka || g.fighting || g.dialogue.active || g.boss || g.quests.busy || g.moving) return; const n = this.caka; this.caka = null; this.spusti(n); }
  spusti(n) {
    const g = this.g; if (g.flags[`n_${n.id}`]) return; g.raise(`n_${n.id}`); if (n.priznak) g.raise(n.priznak); g.hud.toast(...n.titul); for (const l of n.slova) g.tell('bark', l); if (n.spojenec) this.spojenec(n.spojenec); if (n.dar) this.dar(n.dar);
    (n.prepad ?? []).forEach((t, i) => { const a = g.hero.yaw + (i - 1) * 0.7, p = g.hero.pos, e = g.spawnEnemy(t, p.x + Math.sin(a) * 11, p.z + Math.cos(a) * 11, 'nasledok'); e.ai.awake = true; g.fx.dust(e.pos.clone(), 1, 8); }); g.audio.play(n.prepad ? 'horn' : 'quest'); g.save();
  }
  dar(d) { const g = this.g; if (d.mince) { g.bag.coins += d.mince; g.coins(d.mince, g.hero); } if (d.picks) g.bag.picks += d.picks; if (d.ruda || d.byliny) g.ext.najdi({ ruda: d.ruda, byliny: d.byliny }, g.hero.pos); if (d.lieci) for (const c of g.party) if (c.active) c.heal(c.maxHp); }
  /** Dočasný spojenec: bojuje na strane hrdinu, kým sa neodíde z oblasti. */
  spojenec(id) {
    const g = this.g, S = dalej.spojenci[id], z = g.data.enemies[S.z]; if (this.druzi.some((c) => c.id === id)) return; const M = g.mods().party, def = { ...z, name: S.meno, boss: false, phases: undefined, downT: 7, stats: { ...z.stats, hp: S.hp, speed: Math.max(5, z.stats.speed) }, ai: { role: S.drzi ? 'ranged' : 'tank', engageRange: 16, keepDistance: S.drzi, taunt: 1.4 } }, c = new Character(id, def, { team: 'hero', control: 'ai', mods: { hp: M.hp, damage: M.damage } });
    c.slot = S.posun; c.pos.set(g.hero.pos.x + S.posun[0], 0, g.hero.pos.z + S.posun[1]); g.zoneMap.resolve(c.pos, c.radius); g.zoneMap.ground(c.pos); c.yaw = yawTo(c.pos, g.hero.pos); g.view(c, def.model); g.combat.chars.push(c); this.druzi.push(c); g.fx.burst(c.pos.clone().setY(1), '#ffe6a0', 20, { up: 4 });
  }
}
