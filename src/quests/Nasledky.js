import { Character } from '../combat/Character.js';
import { yawTo } from '../core/math.js';
import dalej from '../data/dalej.json' with { type: 'json' };
import { reached } from '../data/index.js';

/** Čo sa má stať, keď hrdina vojde na miesto: rozhodne voľba, ktorú spravil skôr. */
export const nasledok = (L, kraj, miesto, step, flags) => L.find((n) => n.kraj === kraj && n.miesto === miesto && !flags[`n_${n.id}`] && reached(step, n.od) && n.ked.every((f) => flags[f])) ?? null;

/** Na svadbu, k Rádu ani do prístavu po príbehu už s hrdinom nejde. */
const BEZ_NEHO = new Set(['svadba', 'rad', 'pristav']);
/** Voľby s následkami: zachránení pomôžu, zradia alebo splatia dlh. Údaje sú v dalej.json. */
export class Nasledky {
  constructor(game) { this.g = game; this.druzi = []; this.caka = null; }
  bind(b) { b.on('area:enter', ({ area }) => { this.skus(area); }); b.on('quest:complete', ({ quest }) => { for (const c of [...this.druzi]) if (dalej.spojenci[c.id].do === quest.id) this.prec(c); }); b.on('boss:engaged', ({ char }) => { if (char.id === 'tmar') this.tmar = char; }); b.on('flag:set', ({ flag }) => { const d = dalej.splatky[flag]; if (d) this.dar(d); }); }
  clear() { const L = this.druzi; if (L.length) { for (const c of L) this.g.dropView(c); this.g.combat.chars = this.g.combat.chars.filter((c) => !L.includes(c)); } this.druzi = []; this.caka = null; this.odchod = null; this.lucka = 0; this.tmar = null; }
  /** Radko má svoj čas a kým mu nevyprší, ide s hrdinom aj do ďalších oblastí. */
  enter(id) { if (this.radko && !BEZ_NEHO.has(id)) this.spojenec('radko'); else this.riadky(); const g = this.g, n = dalej.nasledky.find((x) => x.spojenci && x.kraj === id && g.flags[`n_${x.id}`]); if (n && g.quests.current?.id === n.do) for (const s of n.spojenci) this.spojenec(s); }
  get radko() { const g = this.g, r = g.life.radko; return r && !r.prec && !g.life.epilog ? r : null; }
  /** Radko v družine: pri mene mu beží zvyšný čas. */
  riadky() { const g = this.g; if (g.party) g.hud.setParty(g.hero, [...g.party.filter((c) => c !== g.hero), ...(this.radko ? this.druzi.filter((c) => c.id === 'radko') : [])]); }
  /** Beží iba počas hrania: v rozhovore, pauze a na obrazovkách sa krok hry nevolá. Rozlúčka počká na koniec boja. */
  cas(dt) {
    const g = this.g, r = this.radko, o = this.odchod; if (this.idu?.length) for (const x of [...this.idu]) if ((x.t -= dt) <= 0) { this.idu.splice(this.idu.indexOf(x), 1); if (g.npcs.includes(x.n)) { g.fx.dust(x.n.pos.clone(), 1, 14); g.dropNpc(x.n); } } if (o && (o.t -= dt) <= 0) { g.fx.dust(o.n.pos.clone(), 1, 14); g.dropNpc(o.n); this.odchod = null; }
    if (this.lucka > 0) { if (g.fighting || (this.lucka -= dt) > 0) return; this.odid(); return; } if (!r || g.moving) return; const c = this.druzi.find((x) => x.id === 'radko'); if (!c) return;
    r.t = Math.max(0, r.t - dt); c.cas = Math.ceil(r.t); if (r.t > 0 || g.fighting || g.boss || g.quests.busy || c.downT > 0) return; r.prec = true; const l = dalej.rozlucka.radko; g.tell('bark', l); this.lucka = 3 + l.text.length * 0.062; g.save();
  }
  /** Faraón, ktorému hrdina nechal strážcov pri studniach, sa ozve v boji s Tmarom a raz ho zasiahne slnkom. */
  pozdrav() {
    const g = this.g, c = this.tmar, T = dalej.tmar; if (!c || !g.flags[T.priznak]) return; if (!c.active) { this.tmar = null; return; } if (c.hp > c.maxHp * T.pod || g.dialogue.active || c.form) return; this.tmar = null; for (const l of T.slova) g.tell('bark', l);
    const n = Math.min(c.hp - 1, c.maxHp * T.podiel); c.hp -= n; c.stunT = Math.max(c.stunT, T.omracenie); g.fx.pillar(c.pos.clone(), 2, '#ffd27a', 2, 24); g.fx.supernova(c.pos.clone(), 5, '#ffd27a'); g.fx.text(c, `${Math.round(n)}`, 'crit'); g.audio.play('nova'); g.fx.shake(0.4);
  }
  /** Spojenec poďakuje mlčky a odíde. */
  prec(c) { const g = this.g; this.druzi = this.druzi.filter((x) => x !== c); g.combat.chars = g.combat.chars.filter((x) => x !== c); const a = yawTo(g.hero.pos, c.pos), n = g.addNpc({ id: c.id, name: c.def.name, model: c.def.model, silent: true, speed: 4.5, path: [[c.pos.x + Math.sin(a) * 24, c.pos.z + Math.cos(a) * 24]], pos: [c.pos.x, c.pos.z, a * 57.3] }, c.pos); g.dropView(c); (this.idu ??= []).push({ n, t: 5 }); }
  odid() {
    const g = this.g, c = this.druzi.find((x) => x.id === 'radko'); this.lucka = 0; if (!c) return; this.druzi = this.druzi.filter((x) => x !== c); g.combat.chars = g.combat.chars.filter((x) => x !== c); g.dropView(c); const a = yawTo(g.hero.pos, c.pos), n = g.addNpc({ id: 'radko', name: 'Radko', model: 'lukostrelec', silent: true, speed: 5, path: [[c.pos.x + Math.sin(a) * 26, c.pos.z + Math.cos(a) * 26]], pos: [c.pos.x, c.pos.z, a * 57.3] }, c.pos); this.odchod = { n, t: 4.5 }; this.riadky();
  }
  skus(area) { const g = this.g; if (!g.zone) return; const n = nasledok(dalej.nasledky, g.zone.id, area, g.quests.step, g.flags); if (n) this.caka = n; }
  /** Čaká na pokojnú chvíľu, aby neprerušil boj ani rozhovor. Spojenci sľúbení do bitky prídu priamo do nej, po nej by už bolo neskoro. */
  tick(dt = 0) { this.cas(dt); this.pozdrav(); const g = this.g; if (!this.caka || ((g.fighting || g.boss) && !this.caka.spojenci) || g.dialogue.active || g.quests.busy || g.moving) return; const n = this.caka; this.caka = null; this.spusti(n); }
  spusti(n) {
    const g = this.g; if (g.flags[`n_${n.id}`]) return; g.raise(`n_${n.id}`); if (n.priznak) g.raise(n.priznak); g.hud.toast(...n.titul); for (const l of n.slova) g.tell('bark', l); if (n.spojenec) { if (n.sekund) g.life.radko = { t: n.sekund }; this.spojenec(n.spojenec); } for (const id of n.spojenci ?? []) this.spojenec(id); if (n.dar) this.dar(n.dar);
    (n.prepad ?? []).forEach((t, i) => { const a = g.hero.yaw + (i - 1) * 0.7, p = g.hero.pos, e = g.spawnEnemy(t, p.x + Math.sin(a) * 11, p.z + Math.cos(a) * 11, 'nasledok'); e.ai.awake = true; g.fx.dust(e.pos.clone(), 1, 8); }); g.audio.play(n.prepad ? 'horn' : 'quest'); g.save(); this.skus(n.miesto); // na tom istom mieste môže čakať aj ďalší
  }
  dar(d) { const g = this.g; if (d.mince) { g.bag.coins += d.mince; g.coins(d.mince, g.hero); } if (d.picks) g.bag.picks += d.picks; if (d.ruda || d.byliny) g.ext.najdi({ ruda: d.ruda, byliny: d.byliny }, g.hero.pos); if (d.lieci) for (const c of g.party) if (c.active) c.heal(c.maxHp); }
  /** Dočasný spojenec: bojuje na strane hrdinu, kým sa neodíde z oblasti. Radko odchádza podľa času. */
  spojenec(id) {
    const g = this.g, S = dalej.spojenci[id], z = g.data.enemies[S.z]; if (this.druzi.some((c) => c.id === id)) return; const M = g.mods().party, def = { ...z, name: S.meno, kratko: S.kratko, boss: false, phases: undefined, downT: 7, stats: { ...z.stats, hp: S.hp, speed: Math.max(5, z.stats.speed) }, ai: { role: S.drzi ? 'ranged' : 'tank', engageRange: 16, keepDistance: S.drzi, taunt: 1.4 } }, c = new Character(id, def, { team: 'hero', control: 'ai', mods: { hp: M.hp, damage: M.damage } });
    c.slot = S.posun; c.pos.set(g.hero.pos.x + S.posun[0], 0, g.hero.pos.z + S.posun[1]); g.zoneMap.resolve(c.pos, c.radius); g.zoneMap.ground(c.pos); c.yaw = yawTo(c.pos, g.hero.pos); g.view(c, def.model); g.combat.chars.push(c); this.druzi.push(c); if (id === 'radko' && this.radko) { c.cas = Math.ceil(this.radko.t); this.riadky(); } g.fx.burst(c.pos.clone().setY(1), '#ffe6a0', 20, { up: 4 });
  }
}
