import test from 'node:test';
import assert from 'node:assert/strict';
import * as data from '../src/data/index.js';
import tajne from '../src/data/secrets.json' with { type: 'json' };
import items from '../src/data/items.json' with { type: 'json' };
import { EventBus } from '../src/core/EventBus.js';
import { STEPS } from '../src/core/prenos.js';
import { Bag } from '../src/quests/Bag.js';
import { Abyss } from '../src/quests/Abyss.js';
import { Drak } from '../src/quests/Drak.js';
import { Combat } from '../src/combat/Combat.js';
import { Character } from '../src/combat/Character.js';
import { scaling } from '../src/combat/difficulty.js';
import { CollisionMap } from '../src/world/CollisionMap.js';

const noop = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : noop), apply: () => noop, set: () => true }), { characters, enemies, quests, difficulty } = data;
/** Súboj s Ballrokom na konci príbehu. Hrdina iba stojí a bije základným útokom, družina bojuje sama. */
function suboj(id, flags, sek) {
  let seed = 7; const bus = new EventBus(), w = new Combat({ bus, fx: noop, map: new CollisionMap({ bounds: { r: 26 } }), random: () => (seed = (seed * 16807) % 2147483647) / 2147483647 }), log = []; bus.on('bark', (l) => log.push(l.text));
  const party = ['gadin', 'mussuh', 'belle'].map((k) => { const c = new Character(k, characters[k], { team: 'hero', control: k === id ? 'player' : 'ai', mods: { damage: 2, hp: 2.2 } }); w.chars.push(c); return c; }), hero = party.find((c) => c.id === id); w.hero = hero; const m = scaling(difficulty, quests.main.length - 4, quests.main.length, true), b = new Character('ballrok', enemies.ballrok, { team: 'enemy', mods: m }); b.pos.set(0, 0, -8); w.add(b); hero.pos.set(0, 0, 6);
  const g = { data: { secrets: tajne }, zone: { id: tajne.abyss.to }, zoneMap: { ground() {} }, combat: w, party, hero, flags, bus, state: 'play', time: 0, fx: noop, audio: noop, hud: noop, prog: { points: 0 }, bag: { on: { spell: 'm_k_drak' }, coins: 0 }, tell: (e, l) => log.push(l.text), raise(f) { flags[f] = true; }, gainXp() {}, dropView() {}, save() { g.ulozene = true; }, travel: (z) => { g.kam = z; } }, a = new Abyss(g); let min = 1;
  if (id === 'mussuh') hero.abilities = { ...hero.def.abilities, ...items.list.m_k_drak.abilities };
  for (let i = 0; i < sek * 30 && !a.done; i++) { g.time += 1 / 30; for (const c of party) { c.hp = c.maxHp; c.downT = 0; } if (b.active && !hero.busy) { const yaw = Math.atan2(b.pos.x - hero.pos.x, b.pos.z - hero.pos.z); hero.yaw = yaw; if (!hero.form && hero.cooldownOf('super') <= 0) hero.use('super', { yaw, target: b }, w); else hero.use('a1', { yaw, target: b }, w); hero.move.set(Math.sin(yaw) * 5, 0, Math.cos(yaw) * 5); } w.tick(1 / 30); a.tick(1 / 30); min = Math.min(min, b.hp / b.maxHp); }
  if (process.env.CAS) console.log(id, JSON.stringify(flags), a.t.toFixed(1), min.toFixed(3), a.end); return { a, b, g, log, min };
}
for (const id of ['gadin', 'mussuh', 'belle']) test(`${id}: s drakom sa Ballrok dá zahnať pod lávu, ale nie hneď`, () => {
  const { a, g, log } = suboj(id, { drak: true }, 200); assert.ok(g.flags.ballrok_zahnany, 'zahnaný'); assert.equal(a.end, null); assert.ok(a.t > 40 && a.t < tajne.abyss.drak.after, `${a.t}`); assert.ok(g.ulozene && g.bag.coins > 0); assert.ok(log.includes(tajne.abyss.drak.boli.text)); assert.ok(!g.combat.chars.some((c) => c.id === 'ballrok')); for (let i = 0; i < 100; i++) a.tick(0.1); assert.equal(g.kam, tajne.abyss.zone);
});
test('bez draka je Ballrok neporaziteľný ako predtým', () => { const { a, g, min } = suboj('gadin', {}, 100); assert.ok(!g.flags.ballrok_zahnany); assert.notEqual(a.end, null); assert.ok(min > 0.2); });
test('dračia rana ostane: keď drak zhasne, Ballrok neklesne nižšie ani sa nevylieči', () => {
  const { a, g, b } = suboj('gadin', { drak: true }, 1), M = g.party[1], H = b.maxHp; a.dalsi = 1e9; b.hp = H * 0.2; a.sDrakom(0.1, b, g.hero); assert.equal(b.hp, H * tajne.abyss.heal.at); M.form = {}; b.hp = H * 0.3; assert.equal(a.sDrakom(0.1, b, g.hero), false); M.form = null; b.hp = H * 0.1; a.sDrakom(0.1, b, g.hero); assert.equal(b.hp, H * 0.3);
});
test('drak: rozohraná hra oň pred Bistuskom príde do získania, po ňom ho má, a kúzlo z truhlice ostane nasadené', () => {
  const at = (id) => quests.main.findIndex((q) => q.id === id), hra = (id, spell = 'm_k_drak', x = {}) => ({ hero: 'mussuh', quest: id, step: at(id), flags: {}, bag: { items: ['m_k_drak', 'm_k_vyhna'], on: { spell } }, ...x });
  let s = hra('m9'), r = STEPS[8](s, { quests }); assert.match(r, /Hnev lesa/); assert.equal(s.bag.on.spell, 'm_k_les'); assert.ok(!s.bag.items.includes('m_k_drak') && s.bag.items.includes('m_k_vyhna')); s = hra('m9', 'm_k_vyhna'); STEPS[8](s, { quests }); assert.equal(s.bag.on.spell, 'm_k_vyhna');
  s = hra('m19'); STEPS[8](s, { quests }); assert.ok(!s.flags.drak); for (const x of [hra('m20'), hra('m2', 'm_k_drak', { life: { plus: 1 } }), hra(undefined, 'm_k_drak', { life: { epilog: 'GOOD_ENDING' }, step: 55 })]) { assert.equal(STEPS[8](x, { quests }), null); assert.equal(x.bag.on.spell, 'm_k_drak'); assert.equal(!!x.flags.drak, !x.life?.plus); }
  s = { hero: 'belle', quest: 'm20', step: at('m20') }; STEPS[8](s, { quests }); assert.ok(s.flags.drak, 'spoločník Mussuh si spomenul tiež'); assert.ok(quests.main[at('m19')].onComplete.some((x) => x.do === 'flag' && x.id === 'drak'));
  for (const [spell, cakaj] of [['m_k_les', 'm_k_drak'], ['m_k_vyhna', 'm_k_vyhna']]) { const bag = new Bag(items, data.zones, 'mussuh', { seed: 3, items: ['m_k_vyhna'], on: { spell } }); assert.ok(!bag.items.includes('m_k_drak') && !bag.chests.some((c) => c.item === 'm_k_drak')); const g = { flags: { drak: true }, hero: { id: 'mussuh', pos: { clone() {} } }, dialogue: { active: true }, bag, equip: (id) => bag.equip(id), audio: noop, fx: noop, hud: noop, save() {} }, d = new Drak(g); d.enter(); d.tick(); assert.ok(!bag.items.includes('m_k_drak'), 'až po rozhovore'); g.dialogue.active = false; d.tick(); assert.equal(bag.on.spell, cakaj); assert.ok(bag.items.includes('m_k_drak')); d.enter(); assert.equal(d.caka, false); }
});
