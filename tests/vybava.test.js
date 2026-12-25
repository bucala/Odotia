import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PLAYABLE, SLOTS, items, zones, secrets, characters, enemies } from '../src/data/index.js';
import { Bag } from '../src/quests/Bag.js';
import { Lock, LEVELS } from '../src/core/Lock.js';
import { GFX, GFX_ROWS } from '../src/render/gfx.js';
import { Combat } from '../src/combat/Combat.js';
import { Character } from '../src/combat/Character.js';
import { EventBus } from '../src/core/EventBus.js';
import { CollisionMap } from '../src/world/CollisionMap.js';

const noop = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : noop), apply: () => noop, set: () => true });
const dice = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

for (const hero of PLAYABLE) test(`${hero}: truhlice sú vo všetkých oblastiach, päť je zamknutých s lepšou výbavou`, () => {
  const maps = new Set();
  for (let seed = 1; seed < 60; seed++) {
    const b = new Bag(items, zones, hero, { seed: seed * 7919 }), L = b.chests, shut = L.filter((c) => c.locked), open = L.filter((c) => !c.locked);
    assert.equal(shut.length, 5); assert.ok(L.length >= 10); assert.equal(new Set(L.map((c) => c.id)).size, L.length);
    for (const z of ['mesto', 'les', 'hrad', 'podsvetie']) { assert.ok(open.some((c) => c.zone === z), `otvorená v ${z}`); assert.ok(shut.some((c) => c.zone === z), `komora v ${z}`); }
    const loot = L.filter((c) => c.item); assert.equal(new Set(loot.map((c) => c.item)).size, loot.length); for (const c of loot) assert.equal(items.list[c.item].hero, hero);
    for (const c of shut) if (c.item) assert.ok(items.list[c.item].tier >= 3); for (const c of open) if (c.item) assert.ok(items.list[c.item].tier < 3);
    maps.add(L.map((c) => c.id).sort().join()); assert.deepEqual(new Bag(items, zones, hero, b.save()).chests, L);
  }
  assert.ok(maps.size > 20, 'rozmiestnenie je náhodné');
});

test('výbava: každý predmet patrí hrdinovi, má popis a jeho schopnosti sú úplné', () => {
  for (const [id, it] of Object.entries(items.list)) {
    assert.ok(PLAYABLE.includes(it.hero) && items.slots[it.slot] && it.name && it.desc && it.look, id);
    for (const k of Object.keys(it.mods)) assert.ok(items.stats[k], `${id}: ${k}`);
    for (const [s, a] of Object.entries(it.abilities ?? {})) { assert.ok(SLOTS.includes(s)); assert.ok(a.name && a.desc && a.icon && a.type, `${id}.${s}`); }
  }
  for (const h of PLAYABLE) for (const s of Object.keys(items.slots)) assert.equal(Object.values(items.list).filter((i) => i.hero === h && i.slot === s && i.tier === 0).length, 1);
  assert.ok(new Set(Object.values(items.list).filter((i) => i.hero === 'gadin').map((i) => i.kind)).has('kopija'));
});

test('šperháky: na začiatku dva, ďalšie za mince', () => {
  const b = new Bag(items, zones, 'belle'); assert.equal(b.picks, 2); assert.equal(b.buyPick(), false); b.coins = items.shop.pick; assert.equal(b.buyPick(), true); assert.equal(b.picks, 3); assert.equal(b.coins, 0);
});

test('zámok: presný uhol otvorí, násilie šperhák zlomí', () => {
  for (let hard = 0; hard < LEVELS.length; hard++) for (let s = 1; s < 40; s++) {
    const L = new Lock(hard, dice(s)); let pins = 0;
    for (let i = 0; i < 2000 && !L.open; i++) { L.move(Math.max(-1.5, Math.min(1.5, L.goal - L.angle))); const e = L.tick(1 / 60, L.off < 1); if (e === 'pin') pins++; assert.notEqual(e, 'break'); }
    assert.ok(L.open); assert.equal(pins, L.cfg.pins - 1);
    const B = new Lock(hard, dice(s)); B.move(B.goal > 0 ? -90 : 90); let t = 0, e; while (!(e = B.tick(1 / 60, true)) && t < 600) t++; assert.equal(e, 'break'); assert.ok(t > 20 && t < 150); const was = B.pin; B.renew(); assert.equal(B.pin, was); assert.equal(B.health, 1);
  }
});

test('Meč zabudnutej prísahy: slabý na jednu ranu, silný na dve, boss na tri', () => {
  const w = new Combat({ bus: new EventBus(), fx: noop, map: new CollisionMap({ bounds: { r: 60 } }) }), hero = new Character('gadin', characters.gadin, { team: 'hero', control: 'player' }); w.chars.push(hero); w.hero = hero; w.random = () => 0.5;
  for (const [type, def] of Object.entries(enemies)) { if (def.unbeatable) continue; const e = w.add(new Character(type, def, { team: 'enemy' })); let n = 0; while (e.active && n < 9) { e.guardT = 0; w.hit(hero, e, 1, { mighty: true }); n++; } const max = def.boss ? 3 : def.elite || def.stats.hp >= 200 ? 2 : 1; assert.ok(n <= max, `${type}: ${n}`); }
  for (const h of PLAYABLE) assert.ok(Object.values(items.list).some((i) => i.hero === h && Object.values(i.abilities ?? {}).some((a) => a.mighty)), h);
});

test('šepot zo studne: začiatočné písmená prezradia miesto', () => { assert.equal(secrets.well.lines.map((l) => l.text[0].toUpperCase()).join(''), 'HROBKA'); assert.ok(secrets.wall.count === 3 && zones.hrad.areas.hrobka); });

test('grafika: každá predvoľba má všetky voľby z ponuky a nízka je najľahšia', () => {
  for (const [q, G] of Object.entries(GFX)) for (const [k, , o] of GFX_ROWS) { assert.ok(k in G, `${q}.${k}`); assert.ok(o.length > 1); }
  for (const k of ['scale', 'shadows', 'ao', 'bloom', 'particles', 'dist']) assert.ok(GFX.low[k] <= GFX.medium[k] && GFX.medium[k] <= GFX.high[k], k);
  const s = readFileSync(new URL('../src/render/atmos.js', import.meta.url), 'utf8'); assert.match(s, /uLv/);
});
